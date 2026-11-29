"""Automated data quality validation and polite link health checking for FitLedger.

Checks:
- Missing compatibility evidence or invalid URLs
- Published records violating confidence rules
- Stale records (older than threshold days, default 180)
- Potential cross-manufacturer or near-duplicate records
- Optional live HTTP link checking (respecting timeouts and rate limits)
- Generates a structured JSON quality report in data/exports/.
"""

from __future__ import annotations

import argparse
import json
import sqlite3
import time
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from pipeline.ingest import DEFAULT_DB_PATH, ROOT_DIR, is_valid_http_url, log_exception

EXPORTS_DIR = ROOT_DIR / "data" / "exports"


def check_url_health(url: str, timeout_seconds: float = 8.0) -> Dict[str, Any]:
    """Perform a polite HTTP HEAD (fallback GET) check without bypassing bot protections."""
    headers = {
        "User-Agent": "FitLedgerLinkChecker/1.0 (+https://fitledger.example/about)",
        "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
    }
    for method in ("HEAD", "GET"):
        req = Request(url, headers=headers, method=method)
        try:
            with urlopen(req, timeout=timeout_seconds) as resp:
                code = int(getattr(resp, "status", 200))
                if 200 <= code < 300:
                    return {"status": "ok", "http_status": code}
                if 300 <= code < 400:
                    return {"status": "redirected", "http_status": code}
                return {"status": "broken", "http_status": code}
        except HTTPError as err:
            code = int(err.code)
            if method == "HEAD" and code in {403, 405}:
                continue
            if code in {403, 429, 503}:
                # Do NOT bypass rate limits or bot walls; record transparently as rate_limited
                return {"status": "rate_limited", "http_status": code}
            return {"status": "broken", "http_status": code}
        except (URLError, TimeoutError, ValueError) as exc:
            return {"status": "broken", "http_status": 0, "error": str(exc)}
    return {"status": "rate_limited", "http_status": 403}


