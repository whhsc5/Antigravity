# Data Quality & Verification Framework — FitLedger

Accuracy is FitLedger's primary competitive moat. A single wrong filter recommendation destroys consumer trust and increases product returns. Therefore, the pipeline enforces **zero-inference publishing**: no match is published unless backed by explicit documentary evidence.

---

## 1. Four-Tier Confidence Taxonomy

Every record in `compatibility_links` and `replacement_products` is assigned one of four explicit confidence statuses defined in [pipeline/schema.sql](pipeline/schema.sql):

| Status | Meaning | Published to Public Site? | UI Badge |
| --- | --- | --- | --- |
| `manufacturer_confirmed` | Directly confirmed in the OEM's official owner manual, filter chart, or official product page | **Yes** | Verified OEM (`Manufacturer-Confirmed`) |
| `documented_third_party` | Explicitly documented by a reputable third-party filter manufacturer specifying exact OEM part replacement | **Yes** (clearly distinguished from OEM) | `Documented 3rd-Party` |
| `unverified_potential` | Candidate match not yet backed by official source evidence | **NEVER** (auto-quarantined by `ingest.py` and stripped by `export_site_data.py`) | Not displayed |
| `conflicting` | Two sources disagree on compatibility or dimensions | **NEVER** (auto-unpublished + escalated to `exception_queue`) | Not displayed |

---

## 2. Hard Automated Quality Gates

Implemented across [pipeline/normalize.py](pipeline/normalize.py), [pipeline/ingest.py](pipeline/ingest.py), [pipeline/validate.py](pipeline/validate.py), and [pipeline/export_site_data.py](pipeline/export_site_data.py):

1. **Model Number Normalization & Validation:**
   - Canonicalizes manufacturer names (e.g., `Honeywell Home` -> `Honeywell`, `Guardian Technologies` -> `GermGuardian`).
   - Generates hyphen-free and space-free lookup variants automatically (e.g., `5500-2` -> `55002`, `HPA-300` -> `HPA300`).
   - Rejects placeholders (`TBD`, `UNKNOWN`, `N/A`, `TEST`, `PLACEHOLDER`) and malformed strings into `exception_queue` (`invalid_model`).
2. **Mandatory Evidence Gate:**
   - Every published model, part, and compatibility link must supply a valid `http(s)://` `source_url`, non-empty `source_document_ref`, ISO `verification_date`, and `compatibility_evidence`.
   - Any record failing this check is quarantined (`publish_status = 'quarantined'`) and logged as `missing_evidence`.
3. **Duplicate Detection (Idempotency):**
   - Models are uniquely keyed by `(manufacturer_id, normalized_model_number)`.
   - Parts are uniquely keyed by `(manufacturer_id, normalized_part_number)`.
   - Re-running ingestion updates existing records cleanly rather than creating duplicate pages.
4. **Conflict Detection & Auto-Unpublish:**
   - **Dimension conflict:** If a new source reports materially different physical dimensions for an existing part, the pipeline flags `dimension_conflict` in `exception_queue`.
   - **Compatibility contradiction:** If one source states a part is compatible (`primary_filter`) and another states it is incompatible (`incompatible_warning`) for the exact same model, the pipeline immediately sets `confidence_status = 'conflicting'` and `publish_status = 'quarantined'`, removing it from public export until resolved by the founder.
5. **Negative Fit-Trap Assertions:**
   - Known dangerous look-alike traps (e.g., Winix Filter A `115115` vs. Winix `5500-2`, Blueair `211+` vs. `211+ Auto` vs. `211i Max`, Dyson `TP02` vs. `TP04`) are explicitly modeled with `relationship_type = 'incompatible_warning'` and surfaced in amber/red warning boxes on model pages.
6. **Staleness & Broken Link Checks (`pipeline/validate.py`):**
   - Flags any published record whose `verification_date` is older than **180 days** (`STALE_DAYS = 180`).
   - Checks retailer and source URLs politely when run with `--check-links`, flagging `404`/`410` dead links to `exception_queue` (`broken_link`).
7. **Export Firewall (`pipeline/export_site_data.py`):**
   - Hard SQL filter (`publish_status = 'published' AND confidence_status IN ('manufacturer_confirmed', 'documented_third_party')`) guarantees that quarantined, unverified, or conflicting records can **never** leak into `web/src/data/catalog.json`.

---

## 3. Automated Quality Test Coverage

All quality rules are continuously verified in [tests/test_pipeline.py](tests/test_pipeline.py):
- Manufacturer & model normalization (`test_manufacturer_and_model_normalization`)
- Invalid / placeholder model rejection (`test_invalid_model_validation`)
- Duplicate handling, unverified quarantine, dimension conflicts, and compatibility contradiction auto-unpublish (`test_duplicate_conflict_unverified_and_invalid_handling`)
- Malformed JSON ingestion error logging & broken-link validator detection (`test_ingestion_failure_and_broken_link_validation`)
- Production database launch-standard assertions (`>= 80` models, `>= 100` verified links, `0` unverified published links, `0` open exceptions) (`test_production_database_meets_launch_standards`)

---

## 4. Exception Queue Resolution SLA

| Exception Type | Severity | Auto-Action Taken | Founder Review Target |
| --- | --- | --- | --- |
| `compatibility_conflict` | `critical` | Auto-quarantined from public site | Within 7 days (weekly digest) |
| `missing_evidence` | `high` | Quarantined from public site | Within 7 days |
| `broken_link` | `high` | Flagged in DB + weekly digest | Within 7 days |
| `dimension_conflict` | `medium` | Logged; existing verified dimension kept | Next weekly review |
| `invalid_model` / `ingestion_error` | `high` | Rejected from DB | Next weekly review |
| User `issue_reports` (`wrong_fit`) | `high` | Queued in Admin Dashboard | Within 7 days |
