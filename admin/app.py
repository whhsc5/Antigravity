"""FitLedger Private Administration Dashboard & Privacy-Safe Telemetry API.

Security invariants:
- All /admin/* routes require HTTP Basic Authentication verified with
  constant-time secrets.compare_digest() against ADMIN_USERNAME / ADMIN_PASSWORD
  from environment variables (never hardcoded in Git).
- If ADMIN_PASSWORD is not configured in the environment, all /admin/* routes
  fail closed with HTTP 503 to prevent accidental unauthenticated exposure.
- Binds to 127.0.0.1 by default (use SSH tunnel / Tailscale / reverse proxy on Oracle Cloud).
- Public endpoints (/api/public/click and /api/public/report) never store IP
  addresses, cookies, or PII.
"""

from __future__ import annotations

import os
import secrets
import sqlite3
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, PlainTextResponse
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from pydantic import BaseModel, Field

from pipeline.affiliate import is_monetization_active
from pipeline.ingest import DEFAULT_DB_PATH, init_db, log_exception
from pipeline.validate import run_quality_checks
from pipeline.weekly_report import generate_weekly_summary

TEMPLATE_PATH = Path(__file__).resolve().parent / "templates" / "dashboard.html"

security = HTTPBasic(auto_error=False)


class ClickEventIn(BaseModel):
    page_path: str = Field(..., min_length=1, max_length=256)
    part_slug: str = Field(..., min_length=1, max_length=128)
    program_key: str = Field(..., min_length=1, max_length=64)
    region: str = Field(default="CA", pattern="^(CA|US|GLOBAL)$")
    monetization_active: bool = False


class IssueReportIn(BaseModel):
    report_type: str = Field(..., pattern="^(broken_link|incorrect_compatibility|missing_model|other)$")
    page_path: str = Field(..., min_length=1, max_length=256)
    model_slug: Optional[str] = Field(default=None, max_length=128)
    part_slug: Optional[str] = Field(default=None, max_length=128)
    details: str = Field(..., min_length=5, max_length=2000)
    source_evidence_url: Optional[str] = Field(default=None, max_length=500)


class ExceptionResolutionIn(BaseModel):
    status: str = Field(..., pattern="^(approved|rejected|resolved)$")
    resolution_notes: str = Field(default="", max_length=1000)


class ReportTriageIn(BaseModel):
    status: str = Field(..., pattern="^(triaged|resolved|dismissed)$")


