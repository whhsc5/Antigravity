# System Architecture — FitLedger

FitLedger is engineered around four strict founder constraints: **near-zero infrastructure cost**, **< 2 hours/week ongoing maintenance**, **zero fabrication of compatibility claims**, and **multi-category expansion without code rewrites**.

---

## 1. Architectural Overview

FitLedger separates concerns into five loosely coupled modules so that the public consumer experience has **zero runtime database dependencies** and **zero public attack surface on administrative tools**:

```text
[Source Manifests: data/sources/*.json]
               │
               ▼
   (1) Data Ingestion & Validation Pipeline (Python + SQLite)
       • normalize.py      — canonical brand/model/part formatting
       • ingest.py         — idempotent upsert, dedupe, conflict auto-unpublish
       • validate.py       — quality gates, staleness, polite link checking
       • weekly_report.py  — exception & KPI digest (n8n / cron)
               │
               ▼
   [SQLite Source of Truth: data/fitledger.db] ◄────────────────────┐
               │                                                    │
      ┌────────┴───────────────────────────────┐                    │
      ▼                                        ▼                    │
(2) Static Catalog Exporter          (3) Private Founder Admin      │
    • export_site_data.py                • FastAPI (admin/app.py)   │
    • Strips unverified/conflicting      • Strictly bound 127.0.0.1 │
    • Applies config/affiliates.json     • HTTP Basic Auth          │
      │                                  • Fails closed (HTTP 503)  │
      ▼                                  • Triage exceptions/reports│
[web/src/data/catalog.json]                                         │
      │                                                             │
      ▼                                                             │
(4) Public Static Website (Astro 5 + TypeScript + Vanilla CSS)      │
    • Pre-renders 226+ HTML pages, sitemap.xml, robots.txt          │
    • Client-side typo-tolerant model search & CA/US region toggle  │
    • Optional privacy-safe POST /api/public/click & /report ───────┘
      │
      ▼
[Cloudflare Pages Free Tier OR Oracle Cloud ARM VM + Caddy]
```

---

## 2. Technology Stack & Justification

| Layer | Technology | Why Selected for Founder Constraints |
| --- | --- | --- |
| **Database** | **SQLite 3** (`pipeline/schema.sql`) | Zero cost, zero daemon administration, ACID transactions, single-file backup, handles 100K+ compatibility links effortlessly on Oracle ARM VM. |
| **Data Pipeline** | **Python 3.12** (stdlib-first) | Founder familiarity, zero paid API dependencies, fast deterministic validation, trivial integration with `cron` and self-hosted `n8n`. |
| **Public Frontend** | **Astro 5 + TypeScript + Vanilla CSS** | Pure static HTML output (`0 KB` framework runtime overhead), sub-3s full rebuild for 226 pages, top Core Web Vitals for SEO, free global CDN hosting on Cloudflare Pages. |
| **Search** | **Static JSON Index + Client-Side Normalization & Levenshtein Fuzzy Matching** | Zero search-server cost (no Algolia/Meilisearch bill), instant `< 10ms` autocomplete, supports hyphen/space variants and Costco SKU aliases. |
| **Affiliate Engine** | **Centralized JSON Config + Python Builder** (`config/affiliates.json`, `pipeline/affiliate.py`) | One-place credential management across CA & US retailers; defaults to inactive non-affiliate links; zero hardcoded tags in page templates. |
| **Private Admin** | **FastAPI + Jinja2** (`admin/app.py`) | Lightweight (< 60 MB RAM), constant-time Basic Auth, fails closed when unconfigured, shares the exact SQLite DB and Python modules. |
| **Automation** | **Self-hosted n8n + Bash Cron Fallback** (`workflows/`) | Uses founder's existing Oracle Cloud ARM VM; weekly automated validation, digest generation, and exception alerting. |

---

## 3. Relational Data Model (`pipeline/schema.sql`)

The database enforces a strict **many-to-many** compatibility architecture via 11 normalized tables:

1. `categories` — Category metadata, slug, safety-critical flag (`is_safety_critical = 0` enforced for Phase 1), active status.
2. `manufacturers` — Canonical brand names, slugs, official websites, support URLs.
3. `equipment_models` — Canonical model number, normalized key (`HPA300`), series, room coverage, filter family, main filter slot count, fit-trap notes, publication status (`published` / `draft` / `quarantined`), verification date, source citation.
4. `model_aliases` — Alternative formatting, retailer SKUs (e.g., Costco Canada `#1051641` -> Winix `C535`), and common consumer search variants.
5. `replacement_products` — OEM and third-party part numbers, OEM equivalent cross-reference, filtration grade, carbon media type, dimensions (in + mm), pack quantity, replacement interval, confidence status, source citation.
6. `compatibility_links` — Many-to-many junction between `equipment_models` and `replacement_products` with `relationship_type` (`primary_filter`, `pre_filter`, `combo_pack`, `specialty_upgrade`, `incompatible_warning`), `quantity_required_per_unit`, `confidence_status`, `compatibility_evidence`, `compatibility_restrictions`, `source_url`, `source_document_ref`, `verification_date`, and `publish_status`.
7. `retailer_links` — Region-tagged (`CA` / `US`) retailer purchase targets, ASIN/SKU metadata, HTTP validation status, and last-checked timestamp.
8. `ingestion_runs` — Audit log of every pipeline run (counts of inserted, updated, quarantined, failed records).
9. `exception_queue` — Actionable founder review items (conflicts, broken links, invalid inputs, missing evidence) with severity and resolution status.
10. `issue_reports` — Consumer-submitted broken-link and compatibility error reports.
11. `click_events` — Privacy-safe aggregate outbound retailer click counts (no cookies, no IP addresses, no PII).

---

## 4. Multi-Category Extensibility (Zero Code Rewrite)

Expanding from **Air Purifier Filters** to **Furnace Humidifier Pads**, **Pool & Spa Filters**, or **Refrigerator Water Filters** requires **zero schema migrations and zero frontend code changes**:

1. Add a category entry in `data/sources/<new_category>_oem.json` with `"category_slug": "furnace-humidifier-pads"`.
2. Run `pipeline/ingest.py` -> `pipeline/validate.py` -> `pipeline/export_site_data.py`.
3. Run `npm run build` in `web/`.

Astro dynamically generates `/categories/<category>/`, `/brands/<brand>/`, `/models/<slug>/`, `/parts/<slug>/`, `/compare/<slug>/`, and updates `/sitemap.xml` and the homepage search index automatically from `web/src/data/catalog.json`.

---

## 5. Security & Privacy Architecture

- **Public Static Surface:** The public website is static HTML/CSS/JS with no database connection, no admin routes, no user login system, and no server-side attack surface.
- **Private Admin Fail-Closed Design:** `admin/app.py` refuses all `/admin` requests with `HTTP 503` if `ADMIN_PASSWORD` is missing or left as a placeholder. When configured, it enforces HTTP Basic Auth using `secrets.compare_digest` and binds by default to `127.0.0.1:8787` (never `0.0.0.0` on a public firewall).
- **Zero Secrets in Git:** `.gitignore` excludes `.env`, `*.db`, `reports/`, and runtime artifacts. `.env.example` contains only safe non-functional placeholders.
- **No PII Tracking:** Outbound click tracking records only page path, part slug, retailer program key, and region (`CA`/`US`). No cookies, session IDs, user agents, or IP addresses are stored.
