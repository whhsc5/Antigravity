-- FitLedger (FindMyPart) Core Relational Schema (SQLite)
-- Designed to scale cleanly across multiple household equipment categories
-- with strict provenance, many-to-many compatibility, conflict detection,
-- exception queuing, affiliate management, and privacy-safe click telemetry.

PRAGMA foreign_keys = ON;

-- 1. Equipment Categories (extensible without schema changes)
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    safety_classification TEXT NOT NULL DEFAULT 'non_safety_critical',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Manufacturers / Brands
CREATE TABLE IF NOT EXISTS manufacturers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    normalized_name TEXT NOT NULL UNIQUE,
    website_url TEXT,
    support_url TEXT,
    country TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. Equipment Models (canonical appliances)
CREATE TABLE IF NOT EXISTS equipment_models (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    manufacturer_id INTEGER NOT NULL REFERENCES manufacturers(id),
    brand_name TEXT NOT NULL,
    model_number TEXT NOT NULL,
    normalized_model TEXT NOT NULL,
    model_name TEXT NOT NULL,
    series TEXT,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'discontinued', 'legacy')),
    specs_json TEXT NOT NULL DEFAULT '{}',
    fit_trap_warning TEXT,
    source_url TEXT NOT NULL,
    source_document_ref TEXT NOT NULL,
    verification_date TEXT NOT NULL,
    confidence_status TEXT NOT NULL DEFAULT 'manufacturer_confirmed'
        CHECK (confidence_status IN (
            'manufacturer_confirmed',
            'documented_third_party',
            'unverified_potential',
            'conflicting'
        )),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(manufacturer_id, normalized_model)
);

-- 4. Alternative Model Number Formatting & Retail Aliases (e.g. HPA-300, HPA300, C535 Costco #1051641)
CREATE TABLE IF NOT EXISTS model_aliases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    equipment_model_id INTEGER NOT NULL REFERENCES equipment_models(id) ON DELETE CASCADE,
    alias_text TEXT NOT NULL,
    normalized_alias TEXT NOT NULL,
    alias_type TEXT NOT NULL DEFAULT 'formatting_variant'
        CHECK (alias_type IN ('formatting_variant', 'retail_sku', 'regional_variant', 'common_typo')),
    UNIQUE(equipment_model_id, normalized_alias)
);

-- 5. Replacement Products / Consumables (OEM & Third-Party)
CREATE TABLE IF NOT EXISTS replacement_products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    manufacturer_id INTEGER NOT NULL REFERENCES manufacturers(id),
    brand_name TEXT NOT NULL,
    part_number TEXT NOT NULL,
    normalized_part_number TEXT NOT NULL,
    product_name TEXT NOT NULL,
    part_type TEXT NOT NULL, -- e.g. 'hepa_combo', 'hepa_filter', 'carbon_prefilter', 'carbon_filter'
    is_oem INTEGER NOT NULL DEFAULT 1 CHECK (is_oem IN (0, 1)),
    oem_equivalent_part_number TEXT, -- original OEM part number this replaces (if 3rd-party or pack variant)
    pack_quantity INTEGER NOT NULL DEFAULT 1,
    dimensions_in TEXT,
    dimensions_mm TEXT,
    filtration_grade TEXT,
    carbon_media_type TEXT,
    recommended_interval_months TEXT,
    specs_json TEXT NOT NULL DEFAULT '{}',
    guidance_notes TEXT,
    source_url TEXT NOT NULL,
    source_document_ref TEXT NOT NULL,
    verification_date TEXT NOT NULL,
    confidence_status TEXT NOT NULL DEFAULT 'manufacturer_confirmed'
        CHECK (confidence_status IN (
            'manufacturer_confirmed',
            'documented_third_party',
            'unverified_potential',
            'conflicting'
        )),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(manufacturer_id, normalized_part_number)
);

-- 6. Many-to-Many Compatibility Relationships (with strict evidence & status)
CREATE TABLE IF NOT EXISTS compatibility_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    equipment_model_id INTEGER NOT NULL REFERENCES equipment_models(id) ON DELETE CASCADE,
    replacement_product_id INTEGER NOT NULL REFERENCES replacement_products(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL DEFAULT 'compatible'
        CHECK (relationship_type IN ('compatible', 'not_compatible')),
    quantity_required_per_unit INTEGER NOT NULL DEFAULT 1,
    compatibility_role TEXT NOT NULL DEFAULT 'primary'
        CHECK (compatibility_role IN ('primary', 'pre_filter', 'specialty_upgrade', 'alternative_aftermarket', 'incompatible_trap')),
    compatibility_restrictions TEXT,
    source_url TEXT NOT NULL,
    source_document_ref TEXT NOT NULL,
    compatibility_evidence TEXT NOT NULL,
    verification_date TEXT NOT NULL,
    confidence_status TEXT NOT NULL
        CHECK (confidence_status IN (
            'manufacturer_confirmed',
            'documented_third_party',
            'unverified_potential',
            'conflicting'
        )),
    published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(equipment_model_id, replacement_product_id)
);

