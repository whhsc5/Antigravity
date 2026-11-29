# Maintenance & Operations Playbook — FitLedger

FitLedger is designed to operate in **under 2 hours per week** using an **exception-based management model**: automation runs quietly on a weekly schedule, and you only intervene when an exception, broken link, user report, or planned catalog expansion requires judgment.

---

## 1. Weekly Founder Routine (Target: 20–45 Minutes / Week)

Every Monday at `06:00`, the automated n8n workflow (or `workflows/cron_maintenance.sh`) runs:
1. `pipeline/validate.py --check-links` (verifies database integrity, flags records > 180 days stale, checks retailer links politely)
2. `pipeline/weekly_report.py` (writes `reports/weekly_digest.md` & `reports/weekly_digest.json`)
3. Alerts you **only if** open exceptions, open user reports, or broken links exceed zero.

### Your Weekly Checklist
1. **Scan the Weekly Digest** (`reports/weekly_digest.md` or via `http://127.0.0.1:8787/admin` over SSH tunnel):
   - If `Open Exceptions = 0` and `Open User Reports = 0` -> **Done in 5 minutes.**
2. **Resolve Any Open Exceptions** in the Admin Dashboard:
   - **`broken_link`**: Verify whether the retailer moved or discontinued the SKU; update the URL in `data/sources/*.json` or mark discontinued.
   - **`compatibility_conflict`**: Check both cited official manuals; keep only the verified relationship and mark the exception resolved.
   - **`stale_verification` (> 180 days)**: Spot-check the manufacturer's current filter chart and bump `verification_date` in the JSON manifest.
3. **Triage User Issue Reports** (`wrong_fit`, `broken_link`, `missing_model`):
   - Verify against official manufacturer documentation before making any change; mark report resolved with a short note.
4. **Rebuild & Push** (only if you edited `data/sources/*.json`):
   ```bash
   PYTHONPATH=. python3 pipeline/ingest.py
   PYTHONPATH=. python3 pipeline/validate.py
   PYTHONPATH=. python3 pipeline/export_site_data.py
   cd web && npm run build && cd ..
   PYTHONPATH=. python3 -m pytest -v tests/
   git add data/sources web/src/data/catalog.json && git commit -m "chore(data): weekly compatibility update" && git push
   ```
   Cloudflare Pages automatically deploys the updated static site in ~30 seconds.

---

## 2. Monthly Check-In (Target: 30–45 Minutes / Month)

1. **Google Search Console Review:**
   - Check top queries with impressions but low clicks -> identify high-demand model numbers or Costco SKU aliases missing from `data/sources/`.
   - Check indexing coverage to verify zero thin/duplicate page warnings.
2. **Affiliate & Click Performance:**
   - Review click counts by retailer (`CA` vs. `US`) in the Admin Dashboard alongside your Amazon Associates CA/US and affiliate network dashboards.
   - Verify Amazon Associates compliance (valid disclosures, no stale cached pricing, minimum qualifying sales in first 180 days).
3. **Database Backup:**
   - `data/sources/*.json` in Git is your deterministic rebuild source of truth, so the catalog can always be regenerated cleanly.
   - Copy `data/fitledger.db` monthly (to preserve historical `click_events`, `issue_reports`, and `ingestion_runs`) to encrypted object storage or local backup.

---

## 3. Adding New Models, Parts, or Categories

All catalog additions go through version-controlled manifests in `data/sources/`:

1. Add the equipment model(s), replacement product(s), and compatibility link(s) to the appropriate JSON manifest (or create a new file such as `data/sources/humidifier_pads_oem.json`).
2. Ensure **every** record includes:
   - `source_url` (official manufacturer or documented third-party spec page)
   - `source_document_ref` (manual or chart title)
   - `verification_date` (`YYYY-MM-DD`)
   - `compatibility_evidence` (factual quote/summary of proof)
3. Run the 4-command verification sequence:
   ```bash
   PYTHONPATH=. python3 pipeline/ingest.py
   PYTHONPATH=. python3 pipeline/validate.py
   PYTHONPATH=. python3 pipeline/export_site_data.py
   PYTHONPATH=. python3 -m pytest -v tests/
   ```
4. Commit and push to deploy.

---

## 4. Credential & Security Hygiene

- Rotate `ADMIN_PASSWORD` every 6–12 months in `.env` on the Oracle VM and restart the container (`docker compose restart admin`).
- Never paste `.env` contents into chat, issues, or Git commits.
- Keep Oracle Cloud VM OS packages updated quarterly (`sudo apt-get update && sudo apt-get upgrade`).
