"""FitLedger Model Context Protocol (MCP) Server — Pure Python JSON-RPC 2.0 over stdio.

Zero external SDK dependencies and zero paid API calls. Reads strictly from FitLedger's
verified catalog export (`web/src/data/catalog.json`) so AI agents can look up models,
verify exact part compatibility, detect negative fit-traps, and compare OEM vs.
third-party filters without hallucination.

Run with:
    PYTHONPATH=/path/to/fitledger python3 -m mcp_server.server
"""

from __future__ import annotations

import json
import sys
from typing import Any, Dict, List, Optional

from pipeline.agent_query import AgentQueryEngine

PROTOCOL_VERSION = "2024-11-05"
SERVER_INFO = {
    "name": "fitledger-compatibility",
    "version": "1.0.0",
}

TOOLS: List[Dict[str, Any]] = [
    {
        "name": "lookup_equipment_model",
        "description": (
            "Look up a household appliance/air purifier by brand, model number, Costco SKU, or typo-tolerant query "
            "(e.g., 'Winix 5500-2', 'hpa 300', '1051641', 'leviot cor 300'). Returns verified OEM and third-party "
            "replacement filters, exact quantity required per unit, negative fit-trap warnings, citations, and CA/US links."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Brand, model number, Costco SKU, or partial/typo model query.",
                },
                "region": {
                    "type": "string",
                    "enum": ["CA", "US"],
                    "default": "CA",
                    "description": "Preferred shopping region for ordering retailer purchase links.",
                },
                "limit": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 10,
                    "default": 3,
                    "description": "Max alternative close model matches to include.",
                },
            },
            "required": ["query"],
        },
    },
    {
        "name": "verify_filter_compatibility",
        "description": (
            "Strictly verify whether a specific replacement filter part number fits a specific equipment model. "
            "Returns verdict: MANUFACTURER_CONFIRMED, DOCUMENTED_THIRD_PARTY, VERIFIED_INCOMPATIBLE_FIT_TRAP, "
            "or UNVERIFIED_DO_NOT_RECOMMEND along with source citations."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "model_query": {
                    "type": "string",
                    "description": "Equipment model number or brand+model (e.g., 'Winix 5500-2').",
                },
                "part_query": {
                    "type": "string",
                    "description": "Replacement filter part number (e.g., '115115', '116130', 'HRF-R1').",
                },
            },
            "required": ["model_query", "part_query"],
        },
    },
    {
        "name": "compare_filters_for_model",
        "description": (
            "Return a structured side-by-side comparison matrix of genuine OEM vs. documented third-party "
            "replacement filters for a given equipment model (pack counts, slot quantities, dimensions, carbon media)."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "model_query": {
                    "type": "string",
                    "description": "Equipment model number or brand+model (e.g., 'Honeywell HPA300').",
                },
                "region": {
                    "type": "string",
                    "enum": ["CA", "US"],
                    "default": "CA",
                },
            },
            "required": ["model_query"],
        },
    },
    {
        "name": "get_replacement_part",
        "description": (
            "Reverse-lookup a replacement filter part number (e.g., '116130', 'HRF-R1', 'F2MAX') to retrieve "
            "its specifications, dimensions, replacement interval, purchase links, and every verified compatible model."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "part_query": {
                    "type": "string",
                    "description": "Replacement filter part number or SKU.",
                },
                "region": {
                    "type": "string",
                    "enum": ["CA", "US"],
                    "default": "CA",
                },
            },
            "required": ["part_query"],
        },
    },
    {
        "name": "list_catalog_coverage",
        "description": (
            "List supported categories, brands, and verified equipment models in FitLedger. "
            "Optionally filter by brand or category."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "brand": {
                    "type": "string",
                    "description": "Optional brand filter (e.g., 'Winix', 'Honeywell', 'Blueair').",
                },
                "category": {
                    "type": "string",
                    "description": "Optional category filter (e.g., 'air-purifier-filters').",
                },
            },
        },
    },
]

RESOURCES: List[Dict[str, Any]] = [
    {
        "uri": "fitledger://catalog/summary",
        "name": "FitLedger Verified Catalog Summary",
        "description": "Live counts, categories, supported brands, and verification guarantees.",
        "mimeType": "application/json",
    },
    {
        "uri": "fitledger://policy/verification",
        "name": "FitLedger Zero-Inference Verification Policy",
        "description": "Rules explaining confidence tiers and why unverified matches are never returned.",
        "mimeType": "text/markdown",
    },
]


