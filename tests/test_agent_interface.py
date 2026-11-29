"""Automated tests for FitLedger's AI-Agent layer:
1. Static CDN-ready agent endpoints in web/dist/ (/llms.txt, /llms-full.txt, /api/v1/*, /.well-known/agent.json, /agents/)
2. HTML <link rel="alternate" type="application/json"> discovery tags on model & part pages
3. Live pure-Python MCP JSON-RPC 2.0 stdio server (initialize, tools/list, tools/call, resources/read)
4. Isolated read-only FastAPI Agent Query API (agent_api/app.py)
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from fastapi.testclient import TestClient

from agent_api.app import app as agent_app

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT_DIR / "web" / "dist"


def test_static_agent_endpoints_and_discovery_artifacts() -> None:
    assert DIST_DIR.exists(), "Build web/ before running static agent tests."

    # 1. /llms.txt and /llms-full.txt
    llms_txt = (DIST_DIR / "llms.txt").read_text(encoding="utf-8")
    assert "FitLedger" in llms_txt
    assert "/api/v1/compatibility.json" in llms_txt
    assert "/api/v1/openapi.json" in llms_txt

    llms_full = (DIST_DIR / "llms-full.txt").read_text(encoding="utf-8")
    assert "Winix 5500-2" in llms_full
    assert "FIT-TRAP WARNING" in llms_full
    assert "VERIFIED INCOMPATIBLE" in llms_full

    # 2. /api/v1/index.json, models.json, compatibility.json, openapi.json
    index_data = json.loads((DIST_DIR / "api" / "v1" / "index.json").read_text(encoding="utf-8"))
    assert index_data["verification_policy"]["zero_inference"] is True
    assert index_data["stats"]["models"] >= 88
    assert index_data["stats"]["verified_compatibility_links"] >= 180

    models_data = json.loads((DIST_DIR / "api" / "v1" / "models.json").read_text(encoding="utf-8"))
    assert models_data["total_models"] >= 88

    compat_data = json.loads((DIST_DIR / "api" / "v1" / "compatibility.json").read_text(encoding="utf-8"))
    assert "HPA300" in compat_data["lookup"]
    assert "55002" in compat_data["lookup"]
    assert "1051641" in compat_data["lookup"]  # Costco Canada Winix C535 SKU

    openapi_data = json.loads((DIST_DIR / "api" / "v1" / "openapi.json").read_text(encoding="utf-8"))
    assert openapi_data["openapi"] == "3.1.0"
    assert "/api/v1/models/{slug}.json" in openapi_data["paths"]

    # 3. Per-model and per-part static JSON endpoints
    winix_json = json.loads((DIST_DIR / "api" / "v1" / "models" / "winix-5500-2.json").read_text(encoding="utf-8"))
    assert winix_json["model"]["model_number"] == "5500-2"
    assert winix_json["model"]["fit_trap_warning"]
    assert len(winix_json["verified_incompatible_parts"]) >= 1
    assert any(p["part_number"] == "116130" for p in winix_json["compatible_parts"])

    hrf_r1_json = json.loads((DIST_DIR / "api" / "v1" / "parts" / "honeywell-hrf-r1.json").read_text(encoding="utf-8"))
    assert hrf_r1_json["part"]["part_number"] == "HRF-R1"
    assert len(hrf_r1_json["compatible_models"]) >= 3

    # 4. /.well-known/agent.json & robots.txt AI crawler allow-rules
    agent_card = json.loads((DIST_DIR / ".well-known" / "agent.json").read_text(encoding="utf-8"))
    assert agent_card["capabilities"]["zero_inference_verification"] is True
    assert "verify_filter_compatibility" in agent_card["mcp"]["tools"]

    robots_txt = (DIST_DIR / "robots.txt").read_text(encoding="utf-8")
    assert "OAI-SearchBot" in robots_txt
    assert "Claude-SearchBot" in robots_txt
    assert "PerplexityBot" in robots_txt
    assert "Disallow: /admin/" in robots_txt

    # 5. HTML <link rel="alternate" type="application/json"> discovery tag on model page & /agents/ page
    model_html = (DIST_DIR / "models" / "winix-5500-2" / "index.html").read_text(encoding="utf-8")
    assert 'rel="alternate" type="application/json"' in model_html
    assert "/api/v1/models/winix-5500-2.json" in model_html
    assert "/llms.txt" in model_html

    agents_html = (DIST_DIR / "agents" / "index.html").read_text(encoding="utf-8")
    assert "FitLedger for AI Agents" in agents_html
    assert "mcp_server.server" in agents_html


def test_mcp_stdio_server_end_to_end() -> None:
    """Spawn the real FitLedger MCP stdio server and send JSON-RPC 2.0 requests."""
    requests = [
        {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05"}},
        {"jsonrpc": "2.0", "method": "notifications/initialized"},
        {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
        {
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {"name": "lookup_equipment_model", "arguments": {"query": "1051641", "region": "CA"}},
        },
        {
            "jsonrpc": "2.0",
            "id": 4,
            "method": "tools/call",
            "params": {
                "name": "verify_filter_compatibility",
                "arguments": {"model_query": "Winix 5500-2", "part_query": "115115"},
            },
        },
        {
            "jsonrpc": "2.0",
            "id": 5,
            "method": "tools/call",
            "params": {
                "name": "verify_filter_compatibility",
                "arguments": {"model_query": "Winix 5500-2", "part_query": "116130"},
            },
        },
        {
            "jsonrpc": "2.0",
            "id": 6,
            "method": "tools/call",
            "params": {
                "name": "verify_filter_compatibility",
                "arguments": {"model_query": "Winix 5500-2", "part_query": "UNKNOWN-FAKE-999"},
            },
        },
        {
            "jsonrpc": "2.0",
            "id": 7,
            "method": "resources/read",
            "params": {"uri": "fitledger://catalog/summary"},
        },
    ]

    env = os.environ.copy()
    env["PYTHONPATH"] = str(ROOT_DIR)
    proc = subprocess.run(
        [sys.executable, "-m", "mcp_server.server"],
        input="\n".join(json.dumps(r) for r in requests) + "\n",
        text=True,
        capture_output=True,
        cwd=str(ROOT_DIR),
        env=env,
        timeout=15,
        check=True,
    )

    responses = {json.loads(line)["id"]: json.loads(line) for line in proc.stdout.strip().splitlines() if line.strip()}
    assert responses[1]["result"]["serverInfo"]["name"] == "fitledger-compatibility"
    assert len(responses[2]["result"]["tools"]) == 5

    # Costco SKU #1051641 resolves cleanly to Winix C535
    c535_payload = responses[3]["result"]["structuredContent"]
    assert c535_payload["found"] is True
    assert c535_payload["model"]["slug"] == "winix-c535"

    # Negative fit trap caught explicitly!
    trap_payload = responses[4]["result"]["structuredContent"]
    assert trap_payload["verdict"] == "VERIFIED_INCOMPATIBLE_FIT_TRAP"
    assert trap_payload["compatible"] is False

    # Genuine verified match confirmed!
    ok_payload = responses[5]["result"]["structuredContent"]
    assert ok_payload["verdict"] == "MANUFACTURER_CONFIRMED"
    assert ok_payload["compatible"] is True

    # Unknown part strictly refused (zero hallucination)
    unk_payload = responses[6]["result"]["structuredContent"]
    assert unk_payload["verdict"] == "UNVERIFIED_DO_NOT_RECOMMEND"
    assert unk_payload["compatible"] is None

    # Resource read works
    summary_text = responses[7]["result"]["contents"][0]["text"]
    assert json.loads(summary_text)["stats"]["models"] >= 88


def test_readonly_agent_fastapi_endpoints() -> None:
    client = TestClient(agent_app)

    r_health = client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["service"] == "fitledger-agent-api"

    # Typo-tolerant lookup: "leviot cor 300" -> Levoit Core 300
    r_lookup = client.get("/api/v1/lookup", params={"q": "leviot cor 300", "region": "US"})
    assert r_lookup.status_code == 200
    data = r_lookup.json()
    assert data["found"] is True
    assert data["model"]["slug"] == "levoit-core-300"
    assert data["preferred_region"] == "US"

    # Strict verification for Honeywell HPA300 + HRF-R1 (requires 3 per unit!)
    r_verify = client.get("/api/v1/verify", params={"model": "hpa 300", "part": "HRF-R1"})
    assert r_verify.status_code == 200
    v = r_verify.json()
    assert v["verdict"] == "MANUFACTURER_CONFIRMED"
    assert v["quantity_required_per_unit"] == 3

    # Comparison endpoint
    r_cmp = client.get("/api/v1/compare", params={"model": "Honeywell HPA300", "region": "CA"})
    assert r_cmp.status_code == 200
    assert len(r_cmp.json()["comparison_rows"]) >= 2

    # Reverse part lookup
    r_part = client.get("/api/v1/part", params={"q": "116130"})
    assert r_part.status_code == 200
    assert r_part.json()["found"] is True
    assert any(m["model_slug"] == "winix-5500-2" for m in r_part.json()["compatible_models"])

    # Ensure private admin routes are NOT mounted on the public agent API
    assert client.get("/admin").status_code == 404
