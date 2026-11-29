"""Automated Weekly Business & Data Health Summary Report generator.

Designed to be triggered by n8n or cron on Oracle Cloud once per week,
delivering an exception-focused digest so founder maintenance stays < 2 hrs/week.
"""

from __future__ import annotations

import argparse
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

from pipeline.affiliate import is_monetization_active
from pipeline.ingest import DEFAULT_DB_PATH, ROOT_DIR

EXPORTS_DIR = ROOT_DIR / "data" / "exports"


def generate_weekly_summary(conn: sqlite3.Connection) -> Dict[str, Any]:
    monetization_on = is_monetization_active()
    kpis = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "monetization_active": monetization_on,
        "equipment_models": conn.execute("SELECT COUNT(*) FROM equipment_models").fetchone()[0],
        "replacement_products": conn.execute("SELECT COUNT(*) FROM replacement_products").fetchone()[0],
        "verified_compatible_links": conn.execute(
            "SELECT COUNT(*) FROM compatibility_links WHERE published = 1 AND relationship_type = 'compatible'"
        ).fetchone()[0],
        "verified_incompatibility_warnings": conn.execute(
            "SELECT COUNT(*) FROM compatibility_links WHERE published = 1 AND relationship_type = 'not_compatible'"
        ).fetchone()[0],
        "pending_review_links": conn.execute(
            "SELECT COUNT(*) FROM compatibility_links WHERE published = 0"
        ).fetchone()[0],
        "open_exceptions": conn.execute(
            "SELECT COUNT(*) FROM exception_queue WHERE status = 'open'"
        ).fetchone()[0],
        "new_user_reports_7d": conn.execute(
            "SELECT COUNT(*) FROM issue_reports WHERE status = 'new' AND created_at >= datetime('now', '-7 days')"
        ).fetchone()[0],
        "broken_links": conn.execute(
            "SELECT COUNT(*) FROM retailer_links WHERE link_status = 'broken'"
        ).fetchone()[0],
        "failed_ingestion_runs_7d": conn.execute(
            "SELECT COUNT(*) FROM ingestion_runs WHERE status = 'failed' AND run_started_at >= datetime('now', '-7 days')"
        ).fetchone()[0],
        "clicks_7d": conn.execute(
            "SELECT COUNT(*) FROM click_events WHERE clicked_at >= datetime('now', '-7 days')"
        ).fetchone()[0],
        "estimated_monthly_infra_cost_usd": 1.50,
    }

    coverage = [
        dict(r)
        for r in conn.execute(
            """
            SELECT c.name AS category,
                   COUNT(DISTINCT em.id) AS models,
                   COUNT(DISTINCT rp.id) AS parts,
                   COUNT(DISTINCT CASE WHEN cl.published = 1 AND cl.relationship_type = 'compatible' THEN cl.id END) AS verified_links
            FROM categories c
            LEFT JOIN equipment_models em ON em.category_id = c.id
            LEFT JOIN replacement_products rp ON rp.category_id = c.id
            LEFT JOIN compatibility_links cl ON cl.equipment_model_id = em.id
            GROUP BY c.id
            ORDER BY models DESC
            """
        )
    ]

    top_exceptions = [
        dict(r)
        for r in conn.execute(
            """
            SELECT id, severity, issue_type, entity_ref, summary, created_at
            FROM exception_queue
            WHERE status = 'open'
            ORDER BY CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
                     created_at DESC
            LIMIT 10
            """
        )
    ]

    clicks_by_retailer = [
        dict(r)
        for r in conn.execute(
            """
            SELECT program_key, region, COUNT(*) AS clicks
            FROM click_events
            WHERE clicked_at >= datetime('now', '-7 days')
            GROUP BY program_key, region
            ORDER BY clicks DESC
            """
        )
    ]

    md_lines = [
        "# FitLedger Weekly Executive & Data Health Digest",
        f"**Generated (UTC):** {kpis['generated_at']}",
        f"**Monetization Status:** {'ACTIVE' if monetization_on else 'INACTIVE (Non-affiliate links active)'}",
        "",
        "## 1. Core Asset Metrics",
        f"- **Equipment Models:** {kpis['equipment_models']}",
        f"- **Replacement Products:** {kpis['replacement_products']}",
        f"- **Verified Compatibility Relationships:** {kpis['verified_compatible_links']}",
        f"- **Verified Fit-Trap (Incompatible) Warnings:** {kpis['verified_incompatibility_warnings']}",
        f"- **Estimated Monthly Infrastructure Cost:** ${kpis['estimated_monthly_infra_cost_usd']:.2f} USD (domain amortized; Oracle Cloud / Cloudflare Free)",
        "",
        "## 2. Exception-Based Action Queue",
        f"- **Open Exceptions Requiring Review:** {kpis['open_exceptions']}",
        f"- **New User Issue Reports (7d):** {kpis['new_user_reports_7d']}",
        f"- **Broken Retailer Links:** {kpis['broken_links']}",
        f"- **Failed Ingestion Jobs (7d):** {kpis['failed_ingestion_runs_7d']}",
        f"- **Outbound Retailer Clicks (7d):** {kpis['clicks_7d']}",
        "",
        "## 3. Coverage by Category",
        "| Category | Models | Parts | Verified Links |",
        "| :--- | ---: | ---: | ---: |",
    ]
    for row in coverage:
        md_lines.append(f"| {row['category']} | {row['models']} | {row['parts']} | {row['verified_links']} |")

    md_lines.append("")
    md_lines.append("## 4. Open Exceptions (Top 10)")
    if not top_exceptions:
        md_lines.append("_No open exceptions. No manual database review needed this week._")
    else:
        for ex in top_exceptions:
            md_lines.append(f"- **[{ex['severity'].upper()}]** `{ex['issue_type']}` ({ex['entity_ref']}): {ex['summary']}")

    return {
        "kpis": kpis,
        "coverage": coverage,
        "top_exceptions": top_exceptions,
        "clicks_by_retailer_7d": clicks_by_retailer,
        "markdown": "\n".join(md_lines) + "\n",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate FitLedger weekly executive digest.")
    parser.add_argument("--db", type=Path, default=DEFAULT_DB_PATH)
    parser.add_argument("--out-md", type=Path, default=EXPORTS_DIR / "latest_weekly_report.md")
    parser.add_argument("--out-json", type=Path, default=EXPORTS_DIR / "latest_weekly_report.json")
    args = parser.parse_args()

    conn = sqlite3.connect(str(args.db))
    conn.row_factory = sqlite3.Row
    summary = generate_weekly_summary(conn)
    conn.close()

    args.out_md.parent.mkdir(parents=True, exist_ok=True)
    args.out_md.write_text(summary["markdown"], encoding="utf-8")
    args.out_json.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(summary["markdown"])


if __name__ == "__main__":
    main()