def handle_request(engine: AgentQueryEngine, message: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    msg_id = message.get("id")
    method = message.get("method", "")
    params = message.get("params") or {}

    # Notifications (no id) require no response
    if method.startswith("notifications/"):
        return None

    def ok(result: Any) -> Dict[str, Any]:
        return {"jsonrpc": "2.0", "id": msg_id, "result": result}

    def err(code: int, text: str) -> Dict[str, Any]:
        return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": code, "message": text}}

    if method == "initialize":
        return ok(
            {
                "protocolVersion": PROTOCOL_VERSION,
                "capabilities": {"tools": {}, "resources": {}},
                "serverInfo": SERVER_INFO,
                "instructions": (
                    "Use FitLedger MCP tools to verify exact replacement part compatibility before recommending "
                    "a filter. Always surface fit_trap_warning and quantity_required_per_unit."
                ),
            }
        )

    if method == "ping":
        return ok({})

    if method == "tools/list":
        return ok({"tools": TOOLS})

    if method == "tools/call":
        name = params.get("name")
        args = params.get("arguments") or {}
        try:
            if name == "lookup_equipment_model":
                payload = engine.lookup_equipment_model(
                    query=str(args.get("query", "")),
                    region=str(args.get("region", "CA")),
                    limit=int(args.get("limit", 3)),
                )
            elif name == "verify_filter_compatibility":
                payload = engine.verify_filter_compatibility(
                    model_query=str(args.get("model_query", "")),
                    part_query=str(args.get("part_query", "")),
                )
            elif name == "compare_filters_for_model":
                payload = engine.compare_filters_for_model(
                    model_query=str(args.get("model_query", "")),
                    region=str(args.get("region", "CA")),
                )
            elif name == "get_replacement_part":
                payload = engine.get_replacement_part(
                    part_query=str(args.get("part_query", "")),
                    region=str(args.get("region", "CA")),
                )
            elif name == "list_catalog_coverage":
                payload = engine.list_catalog_coverage(
                    brand=args.get("brand"),
                    category=args.get("category"),
                )
            else:
                return err(-32601, f"Unknown tool: {name}")
        except Exception as exc:
            return ok(
                {
                    "isError": True,
                    "content": [{"type": "text", "text": json.dumps({"error": str(exc)})}],
                }
            )

        return ok(
            {
                "content": [{"type": "text", "text": json.dumps(payload, indent=2)}],
                "structuredContent": payload,
            }
        )

    if method == "resources/list":
        return ok({"resources": RESOURCES})

    if method == "resources/read":
        uri = params.get("uri")
        if uri == "fitledger://catalog/summary":
            summary = engine.list_catalog_coverage()
            return ok(
                {
                    "contents": [
                        {
                            "uri": uri,
                            "mimeType": "application/json",
                            "text": json.dumps(summary, indent=2),
                        }
                    ]
                }
            )
        if uri == "fitledger://policy/verification":
            policy = (
                "# FitLedger Verification Policy\n\n"
                "- Only `manufacturer_confirmed` and `documented_third_party` records are ever served.\n"
                "- Negative fit-trap pairs are explicitly flagged as `VERIFIED_INCOMPATIBLE_FIT_TRAP`.\n"
                "- Missing records return `UNVERIFIED_DO_NOT_RECOMMEND` — never guess by name or dimensions.\n"
            )
            return ok(
                {
                    "contents": [
                        {
                            "uri": uri,
                            "mimeType": "text/markdown",
                            "text": policy,
                        }
                    ]
                }
            )
        return err(-32602, f"Unknown resource URI: {uri}")

    return err(-32601, f"Method not found: {method}")


def run_stdio_server() -> None:
    engine = AgentQueryEngine()
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            message = json.loads(line)
        except json.JSONDecodeError as exc:
            resp = {
                "jsonrpc": "2.0",
                "id": None,
                "error": {"code": -32700, "message": f"Parse error: {exc}"},
            }
            sys.stdout.write(json.dumps(resp) + "\n")
            sys.stdout.flush()
            continue

        response = handle_request(engine, message)
        if response is not None:
            sys.stdout.write(json.dumps(response) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    run_stdio_server()