-- 7. Retailer Links per Replacement Product (CA + US)
CREATE TABLE IF NOT EXISTS retailer_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    replacement_product_id INTEGER NOT NULL REFERENCES replacement_products(id) ON DELETE CASCADE,
    program_key TEXT NOT NULL, -- matches config/affiliates.json keys (amazon_ca, amazon_us, sylvane_us, etc.)
    region TEXT NOT NULL CHECK (region IN ('CA', 'US', 'GLOBAL')),
    destination_url TEXT NOT NULL,
    search_query TEXT,
    is_direct_product_url INTEGER NOT NULL DEFAULT 0,
    link_status TEXT NOT NULL DEFAULT 'unchecked'
        CHECK (link_status IN ('unchecked', 'ok', 'broken', 'redirected', 'rate_limited')),
    last_checked_at TEXT,
    last_http_status INTEGER,
    UNIQUE(replacement_product_id, program_key)
);

-- 8. Data Pipeline Ingestion Audit Log
CREATE TABLE IF NOT EXISTS ingestion_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_started_at TEXT NOT NULL DEFAULT (datetime('now')),
    run_finished_at TEXT,
    source_file TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('running', 'success', 'partial', 'failed')),
    models_upserted INTEGER NOT NULL DEFAULT 0,
    parts_upserted INTEGER NOT NULL DEFAULT 0,
    links_upserted INTEGER NOT NULL DEFAULT 0,
    duplicates_detected INTEGER NOT NULL DEFAULT 0,
    conflicts_detected INTEGER NOT NULL DEFAULT 0,
    exceptions_created INTEGER NOT NULL DEFAULT 0,
    error_message TEXT
);

-- 9. Exception Queue (human review ONLY for uncertain/conflicting/broken items)
CREATE TABLE IF NOT EXISTS exception_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    resolved_at TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'approved', 'rejected', 'resolved')),
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    issue_type TEXT NOT NULL
        CHECK (issue_type IN (
            'conflict',
            'unverified_match',
            'missing_evidence',
            'invalid_model',
            'duplicate_candidate',
            'broken_source_link',
            'broken_retailer_link',
            'stale_record',
            'ingestion_failure',
            'user_report'
        )),
    entity_type TEXT NOT NULL,
    entity_ref TEXT NOT NULL,
    summary TEXT NOT NULL,
    details_json TEXT NOT NULL DEFAULT '{}',
    resolution_notes TEXT
);

-- 10. User-Submitted Broken-Link & Incorrect-Compatibility Reports
CREATE TABLE IF NOT EXISTS issue_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    report_type TEXT NOT NULL CHECK (report_type IN ('broken_link', 'incorrect_compatibility', 'missing_model', 'other')),
    page_path TEXT NOT NULL,
    model_slug TEXT,
    part_slug TEXT,
    details TEXT NOT NULL,
    source_evidence_url TEXT,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'triaged', 'resolved', 'dismissed'))
);

-- 11. Privacy-Safe Anonymous Outbound Click Events (NO IP, NO cookies, NO PII)
CREATE TABLE IF NOT EXISTS click_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    clicked_at TEXT NOT NULL DEFAULT (datetime('now')),
    page_path TEXT NOT NULL,
    part_slug TEXT NOT NULL,
    program_key TEXT NOT NULL,
    region TEXT NOT NULL,
    monetization_active INTEGER NOT NULL DEFAULT 0
);

-- Indexes for fast search & dashboard queries
CREATE INDEX IF NOT EXISTS idx_models_norm ON equipment_models(normalized_model);
CREATE INDEX IF NOT EXISTS idx_models_cat ON equipment_models(category_id);
CREATE INDEX IF NOT EXISTS idx_aliases_norm ON model_aliases(normalized_alias);
CREATE INDEX IF NOT EXISTS idx_parts_norm ON replacement_products(normalized_part_number);
CREATE INDEX IF NOT EXISTS idx_compat_model ON compatibility_links(equipment_model_id);
CREATE INDEX IF NOT EXISTS idx_compat_part ON compatibility_links(replacement_product_id);
CREATE INDEX IF NOT EXISTS idx_compat_pub ON compatibility_links(published, confidence_status);
CREATE INDEX IF NOT EXISTS idx_exceptions_status ON exception_queue(status, severity);
CREATE INDEX IF NOT EXISTS idx_clicks_time ON click_events(clicked_at);
