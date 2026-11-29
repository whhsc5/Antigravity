"""Automated security and workflow tests for the private FastAPI administration dashboard."""

from __future__ import annotations

import base64
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from admin.app import create_app
from pipeline.ingest import init_db, log_exception


def _basic_auth_header(username: str, password: str) -> dict[str, str]:
    token = base64.b64encode(f"{username}:{password}".encode("utf-8")).decode("ascii")
    return {"Authorization": f"Basic {token}"}


def test_admin_fails_closed_when_unconfigured(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ADMIN_USERNAME", raising=False)
    monkeypatch.delenv("ADMIN_PASSWORD", raising=False)
    app = create_app(db_path=tmp_path / "admin_unconfigured.db")
    client = TestClient(app)

    resp = client.get("/admin/")
    assert resp.status_code == 503


def test_admin_rejects_unauthorized_and_accepts_valid_credentials(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    db_path = tmp_path / "admin_auth.db"
    conn = init_db(db_path)
    ex_id = log_exception(
        conn,
        issue_type="conflict",
        entity_type="compatibility_link",
        entity_ref="synthetic:test",
        summary="SYNTHETIC_TEST_FIXTURE conflict for admin test",
        severity="high",
    )
    conn.commit()
    conn.close()

    monkeypatch.setenv("ADMIN_USERNAME", "founder_test")
    monkeypatch.setenv("ADMIN_PASSWORD", "SuperSecureTestPass123!")
    app = create_app(db_path=db_path)
    client = TestClient(app)

    # 1. Unauthenticated requests must be rejected with 401
    assert client.get("/admin/").status_code == 401
    assert client.get("/admin/api/overview").status_code == 401
    assert client.get("/admin/api/weekly-report").status_code == 401

    # 2. Wrong password rejected with 401
    bad_hdr = _basic_auth_header("founder_test", "WrongPassword")
    assert client.get("/admin/api/overview", headers=bad_hdr).status_code == 401

    # 3. Valid credentials succeed
    ok_hdr = _basic_auth_header("founder_test", "SuperSecureTestPass123!")
    dash = client.get("/admin/", headers=ok_hdr)
    assert dash.status_code == 200
    assert "FitLedger Private Admin" in dash.text

    ov = client.get("/admin/api/overview", headers=ok_hdr)
    assert ov.status_code == 200
    payload = ov.json()
    assert payload["operator"] == "founder_test"
    assert payload["kpis"]["open_exceptions"] == 1

    # 4. Public privacy-safe click event + user report intake
    click_resp = client.post(
        "/api/public/click",
        json={
            "page_path": "/models/winix-5500-2/",
            "part_slug": "winix-116130",
            "program_key": "amazon_ca",
            "region": "CA",
            "monetization_active": False,
        },
    )
    assert click_resp.status_code == 202

    rep_resp = client.post(
        "/api/public/report",
        json={
            "report_type": "broken_link",
            "page_path": "/models/winix-5500-2/",
            "model_slug": "winix-5500-2",
            "details": "SYNTHETIC_TEST_FIXTURE broken retailer link test",
        },
    )
    assert rep_resp.status_code == 201
    rep_id = rep_resp.json()["report_id"]

    # 5. Resolve exception & triage user report via authenticated admin API
    res_ex = client.post(
        f"/admin/api/exceptions/{ex_id}/resolve",
        headers=ok_hdr,
        json={"status": "resolved", "resolution_notes": "Verified in test"},
    )
    assert res_ex.status_code == 200

    res_rep = client.post(
        f"/admin/api/reports/{rep_id}/triage",
        headers=ok_hdr,
        json={"status": "resolved"},
    )
    assert res_rep.status_code == 200

    ov_after = client.get("/admin/api/overview", headers=ok_hdr).json()
    assert ov_after["kpis"]["open_exceptions"] == 0
    assert ov_after["kpis"]["total_clicks_all_time"] == 1

    weekly = client.get("/admin/api/weekly-report", headers=ok_hdr)
    assert weekly.status_code == 200
    assert "FitLedger Weekly Executive" in weekly.text
