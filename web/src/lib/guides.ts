export interface GuideArticle {
  slug: string;
  title: string;
  description: string;
  updatedDate: string;
  categorySlug: string;
  keyTakeaways: string[];
  sections: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
  relatedModelSlugs: string[];
}

export const GUIDES: GuideArticle[] = [
  {
    slug: 'blueair-blue-pure-generation-trap',
    title: 'Blueair Blue Pure 211+, 211+ Auto & 211i Max: Avoiding Generation Fit Traps',
    description:
      'Why Blueair Blue Pure filters rarely interchange across Original, Auto, and i Max generations—and how to verify whether your unit needs F2MAX, F3MAX, F4MAX, or legacy cartridges.',
    updatedDate: '2026-11-28',
    categorySlug: 'air-purifier-filters',
    keyTakeaways: [
      'Blue Pure 211+ (square foldable), Blue Pure 211+ Auto (cylindrical), and Blue Pure 211i Max (F2MAX) use three physically incompatible filters.',
      'Legacy Blue Pure 411, 411+, and 411 Auto share one filter, while newer 411i Max and 411a Max require F4MAX.',
      'Always read the exact model label inside the filter housing before ordering—not just the series number printed on the front.',
    ],
    sections: [
      {
        heading: 'Why Blueair Shoppers Buy the Wrong Filter',
        paragraphs: [
          'Blueair reused the 211, 311, and 411 numeric labels across three distinct hardware generations. On marketplaces like Amazon and Walmart, third-party listings frequently stuff multiple generation names into a single title, causing buyers to order a filter that either leaves an air-bypass gap or cannot physically close the housing.',
        ],
      },
      {
        heading: 'Verified 211 Series Compatibility Breakdown',
        paragraphs: [
          'Confirm which generation sits on your floor by checking both the chassis shape and the exact suffix on the rating sticker:',
        ],
        bullets: [
          'Blue Pure 211+ (Original): Square chassis with a foldable pleated Particle + Carbon filter. Does NOT accept cylindrical 211+ Auto or F2MAX cartridges.',
          'Blue Pure 211+ Auto: Cylindrical chassis with auto-mode sensor. Requires the dedicated 211+ Auto filter only.',
          'Blue Pure 211i Max (Model 110039): Newer smart generation using genuine part F2MAX exclusively.',
        ],
      },
      {
        heading: 'Verified 411 & 311 Series Breakdown',
        paragraphs: [
          'In the compact 411 family, legacy Blue Pure 411, 411+, and 411 Auto share the legacy 411 Particle + Carbon cartridge. The redesigned Blue Pure 411i Max and 411a Max switch to genuine filter F4MAX. In the mid-size 311 family, Blue Pure 311i Max requires F3MAX (distinct from 311 Auto and 311i+ Max).',
        ],
      },
    ],
    relatedModelSlugs: [
      'blueair-blue-pure-211-plus',
      'blueair-blue-pure-211-plus-auto',
      'blueair-blue-pure-211i-max',
      'blueair-blue-pure-311i-max',
      'blueair-blue-pure-411',
      'blueair-blue-pure-411i-max',
    ],
  },
  {
    slug: 'winix-filter-a-vs-h-vs-s',
    title: 'Winix Filter A vs. Filter H vs. Filter S: Complete Model & Costco Cross-Reference',
    description:
      'Verified cross-reference explaining why Winix 5500 takes Filter A (115115) while Winix 5500-2 requires Filter H (116130), plus Costco Canada C535, C909, and C545 mappings.',
    updatedDate: '2026-11-28',
    categorySlug: 'air-purifier-filters',
    keyTakeaways: [
      'Winix 5500-2 and AM80 require Filter H (116130) with a washable pelletized AOC carbon grid—NOT Filter A (115115).',
      'Costco Canada Winix C535 (#1051641) and C909 (#1630963) both take standard Filter A (115115), identical to retail 5300-2 and 6300-2.',
      'Winix C545 is a smaller chassis taking Filter S (1712-0096-00); newer 5510/5520 units switch to Filter Q (1712-0123-00).',
    ],
    sections: [
      {
        heading: 'The Winix 5500 vs. 5500-2 Fit Trap',
        paragraphs: [
          'The single most common Winix filter mistake occurs between the discontinued first-generation Winix 5500 and the widely sold Winix 5500-2. The 5500-2 uses a slightly thinner True HEPA frame to make room inside the housing for its rigid honeycomb AOC (Advanced Odor Control) activated carbon pellet tray. Installing the thicker Filter A (115115) inside a 5500-2 prevents proper sealing alongside the AOC tray.',
        ],
      },
      {
        heading: 'Costco Canada Edition Cross-Reference',
        paragraphs: [
          'Canadian homeowners often buy Winix purifiers at Costco under exclusive model labels. Verified Costco Canada compatibility:',
        ],
        bullets: [
          'Winix C535 (Costco #1051641) -> Filter A (115115): 1 True HEPA + 4 disposable carbon sheets.',
          'Winix C909 (Costco ITM #1630963) -> Filter A (115115).',
          'Winix C545 -> Filter S (1712-0096-00): compact frame, NOT interchangeable with Filter A.',
        ],
      },
      {
        heading: 'Replacement Cadence Reminder',
        paragraphs: [
          'Across Winix Filter A and Filter S models, vacuum the permanent outer mesh pre-filter every 14 days, swap the disposable carbon sheet every 3 months (4 sheets per year), and replace the True HEPA cartridge every 12 months. On Filter H (5500-2), rinse and fully dry the washable AOC carbon tray every 3 months and replace both HEPA and AOC every 12 months.',
        ],
      },
    ],
    relatedModelSlugs: [
      'winix-5500-2',
      'winix-5300-2',
      'winix-c535',
      'winix-c909',
      'winix-c545',
      'winix-5510',
    ],
  },
  {
    slug: 'honeywell-filter-r-pack-and-slot-guide',
    title: 'Honeywell Filter R (HRF-R1, HRF-R2, HRF-R3) & Pre-Filter A Slot Count Guide',
    description:
      'Stop over-buying or under-buying Honeywell Filter R cartridges: exact slot counts for HPA090, HPA100, HPA200, HPA300, HPA3100-3300, and HPA5100-5300.',
    updatedDate: '2026-11-28',
    categorySlug: 'air-purifier-filters',
    keyTakeaways: [
      'HRF-R1, HRF-R2, and HRF-R3 contain the exact same True HEPA Filter R (6.5 x 1.6 x 10.2 in)—the trailing digit is strictly box pack quantity (1, 2, or 3).',
      'HPA090, HPA100, HPA3100, and HPA5100 use 1 Filter R; HPA200, HPA250, HPA3200, and HPA5200 use 2; HPA300, HPA3300, HPA5300, and HPA8350 require 3 simultaneously.',
      'Pre-Filter A must be replaced every 3 months—choose pre-cut HRF-A100/A200/A300 4-packs to avoid measuring and cutting universal roll HRF-AP1.',
    ],
    sections: [
      {
        heading: 'Understanding Pack Codes vs. Machine Slots',
        paragraphs: [
          'Many Honeywell owners assume HRF-R1 fits HPA100, HRF-R2 fits HPA200, and HRF-R3 fits HPA300 as three differently sized cartridges. In fact, Honeywell standardized a single 6.5 x 1.6 x 10.2 inch Filter R cartridge across its entire HPA090–HPA8350 console lineup and simply installs 1, 2, or 3 identical filters side-by-side inside progressively larger consoles.',
        ],
      },
      {
        heading: 'Why Skipping Pre-Filter A Shortens HEPA Life',
        paragraphs: [
          'Honeywell Filter R has no built-in carbon stage. The black Filter A carbon pre-filter traps pet hair, lint, and household odors before air reaches the pleated HEPA media. Replacing Pre-Filter A every 3 months preserves airflow and allows your Filter R HEPA cartridges to reach their full 12-month manufacturer rating.',
        ],
      },
    ],
    relatedModelSlugs: [
      'honeywell-hpa100',
      'honeywell-hpa200',
      'honeywell-hpa300',
      'honeywell-hpa5100',
      'honeywell-hpa5200',
      'honeywell-hpa5300',
    ],
  },
  {
    slug: 'oem-vs-third-party-air-purifier-filters',
    title: 'OEM vs. Third-Party Air Purifier Filters: What Actually Differs',
    description:
      'An objective, evidence-first breakdown of genuine OEM vs. documented aftermarket HEPA and carbon replacement filters: gasket seal, carbon pellets vs. fleece, and warranty rules.',
    updatedDate: '2026-11-28',
    categorySlug: 'air-purifier-filters',
    keyTakeaways: [
      'In the US (Magnuson-Moss Warranty Act) and Canada, using a compatible third-party filter does not automatically void your purifier warranty unless the filter directly causes damage.',
      'The biggest real-world difference between OEM and low-cost aftermarket filters is usually carbon media weight (pelletized honeycomb vs. thin carbon-dusted fleece) and perimeter gasket seal.',
      'FitLedger clearly labels every record as Manufacturer-Confirmed (OEM) or Documented Third-Party so you can weigh cost against filtration specs.',
    ],
    sections: [
      {
        heading: '1. Perimeter Fit & Air Bypass',
        paragraphs: [
          'Even H13 HEPA media fails to clean room air if a poorly sized frame lets unfiltered air bypass around the edges. Always compare exact published dimensions (inches or millimeters) and inspect foam gaskets when evaluating third-party cartridges.',
        ],
      },
      {
        heading: '2. Carbon Pellets vs. Carbon-Coated Sheets',
        paragraphs: [
          'For wildfire smoke, cooking odors, or VOCs, activated carbon mass matters dramatically. Models like the Winix 5500-2, Coway AP-1512HHS, and Levoit Core 300 Smoke Remover rely on dense granular/pelletized carbon. Some ultra-cheap aftermarket kits silently downgrade pellet beds to thin carbon-impregnated fiber sheets—check our side-by-side comparison tables for carbon media type before buying.',
        ],
      },
      {
        heading: '3. When Genuine OEM Is Worth Paying Extra For',
        paragraphs: [
          'Stick with genuine OEM cartridges when you need verified sealed-system performance (e.g., Dyson 360 Combi 965432-01), specialty wildfire smoke/VOC formulations (Levoit Core 300-RF-SR), or washable honeycomb AOC carbon grids (Winix 116130). Reputable documented third-party replacements (such as Filterbuy Cut Carbon pre-filters or Filters Fast / Nispira cartridges) are most compelling on routine pre-filters and multi-unit households.',
        ],
      },
    ],
    relatedModelSlugs: [
      'levoit-core-300',
      'coway-ap-1512hh',
      'honeywell-hpa300',
      'dyson-tp04',
      'blueair-blue-pure-211i-max',
    ],
  },
];

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
