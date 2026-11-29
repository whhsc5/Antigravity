# FitLedger (Working Name: FindMyPart)

**FitLedger** is an automated, source-verified household replacement parts and filter compatibility engine built for low-maintenance, high-trust consumer search across **Canada and the United States**.

> **Brand Note:** Market research identified an active Australian auto/motorcycle parts business using `findmypart.com.au`. **FitLedger** is recommended as the clean commercial brand name for North America.
>
> **Monetization Safeguard:** Outbound affiliate tracking is **inactive by default** (`MONETIZATION_ACTIVE=false`). All retailer links currently resolve as direct non-affiliate links until real partner credentials are configured by the founder.

---

## Verified Launch Catalog (Phase 1: Air Purifier Filters)

Every compatibility match published to the consumer website is backed by documented manufacturer charts, owner manuals, or verified third-party manufacturer specifications. Unverified matches are never published.

| Metric | Verified Current Count |
| --- | --- |
| Active Equipment Category | **Air Purifier Filters** (non-safety-critical consumables) |
| Verified Equipment Models | **88** across **9** brands (`Honeywell`, `Winix`, `Levoit`, `Coway`, `Blueair`, `Dyson`, `Shark`, `GermGuardian`, `Medify Air`) |
| Documented Replacement Filters | **72** (`58` genuine OEM + `14` documented third-party from `Filterbuy`, `Filters Fast`, `Nispira`, `Fil-fresh`, `HQRP`) |
| Verified Compatibility Links | **180** (`140` manufacturer-confirmed + `40` documented third-party) |
| Verified Negative Fit-Trap Warnings | **12** documented incompatible pairs (e.g., Winix 5500-2 vs. Filter A `115115`; Blueair 211+ vs. 211+ Auto vs. 211i Max) |
| Side-by-Side Comparison Pages | **46** |
| Generated Static Pages | **226** HTML pages + `/sitemap.xml` + `/robots.txt` |
| Open Data Quality Exceptions | **0** |

---

## Repository Layout

```text
fitledger/
├── config/
│   └── affiliates.json             # Centralized CA & US retailer affiliate configuration
├── data/
│   ├── sources/                    # Version-controlled, source-cited JSON ingestion manifests
│   │   ├── air_purifier_oem.json
│   │   └── air_purifier_aftermarket.json
│   └── fitledger.db                # Generated SQLite source-of-truth compatibility database
├── pipeline/
│   ├── schema.sql                  # 11-table relational schema (many-to-many + audit + exceptions)
│   ├── normalize.py                # Brand, model, part normalization & validation
│   ├── affiliate.py                # Centralized CA/US affiliate URL builder (inactive by default)
│   ├── ingest.py                   # Idempotent ingestion, deduplication & conflict detection
│   ├── validate.py                 # Automated quality gates, staleness & polite link checks
│   ├── export_site_data.py         # Exports strictly published/verified records to web/
│   └── weekly_report.py            # Generates weekly founder executive & exception digest
├── web/                            # Astro 5 + TypeScript + Vanilla CSS static consumer website
│   ├── public/robots.txt
│   └── src/
│       ├── components/             # ModelSearch, PartCard, Breadcrumbs, ReportIssueBox
│       ├── layouts/BaseLayout.astro
│       ├── lib/                    # Typed catalog loader & evidence-based guides
│       ├── pages/                  # Homepage, models, parts, compare, categories, brands, guides, legal, sitemap
│       └── styles/global.css
├── admin/                          # Private FastAPI founder dashboard (HTTP Basic Auth, fails closed)
│   ├── app.py
│   └── templates/dashboard.html
├── workflows/
│   ├── n8n_weekly_maintenance.json # Importable self-hosted n8n weekly workflow
│   └── cron_maintenance.sh         # Zero-dependency cron fallback script
├── tests/                          # Pytest unit, pipeline, admin auth & Playwright Chromium E2E tests
├── Dockerfile.admin
├── docker-compose.yml
├── requirements.txt
└── .env.example
```

---

## Quickstart (Local Development & Verification)