def create_app(db_path: Optional[Path] = None) -> FastAPI:
    resolved_db = Path(db_path) if db_path else Path(os.environ.get("FITLEDGER_DB_PATH", str(DEFAULT_DB_PATH)))
    # Ensure DB schema exists on startup
    conn = init_db(resolved_db)
    conn.close()

    app = FastAPI(
        title="FitLedger Private Admin & Telemetry",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )

    allowed_origin = os.environ.get("PUBLIC_SITE_URL", "http://127.0.0.1:4321")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[allowed_origin, "http://127.0.0.1:4321", "http://localhost:4321"],
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    def get_db() -> sqlite3.Connection:
        c = sqlite3.connect(str(resolved_db))
        c.row_factory = sqlite3.Row
        c.execute("PRAGMA foreign_keys = ON;")
        return c

    def require_admin(credentials: Optional[HTTPBasicCredentials] = Depends(security)) -> str:
        expected_user = os.environ.get("ADMIN_USERNAME", "").strip()
        expected_pass = os.environ.get("ADMIN_PASSWORD", "").strip()
        if not expected_user or not expected_pass or expected_pass == "CHANGE_ME_STRONG_PASSWORD_MIN_16_CHARS":
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Admin credentials are not configured securely in environment variables.",
            )
        if credentials is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required.",
                headers={"WWW-Authenticate": 'Basic realm="FitLedger Admin"'},
            )
        user_ok = secrets.compare_digest(credentials.username.encode("utf-8"), expected_user.encode("utf-8"))
        pass_ok = secrets.compare_digest(credentials.password.encode("utf-8"), expected_pass.encode("utf-8"))
        if not (user_ok and pass_ok):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials.",
                headers={"WWW-Authenticate": 'Basic realm="FitLedger Admin"'},
            )
        return credentials.username

    @app.get("/health")
    def health() -> Dict[str, str]:
        return {"status": "ok"}

    # --- Public privacy-safe telemetry & issue intake ---
    @app.post("/api/public/click", status_code=202)
    def record_click(event: ClickEventIn) -> Dict[str, str]:
        c = get_db()
        try:
            c.execute(
                """
                INSERT INTO click_events (page_path, part_slug, program_key, region, monetization_active)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    event.page_path,
                    event.part_slug,
                    event.program_key,
                    event.region,
                    1 if event.monetization_active else 0,
                ),
            )
            c.commit()
        finally:
            c.close()
        return {"status": "recorded"}

    @app.post("/api/public/report", status_code=201)
    def submit_issue_report(report: IssueReportIn) -> Dict[str, Any]:
        c = get_db()
        try:
            cur = c.execute(
                """
                INSERT INTO issue_reports (report_type, page_path, model_slug, part_slug, details, source_evidence_url)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    report.report_type,
                    report.page_path,
                    report.model_slug,
                    report.part_slug,
                    report.details,
                    report.source_evidence_url,
                ),
            )
            report_id = int(cur.lastrowid)
            log_exception(
                c,
                issue_type="user_report",
                entity_type="issue_report",
                entity_ref=f"report:{report_id}",
                summary=f"User {report.report_type} on {report.page_path}: {report.details[:120]}",
                severity="high" if report.report_type == "incorrect_compatibility" else "medium",
                details=report.model_dump(),
            )
            c.commit()
        finally:
            c.close()
        return {"status": "queued", "report_id": report_id}

    # --- Private Authenticated Administration Routes ---
    @app.get("/admin/", response_class=HTMLResponse)
    def admin_dashboard(user: str = Depends(require_admin)) -> HTMLResponse:
        html = TEMPLATE_PATH.read_text(encoding="utf-8")
        return HTMLResponse(content=html)

    @app.get("/admin/api/overview")
    def admin_overview(user: str = Depends(require_admin)) -> Dict[str, Any]:
        c = get_db()
        try:
            summary = generate_weekly_summary(c)
            newly_discovered_7d = c.execute(
                """
                SELECT COUNT(*) FROM equipment_models WHERE created_at >= datetime('now', '-7 days')
                """
            ).fetchone()[0]
            total_clicks = c.execute("SELECT COUNT(*) FROM click_events").fetchone()[0]
            recent_runs = [
                dict(r)
                for r in c.execute(
                    """
                    SELECT id, run_started_at, run_finished_at, source_file, status,
                           models_upserted, parts_upserted, links_upserted,
                           duplicates_detected, conflicts_detected, exceptions_created, error_message
                    FROM ingestion_runs ORDER BY id DESC LIMIT 12
                    """
                )
            ]
            open_exceptions = [
                dict(r)
                for r in c.execute(
                    """
                    SELECT id, created_at, severity, issue_type, entity_type, entity_ref, summary, details_json
                    FROM exception_queue
                    WHERE status = 'open'
                    ORDER BY CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
                             id DESC
                    LIMIT 50
                    """
                )
            ]
            broken_links = [
                dict(r)
                for r in c.execute(
                    """
                    SELECT rl.id, rp.part_number, rp.brand_name, rl.program_key, rl.region,
                           rl.destination_url, rl.last_http_status, rl.last_checked_at
                    FROM retailer_links rl
                    JOIN replacement_products rp ON rp.id = rl.replacement_product_id
                    WHERE rl.link_status = 'broken'
                    ORDER BY rl.last_checked_at DESC
                    LIMIT 30
                    """
                )
            ]
            user_reports = [
                dict(r)
                for r in c.execute(
                    """
                    SELECT id, created_at, report_type, page_path, model_slug, part_slug,
                           details, source_evidence_url, status
                    FROM issue_reports
                    WHERE status IN ('new', 'triaged')
                    ORDER BY id DESC LIMIT 30
                    """
                )
            ]
            return {
                "operator": user,
                "monetization_active": is_monetization_active(),
                "kpis": {
                    **summary["kpis"],
                    "newly_discovered_models_7d": newly_discovered_7d,
                    "total_clicks_all_time": total_clicks,
                    "affiliate_revenue_status": "Inactive (pending affiliate approvals)"
                    if not is_monetization_active()
                    else "External network reporting (Amazon / CJ / Impact)",
                    "website_traffic_status": "Connect Cloudflare Web Analytics or Plausible (privacy-friendly, $0)",
                },
                "coverage": summary["coverage"],
                "clicks_by_retailer_7d": summary["clicks_by_retailer_7d"],
                "open_exceptions": open_exceptions,
                "broken_links": broken_links,
                "user_reports": user_reports,
                "recent_runs": recent_runs,
                "weekly_markdown": summary["markdown"],
            }
        finally:
            c.close()

    @app.post("/admin/api/exceptions/{exception_id}/resolve")
    def resolve_exception(
        exception_id: int,
        body: ExceptionResolutionIn,
        user: str = Depends(require_admin),
    ) -> Dict[str, Any]:
        c = get_db()
        try:
            row = c.execute("SELECT id FROM exception_queue WHERE id = ?", (exception_id,)).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Exception not found")
            c.execute(
                """
                UPDATE exception_queue
                SET status = ?, resolution_notes = ?, resolved_at = datetime('now')
                WHERE id = ?
                """,
                (body.status, f"[{user}] {body.resolution_notes}".strip(), exception_id),
            )
            c.commit()
        finally:
            c.close()
        return {"id": exception_id, "status": body.status}

    @app.post("/admin/api/reports/{report_id}/triage")
    def triage_report(
        report_id: int,
        body: ReportTriageIn,
        user: str = Depends(require_admin),
    ) -> Dict[str, Any]:
        c = get_db()
        try:
            row = c.execute("SELECT id FROM issue_reports WHERE id = ?", (report_id,)).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Report not found")
            c.execute("UPDATE issue_reports SET status = ? WHERE id = ?", (body.status, report_id))
            if body.status in {"resolved", "dismissed"}:
                c.execute(
                    """
                    UPDATE exception_queue
                    SET status = 'resolved', resolved_at = datetime('now'), resolution_notes = ?
                    WHERE entity_type = 'issue_report' AND entity_ref = ? AND status = 'open'
                    """,
                    (f"[{user}] Report marked {body.status}", f"report:{report_id}"),
                )
            c.commit()
        finally:
            c.close()
        return {"id": report_id, "status": body.status}

    @app.post("/admin/api/run-validate")
    def trigger_validation(user: str = Depends(require_admin)) -> Dict[str, Any]:
        c = get_db()
        try:
            return run_quality_checks(c, check_links=False)
        finally:
            c.close()

    @app.get("/admin/api/weekly-report", response_class=PlainTextResponse)
    def download_weekly_report(user: str = Depends(require_admin)) -> PlainTextResponse:
        c = get_db()
        try:
            summary = generate_weekly_summary(c)
            return PlainTextResponse(content=summary["markdown"], media_type="text/markdown")
        finally:
            c.close()

    return app


app = create_app()