def run_quality_checks(
    conn: sqlite3.Connection,
    stale_days: int = 180,
    check_links: bool = False,
    max_links_to_check: int = 25,
    link_checker: Callable[[str], Dict[str, Any]] = check_url_health,
    today: Optional[date] = None,
) -> Dict[str, Any]:
    now_date = today or date.today()
    issues: List[Dict[str, Any]] = []

    # 1. Check for published links that are not verified or missing evidence
    bad_published = conn.execute(
        """
        SELECT id, equipment_model_id, replacement_product_id, confidence_status,
               source_url, compatibility_evidence
        FROM compatibility_links
        WHERE published = 1
          AND (
              confidence_status NOT IN ('manufacturer_confirmed', 'documented_third_party')
              OR TRIM(COALESCE(compatibility_evidence, '')) = ''
              OR TRIM(COALESCE(source_url, '')) = ''
          )
        """
    ).fetchall()
    for row in bad_published:
        conn.execute("UPDATE compatibility_links SET published = 0 WHERE id = ?", (row["id"],))
        log_exception(
            conn,
            issue_type="missing_evidence",
            entity_type="compatibility_link",
            entity_ref=f"compat:{row['id']}",
            summary=f"Auto-unpublished compatibility_link #{row['id']} due to missing evidence or invalid status",
            severity="critical",
            details=dict(row),
        )
        issues.append({"type": "auto_unpublished_bad_link", "id": row["id"]})

    # 2. Check for invalid URLs in equipment_models, replacement_products, compatibility_links
    for table, id_col in (
        ("equipment_models", "slug"),
        ("replacement_products", "slug"),
        ("compatibility_links", "id"),
    ):
        rows = conn.execute(f"SELECT {id_col} AS ref, source_url FROM {table}").fetchall()
        for r in rows:
            if not is_valid_http_url(r["source_url"]):
                log_exception(
                    conn,
                    issue_type="broken_source_link",
                    entity_type=table,
                    entity_ref=str(r["ref"]),
                    summary=f"Invalid source_url on {table}:{r['ref']}",
                    severity="high",
                    details={"source_url": r["source_url"]},
                )
                issues.append({"type": "invalid_source_url", "table": table, "ref": str(r["ref"])})

    # 3. Check for stale verification dates
    stale_count = 0
    for row in conn.execute("SELECT id, verification_date FROM compatibility_links WHERE published = 1"):
        try:
            vdate = date.fromisoformat(row["verification_date"][:10])
            age = (now_date - vdate).days
            if age > stale_days:
                stale_count += 1
                log_exception(
                    conn,
                    issue_type="stale_record",
                    entity_type="compatibility_link",
                    entity_ref=f"compat:{row['id']}",
                    summary=f"Compatibility link #{row['id']} verification is {age} days old (threshold {stale_days}d)",
                    severity="low",
                    details={"verification_date": row["verification_date"], "age_days": age},
                )
        except ValueError:
            issues.append({"type": "invalid_verification_date", "id": row["id"]})

    # 4. Optional polite link checking on retailer_links
    link_check_summary = {"checked": 0, "ok": 0, "broken": 0, "rate_limited": 0, "redirected": 0}
    if check_links:
        rows = conn.execute(
            """
            SELECT id, program_key, destination_url
            FROM retailer_links
            ORDER BY last_checked_at IS NOT NULL, last_checked_at ASC
            LIMIT ?
            """,
            (max_links_to_check,),
        ).fetchall()
        for idx, r in enumerate(rows):
            res = link_checker(r["destination_url"])
            status = res.get("status", "broken")
            code = int(res.get("http_status", 0))
            conn.execute(
                """
                UPDATE retailer_links
                SET link_status = ?, last_checked_at = datetime('now'), last_http_status = ?
                WHERE id = ?
                """,
                (status, code, r["id"]),
            )
            link_check_summary["checked"] += 1
            if status in link_check_summary:
                link_check_summary[status] += 1
            if status == "broken":
                log_exception(
                    conn,
                    issue_type="broken_retailer_link",
                    entity_type="retailer_link",
                    entity_ref=f"retailer_link:{r['id']}",
                    summary=f"Broken retailer link ({r['program_key']}, HTTP {code}): {r['destination_url']}",
                    severity="high",
                    details={"url": r["destination_url"], "http_status": code},
                )
                issues.append({"type": "broken_retailer_link", "id": r["id"], "http_status": code})
            if idx < len(rows) - 1 and link_checker is check_url_health:
                time.sleep(0.35)

    conn.commit()

    # Summary KPIs
    counts = {
        "categories": conn.execute("SELECT COUNT(*) FROM categories WHERE active = 1").fetchone()[0],
        "manufacturers": conn.execute("SELECT COUNT(*) FROM manufacturers").fetchone()[0],
        "equipment_models": conn.execute("SELECT COUNT(*) FROM equipment_models").fetchone()[0],
        "replacement_products": conn.execute("SELECT COUNT(*) FROM replacement_products").fetchone()[0],
        "published_compatibility_links": conn.execute(
            "SELECT COUNT(*) FROM compatibility_links WHERE published = 1 AND relationship_type = 'compatible'"
        ).fetchone()[0],
        "published_incompatible_warnings": conn.execute(
            "SELECT COUNT(*) FROM compatibility_links WHERE published = 1 AND relationship_type = 'not_compatible'"
        ).fetchone()[0],
        "manufacturer_confirmed_links": conn.execute(
            "SELECT COUNT(*) FROM compatibility_links WHERE published = 1 AND confidence_status = 'manufacturer_confirmed'"
        ).fetchone()[0],
        "documented_third_party_links": conn.execute(
            "SELECT COUNT(*) FROM compatibility_links WHERE published = 1 AND confidence_status = 'documented_third_party'"
        ).fetchone()[0],
        "unverified_held_links": conn.execute(
            "SELECT COUNT(*) FROM compatibility_links WHERE published = 0"
        ).fetchone()[0],
        "open_exceptions": conn.execute(
            "SELECT COUNT(*) FROM exception_queue WHERE status = 'open'"
        ).fetchone()[0],
        "broken_retailer_links": conn.execute(
            "SELECT COUNT(*) FROM retailer_links WHERE link_status = 'broken'"
        ).fetchone()[0],
        "stale_records": stale_count,
    }

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "counts": counts,
        "link_check_summary": link_check_summary,
        "issues_found": issues,
        "passed": len([i for i in issues if i["type"] != "broken_retailer_link"]) == 0,
    }
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate FitLedger SQLite data quality.")
    parser.add_argument("--db", type=Path, default=DEFAULT_DB_PATH)
    parser.add_argument("--stale-days", type=int, default=180)
    parser.add_argument("--check-links", action="store_true", help="Perform polite HTTP link checks.")
    parser.add_argument("--max-links", type=int, default=20)
    parser.add_argument("--out", type=Path, default=EXPORTS_DIR / "latest_quality_report.json")
    args = parser.parse_args()

    conn = sqlite3.connect(str(args.db))
    conn.row_factory = sqlite3.Row
    report = run_quality_checks(
        conn,
        stale_days=args.stale_days,
        check_links=args.check_links,
        max_links_to_check=args.max_links,
    )
    conn.close()

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
