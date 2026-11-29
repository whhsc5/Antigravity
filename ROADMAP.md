# Product & Business Roadmap — FitLedger

This roadmap sequences FitLedger from validated MVP launch through multi-category expansion and revenue diversification while strictly preserving `< 2 hours/week` maintenance and near-zero fixed overhead.

---

## Phase 1: Launch, Indexing & Initial Validation (Months 1–3)

**Goal:** Validate organic search demand, CTR, and real consumer conversion in **Air Purifier Filters** (88 models, 72 parts, 180 verified compatibility links) before expanding engineering scope.

- [ ] Founder selects and purchases clean domain (recommended: `fitledger.com` or `.ca`/`.com` pair).
- [ ] Deploy static site to Cloudflare Pages free tier; deploy private Admin API on Oracle Cloud ARM VM (`127.0.0.1:8787`).
- [ ] Submit `/sitemap.xml` to Google Search Console and Bing Webmaster Tools; verify indexing of all 226 pages.
- [ ] Apply to **Amazon Associates Canada (6% Home)**, **Amazon Associates US (3% Home)**, **Home Depot CA (Impact/FlexOffers)**, **RONA CA**, and **Sylvane (CJ Affiliate)** once site is live with clean disclosures.
- [ ] Activate `MONETIZATION_ACTIVE=true` after first partner approval and monitor real RPM/EPC.
- [ ] Add top 25–40 missing air purifier models discovered directly from Google Search Console impression queries (e.g., additional Costco Canada exclusives, Honeywell QuietClean, Rabbit Air, Alen, Austin Air).

**Go / No-Go Validation Gate (End of Month 3):**
- Organic impressions growing month-over-month in Search Console on long-tail model queries (`[model] replacement filter`).
- Outbound click-through rate on model/comparison pages `>= 10%`.

---

## Phase 2: Second Category Expansion — Furnace Humidifier Pads (Months 4–6)

**Goal:** Capture seasonal Q4/Q1 high-margin Canadian & Northern US demand using the exact same database schema and Astro templates (**zero frontend rewrite**).

- **Why #2 (4.23 / 5.00 in [MARKET_RESEARCH.md](MARKET_RESEARCH.md)):** Extremely high Canadian homeowner relevance, severe model-number confusion across OEM-rebranded furnaces, annual recurring replacement, and low competitor clarity.
- **Target Initial Coverage (80–120 verified relationships):**
  - **AprilAire** (Models `300`, `400`, `500`, `550`, `560`, `600`, `700`, `760` -> Water Panels `#10`, `#12`, `#35`, `#45`)
  - **Honeywell Home** (`HE100`, `HE150`, `HE200`, `HE220`, `HE225`, `HE250`, `HE260`, `HE265`, `HE300`, `HE360` -> `HC22E`, `HC26E`)
  - **GeneralAire** (`1042`, `1099`, `1137`, `SL16` -> `#990-13`, `#1099-20`, `#GA10`)
  - **Lennox / Carrier / Bryant** OEM cross-references (non-safety-critical evaporative water panels only; strictly excluding gas valves, solenoids, and electrical controls).
- **Monetization Boost:** Strong Home Depot CA, Amazon CA (6%), and HVAC filter specialty affiliate overlap.

---

## Phase 3: Third Category & High-AOV Consumables (Months 7–12)

Evaluate and launch the next highest-scoring non-safety-critical category based on Phase 1–2 conversion data:

- **Option A — Pool & Spa Cartridge Filters** (Score 4.10/5.00; high AOV \$80–\$300+ CAD/USD; complex Pleatco/Unicel/Filbur cross-reference matrices that strongly resist AI Overviews).
- **Option B — Robot Vacuum Accessories** (Score 3.99/5.00; Roborock, Roomba, Dreame, Eufy, Shark — rapid model proliferation, multi-item maintenance kits).
- **Option C — Refrigerator Water Filters** (Score 3.92/5.00; NSF/ANSI 42/53 certification comparison matrices and counterfeit-avoidance guides).

---

## Phase 4: Revenue Diversification & Defensible Moat (Months 12+)

Once organic traffic reaches `>= 25,000` monthly sessions:

1. **Authorized Live Pricing via Creators API / PA-API:** Display compliant, fresh price-per-filter and annual-operating-cost comparisons (only after hitting affiliate API eligibility thresholds).
2. **Email Replacement Reminders (Opt-In, Zero-Touch):** Simple single-click "Remind me in 6 or 12 months for my Winix 5500-2" automated via self-hosted n8n + low-cost transactional SMTP (Amazon SES / Brevo free tier) — creates recurring direct traffic insulated from Google algorithm shifts.
3. **Display Advertising (Display RPM Layer):** Only if traffic qualifies for clean, high-UX networks (e.g., Mediavine Journey / Raptive) without degrading Core Web Vitals or affiliate CTR.
4. **B2B Compatibility Widget / API Licensing:** License verified structured fitment tables or embeddable model-lookup widgets to regional HVAC/appliance e-commerce stores that lack clean fitment data.
