# Data Sources & Legal Compliance — FitLedger

The core business asset of FitLedger is a **defensible, source-cited compatibility database**. Every published claim must trace back to an official manufacturer manual, official compatibility chart, or documented third-party manufacturer specification.

---

## 1. Legal, Ethical & Access Compliance Policy

1. **Facts vs. Creative Expression:** Part-to-model compatibility specifications (model numbers, part numbers, physical dimensions, filter quantities) are factual technical data. FitLedger stores structured factual relationships and writes original consumer summaries; it never scrapes or republishes copyrighted manual prose, product photography, or marketing copy.
2. **Strict Anti-Bypass Rule:** FitLedger **never** bypasses CAPTCHAs, Cloudflare/bot challenges, login walls, rate limits, or `robots.txt` restrictions. If a retailer or manufacturer blocks automated access, that domain is excluded from automated fetching.
3. **Polite Link Verification:** `pipeline/validate.py --check-links` sends low-frequency, identifiable `HEAD`/`GET` requests with per-domain throttling and timeouts solely to detect dead `404`/`410` URLs. HTTP `403`/`429` responses from bot-protected retailers are logged as `blocked_or_rate_limited` and never aggressively retried.
4. **No Amazon Scraping or Unauthorized Price Caching:** FitLedger never scrapes Amazon product pages or displays fabricated or uncached Amazon prices. Live pricing is only permitted after official Amazon Creators API / PA-API approval and must strictly follow Amazon's timestamp and freshness requirements.
5. **Non-Safety-Critical Scope:** Phase 1 is restricted exclusively to **non-safety-critical air purifier consumables** (HEPA and activated carbon filters). Gas valves, electrical controls, pressure components, and structural safety parts are explicitly excluded.

---

## 2. Verified Manufacturer Sources (OEM — 9 Brands)

All 88 equipment models and 58 genuine OEM replacement filters in [data/sources/air_purifier_oem.json](data/sources/air_purifier_oem.json) were verified against official manufacturer documentation (last verified `2026-11-28`):

| Manufacturer | Primary Official Documentation Sources | Scope Covered |
| --- | --- | --- |
| **Honeywell** (Kaz / Helen of Troy) | `honeywellpluggedin.com` filter replacement charts & HPA/InSight owner manuals | 13 models (`HPA060`–`HPA8350`), Filter R (`HRF-R1`/`R2`/`R3`), Filter A (`HRF-A100`/`A200`/`A300`/`AP1`), Filter H (`HRF-H1`) |
| **Winix** | `winixamerica.com` official filter finder & model manuals (including Costco exclusive `C535`/`C545`/`C909`) | 14 models (`5300-2`, `5500-2`, `5510`, `5520`, `6300-2`, `C535`, `C545`, `C909`, `AM80`, `AM90`, `A230`, `A231`, `P300`, `5500`), Filters A, H, O, S, U, V |
| **Levoit** (VeSync) | `levoit.com` official replacement filter pages & Core / Vital / LV manuals | 11 models (`Core Mini-P`, `Core 200S`, `Core 300/300S`, `Core 400S`, `Core 600S`, `Vital 100/100S-P/200S-P`, `LV-H132`, `LV-PUR131`), standard & specialty OEM filters |
| **Coway** | `cowaymega.com` official Airmega replacement filter chart & manuals | 12 models (`AP-1512HH`, `AP-1512HHS`, `Airmega 150/160/200M/230/240/250/250S/300/300S/400/400S`) |
| **Blueair** | `blueair.com` official Blue Pure filter compatibility guides (explicitly separating Gen 1, Auto, and Max generations) | 12 models (`411`, `411+`, `411 Auto`, `411i Max`, `311`, `311+`, `311 Auto`, `311i Max`, `211+`, `211+ Auto`, `211i Max`, `511i Max`) |
| **Dyson** | `dyson.com` / `dysoncanada.ca` official replacement filter lookup by TP/HP/DP generation | 10 models (`TP01`, `TP02`, `TP04`, `TP07`, `TP09`, `HP01`, `HP02`, `HP04`, `HP07`, `HP09`), `965432-01`, `968125-03`, `968126-03`, `972132-01` |
| **Shark** | `sharkclean.com` official Air Purifier 4 / 6 / NeverChange compatibility specifications | 6 models (`HP100`, `HP102`, `HP200`, `HP202`, `HC450`, `HC502`), `HE1FKBAS`, `HE1FKPET`, `HE2FKBAS`, `HE2FKPET` |
| **GermGuardian** | `guardiantechnologies.com` official Filter B / C / E / G replacement chart | 6 models (`AC4100`, `AC4825`, `AC4880`, `AC5000`, `AC5250PT`, `AC5300`, `CDAP5500`) |
| **Medify Air** | `medifyair.com` official MA-series H13 True HEPA replacement cartridge specifications | 4 models (`MA-14`, `MA-25`, `MA-40`, `MA-50`), `MA-14R`, `MA-25R`, `MA-40R`, `MA-50R` |

---

## 3. Verified Third-Party Aftermarket Sources (5 Brands)

All 14 third-party replacement products and 40 aftermarket compatibility links in [data/sources/air_purifier_aftermarket.json](data/sources/air_purifier_aftermarket.json) are strictly tagged `confidence_status = "documented_third_party"` and cite the aftermarket brand's own published compatibility listing:

| Third-Party Brand | Source Reference | Notes & Labeling |
| --- | --- | --- |
| **Filterbuy** | `filterbuy.com` official replacement filter catalog | Documented carbon pre-filter equivalents for Honeywell `HRF-A100` / `A200` / `A300` |
| **Filters Fast** | `filtersfast.com` house-brand compatibility listings | Documented True HEPA + Carbon set for Coway `AP-1512HH` / `200M` |
| **Nispira** | `nispira.com` official product compatibility specifications | Documented equivalents for Levoit `Core 400S`, Blueair `211i Max`, Medify `MA-40`/`MA-50`, Shark `HP200`/`HP202` |
| **Fil-fresh** | Official Fil-fresh product compatibility tables | Documented equivalents for Levoit `Core 300`/`300S` and Coway `AP-1512HH` |
| **HQRP** | `hqrp.com` official replacement filter specifications | Documented equivalents for Honeywell `HRF-R2` and Dyson `968125-03` / `968126-03` |

---

## 4. Excluded Sources (Do Not Automate Without Permission)

- Marketplace user reviews / Q&A answers (unverified, prone to misidentified model suffixes).
- Retailers enforcing anti-bot challenges or Terms of Service forbidding automated extraction (e.g., Amazon HTML scraping, Home Depot automated scraping).
- Unbranded/generic marketplace listings lacking a traceable manufacturer SKU or published specification sheet.

---

## 5. Adding New Sources Safely

To add a new brand or category (e.g., AprilAire / Honeywell furnace humidifier pads):
1. Verify official manufacturer chart URL and confirm it is publicly readable without bypassing access controls.
2. Author a structured JSON manifest in `data/sources/` with `source_url`, `source_document_ref`, `verification_date`, and `compatibility_evidence` on **every** record.
3. Run `PYTHONPATH=. python3 pipeline/ingest.py` and `PYTHONPATH=. python3 pipeline/validate.py` to enforce all automated quality gates before exporting to `web/`.