### 1. Install Dependencies

```bash
# Python pipeline, admin API, and test dependencies
python3 -m pip install -r requirements.txt

# Static consumer website dependencies
cd web && npm install && cd ..
```

### 2. Run the Data Pipeline & Export Catalog

```bash
# Ingest source-cited manifests into SQLite (idempotent)
PYTHONPATH=. python3 pipeline/ingest.py

# Validate database integrity (add --check-links for live HTTP checks)
PYTHONPATH=. python3 pipeline/validate.py

# Export strictly verified, published records to web/src/data/catalog.json
PYTHONPATH=. python3 pipeline/export_site_data.py

# Generate weekly founder summary (Markdown + JSON)
PYTHONPATH=. python3 pipeline/weekly_report.py
```

### 3. Build & Preview the Static Consumer Website

```bash
cd web
npm run build
npm run preview
```

### 4. Run the Private Founder Admin Dashboard Locally

```bash
cp .env.example .env
# Edit .env and set a strong ADMIN_PASSWORD (the admin service fails closed with HTTP 503 if unset)
set -a && source .env && set +a
PYTHONPATH=. python3 -m uvicorn admin.app:app --host 127.0.0.1 --port 8787
# Open http://127.0.0.1:8787/admin
```

### 5. Run the FitLedger MCP Server or Read-Only Agent Query API

```bash
# Pure-Python MCP JSON-RPC 2.0 stdio server (works with Claude Desktop, Cursor, Antigravity, Codex CLI)
PYTHONPATH=. python3 -m mcp_server.server

# Optional live read-only public Agent Query API (isolated from private admin)
PYTHONPATH=. python3 -m uvicorn agent_api.app:app --host 127.0.0.1 --port 8788
```

The static build (`web/dist/`) also pre-generates zero-cost agent endpoints directly on the CDN:
`/llms.txt`, `/llms-full.txt`, `/api/v1/index.json`, `/api/v1/compatibility.json`, `/api/v1/models.json`, `/api/v1/models/<slug>.json` (88 endpoints), `/api/v1/parts/<slug>.json` (72 endpoints), `/api/v1/openapi.json`, `/.well-known/agent.json`, and `/agents/`.

### 6. Run All Automated, Agent/MCP & Browser E2E Tests

```bash
PYTHONPATH=. python3 -m pytest -v tests/
```

Tests verify normalization, invalid-record rejection, duplicate/conflict detection, auto-unpublishing on conflicts, affiliate URL activation rules, admin fail-closed auth, live Playwright browser user journeys across desktop & mobile (`390x844`), SEO metadata, `/sitemap.xml`, `/robots.txt`, and live admin dashboard authentication.

---

## Documentation Index

| Document | Purpose |
| --- | --- |
| [MARKET_RESEARCH.md](MARKET_RESEARCH.md) | 10-category weighted opportunity matrix, competitor audit, AI Overview analysis, brand naming |
| [BUSINESS_MODEL.md](BUSINESS_MODEL.md) | Competitive moat strategy, unit economics, downside/base/upside financial model |
| [MONETIZATION.md](MONETIZATION.md) | Verified Canadian & US affiliate programs, commission rates, compliance rules, revenue roadmap |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design, stack justification, multi-category extensibility, security architecture |
| [DATA_SOURCES.md](DATA_SOURCES.md) | Legal/robots/licensing compliance policy and inventory of every verified manufacturer & aftermarket source |
| [DATA_QUALITY.md](DATA_QUALITY.md) | 4-tier confidence taxonomy, evidence gates, conflict detection, and exception handling |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Zero-cost static hosting + Oracle Cloud ARM VM private admin deployment guide |
| [MAINTENANCE.md](MAINTENANCE.md) | Under-2-hours/week exception-based founder operating manual |
| [ROADMAP.md](ROADMAP.md) | Category expansion sequence (Furnace Humidifiers, Pool/Spa) and feature milestones |
| [AGENTS.md](AGENTS.md) | Engineering rules, zero-fabrication policy, and runbooks for AI coding agents (Codex / Antigravity) |
