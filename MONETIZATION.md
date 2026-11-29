# Monetization & Affiliate Program Strategy (Canada + US)

**Owner Base:** Canada  
**Current Monetization State:** **INACTIVE** (`MONETIZATION_ACTIVE=false` in `.env` and `config/affiliates.json`). No fake tracking IDs exist anywhere in the codebase. All outbound retailer links currently resolve to legitimate non-affiliate retailer URLs with an explicit notice that monetization is inactive.

---

## 1. Verified Affiliate Programs for a Canadian Website Owner

Every program below was researched in November 2026. Exact terms, category exclusions, and approval criteria must be re-confirmed when the founder formally submits applications.

| Program / Retailer | Region | Network | Verified Commission Structure | Attribution Window | Payout / Eligibility Notes | Product Data / API Rules |
| :--- | :---: | :--- | :--- | :---: | :--- | :--- |
| **Amazon Associates Canada (`amazon.ca`)** | CA | Direct | **6.00%** Home, Home Improvement, Patio/Lawn & Garden; **5.00%** Major Appliances; **4.00%** Kitchen & Dining; **3.00%** Health & Household *(verified on `associates.amazon.ca`)* | 24 hours (90 days if added to cart) | Canadian residents eligible. Must make **3 qualifying sales within 180 days** for full review/approval. Direct deposit minimum **$10 CAD** (cheque $100 CAD), paid ~60 days after month-end. | **Strict:** Cannot display static/scraped Amazon prices or reviews without Amazon PA-API 5.0 (which requires active approved account + qualifying sales). Do NOT hardcode Amazon prices. |
| **Amazon Associates US (`amazon.com`)** | US | Direct | **3.00%** Home, Home Improvement, Tools, Lawn & Garden; **4.50%** Kitchen *(verified on `affiliate-program.amazon.com`)* | 24 hours (90 days if added to cart) | Canadians can apply via US Associates + OneLink geo-linking (W-8BEN tax form required). Same 3-sale/180-day review rule. Note: 2026 saw onsite/tier tightening—do not rely on Amazon US alone. | Same strict PA-API rules; must include required Amazon Associate disclosure verbatim once approved. |
| **Levoit Official Affiliate Program** | US / Global | Direct / FlexOffers | Advertised **up to 10%** per qualifying sale (`levoit.com/pages/affiliates`) | Verify upon approval (typically 30 days) | High-value partner because Levoit is the #1 North American budget/mid-range air purifier brand (`Core 300`, `Vital 200S`, etc.). | Verify Canadian shipping eligibility vs. US-only storefront before routing CA traffic here. |
| **Sylvane** | US | CJ Affiliate | Commission + bonus incentives via CJ Affiliate (`sylvane.com/pages/affiliate-program`); FlexOffers sub-network lists 1.6% baseline | **30 days** (cross-device tracking) | Free to join CJ Affiliate as a Canadian publisher (W-8BEN). Daily product catalog feed of 3,500+ indoor air quality SKUs (Coway, Blueair, Honeywell, Winix, AprilAire, Santa Fe). | Official CJ product feed permitted for approved publishers. US-focused shipping (contiguous US). |
| **The Home Depot Canada** | CA | Impact / FlexOffers | **1.6%** standard reported (select categories higher) | 1–3 days | Strong brand trust among Canadian homeowners for Honeywell, Levoit, Dyson, and future furnace humidifier pads. Requires live content site for approval. | Use official Impact deep links / feed only; no price scraping. |
| **The Home Depot US** | US | Impact | 1%–8% by category | 1 day | Open to Canadian publishers targeting US traffic via Impact. | Same Impact feed rules. |
| **RONA Canada** | CA | FlexOffers | **2.0%** per qualifying order | 1 day | Canadian home improvement alternative; useful for Honeywell/furnace pads expansion. | FlexOffers network terms apply. |
| **FiltersFast** | US | Awin / Sovrn | Specialty filter retailer (exact tier disclosed inside Awin merchant profile #73760) | ~30 days (verify in Awin) | Stocks OEM + private-label replacements across air purifiers, humidifiers, refrigerators, and pools. | Official Awin data feed available upon approval. |
| **Filterbuy Partner Program** | US | Impact / Direct | **$30 flat commission** per new residential customer (`filterbuy.com/partner`) | Verify in Impact | Especially lucrative when expanding into HVAC furnace filters + Honeywell/Winix pre-filters. | Must follow Filterbuy brand-bidding & trademark rules. |
| **DiscountFilters.com** | US | Rakuten / FlexOffers | **5.0%** baseline commission (reported via FMTC/Rakuten) | Verify upon approval | Strong for air purifier & refrigerator filter expansion. | Standard Rakuten/FlexOffers feed rules. |
| **Blueair / Coway / Dyson** | US / CA / UK | Awin / Impact / Direct | Blueair UK lists 3% (30-day cookie, **excludes standalone accessories** unless bought with machine on UK terms—verify US/CA terms carefully!); Dyson reported ~1.6%–2% | 25–30 days | **Critical Compliance Warning:** Some OEM programs exclude replacement filters/accessories or pay 0% on accessories unless bundled with a machine. Always verify accessory commissionability before prioritizing a direct OEM link. | Strict brand-bidding prohibitions on PPC. |

### Key Program Constraints Built Into Our Architecture

1. **No Hardcoded Retailer Prices:** Because Amazon Associates strictly prohibits displaying manually scraped or stale prices outside PA-API, FitLedger **does not display live retailer prices** until authorized API feeds (PA-API / CJ / Impact) are connected. Instead, we show **verified technical specs, pack counts, filter counts required per unit, and verified replacement intervals**, with a clear "Check Current Price" CTA button.
2. **Geographic Routing (CA vs. US):** A persistent, cookie-free region selector in the header (defaulting to **Canada (`CA`)** with one-click switch to **United States (`US`)**) automatically prioritizes regional retailers (`Amazon.ca`, `Home Depot Canada`, `RONA` for CA; `Amazon.com`, `Sylvane`, `Home Depot US`, `Levoit`, `FiltersFast` for US).
3. **Centralized Tracking Config:** All affiliate IDs live strictly in environment variables (`.env`) referenced by `config/affiliates.json` and `pipeline/affiliate.py` / `web/src/lib/affiliate.ts`. Activating monetization requires editing **only `.env`** and running a static rebuild—zero page edits needed.

---

## 2. Centralized Affiliate Activation Workflow (When Ready)

1. Deploy FitLedger publicly with verified content and begin indexing in Google Search Console & Bing Webmaster Tools.
2. Apply to **Amazon Associates Canada**, **Amazon Associates US**, **CJ Affiliate (Sylvane)**, **Impact (Home Depot CA/US, Filterbuy)**, and **Levoit Affiliate Program** using the live site URL.
3. Add approved tracking IDs to `.env` on the server (never commit `.env` to Git) and set `MONETIZATION_ACTIVE=true`.
4. Run `python3 pipeline/export_site_data.py && cd web && npm run build`.
5. All outbound links across every model, part, and comparison page automatically switch to tagged affiliate URLs with `rel="sponsored nofollow noopener noreferrer"` and update the site-wide affiliate disclosure banner.

---

## 3. Compliance & Disclosures (Canada + US)

- **Canada (Competition Act / Ad Standards Influencer & Affiliate Guidelines):** Material connections must be disclosed clearly, prominently, and in plain language *before* a user clicks an affiliate link—not buried solely in a footer.
- **United States (FTC Endorsement Guides 16 CFR Part 255):** Clear, conspicuous disclosure on every page containing affiliate links plus a dedicated `/affiliate-disclosure/` page.
- **Amazon Associates Operating Agreement:** Once active, display the exact required statement: *"As an Amazon Associate I earn from qualifying purchases."*
- **Privacy-Safe Click Tracking:** Outbound retailer clicks can optionally beacon anonymous counts (`part_slug`, `retailer_key`, `region`, `page_path`) to our self-hosted admin API **without storing IP addresses, personal identifiers, or third-party tracking cookies**.

---

## 4. Secondary & Future Revenue Streams (Post-Traction)

Do **not** build subscription billing or ad-network clutter at launch. Layer these sequentially as traffic validates demand:

1. **Phase 2 (5,000+ monthly visits): Direct Specialty Filter Partnerships** — Negotiate higher CPA/revenue-share tiers with Canadian filter retailers (e.g., PureFilters.ca, FurnaceFilters.ca, Canadian HVAC supply houses) where we can demonstrate high-intent Canadian traffic.
2. **Phase 3 (25,000+ monthly visits): Transparent Sponsored Retailer Placements** — Allow authorized Canadian/US filter retailers to sponsor a clearly badged *"Sponsored Authorized Stockist"* slot while keeping verification status strictly editorial.
3. **Phase 4 (50,000+ monthly sessions): Privacy-Respecting Display Advertising** — Place non-intrusive display units on long-form guides (never cluttering model lookup tables) via Mediavine/Raptive/AdSense.
4. **Phase 5 (500+ verified equipment models across 3+ categories): Compatibility Data Licensing & Read-Only API** — License normalized compatibility tables or an embeddable "Verify Your Filter Fit" widget to regional e-commerce stores and HVAC contractors.
