"""Deterministic, idempotent ingestion pipeline for FitLedger.

Responsibilities:
1. Initialize SQLite database from pipeline/schema.sql.
2. Ingest approved structured JSON manifests from data/sources/.
3. Normalize manufacturer names, model numbers, and part numbers.
4. Validate required provenance (source_url, source_document_ref, evidence).
5. Detect duplicates and conflicting specifications/compatibility claims.
6. Route invalid, unverified, or conflicting records to exception_queue instead
   of publishing them automatically.
7. Record every ingestion run in ingestion_runs for auditability.
"""

from __future__ import annotations

import argparse
import json
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

from pipeline.affiliate import build_retailer_url, load_affiliate_config
from pipeline.normalize import (
    generate_format_variants,
    is_valid_model_number,
    normalize_manufacturer,
    normalize_model_number,
    normalize_part_number,
    slugify,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
SCHEMA_PATH = ROOT_DIR / "pipeline" / "schema.sql"
DEFAULT_DB_PATH = ROOT_DIR / "data" / "fitledger.db"
SOURCES_DIR = ROOT_DIR / "data" / "sources"

VALID_CONFIDENCE = {
    "manufacturer_confirmed",
    "documented_third_party",
    "unverified_potential",
    "conflicting",
}
PUBLISHABLE_CONFIDENCE = {"manufacturer_confirmed", "documented_third_party"}


def is_valid_http_url(url: Optional[str]) -> bool:
    if not url or not isinstance(url, str):
        return False
    parsed = urlparse(url.strip())
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def init_db(db_path: Path = DEFAULT_DB_PATH) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    schema_sql = SCHEMA_PATH.read_text(encoding="utf-8")
    conn.executescript(schema_sql)
    return conn


def log_exception(
    conn: sqlite3.Connection,
    issue_type: str,
    entity_type: str,
    entity_ref: str,
    summary: str,
    severity: str = "medium",
    details: Optional[Dict[str, Any]] = None,
) -> int:
    # Avoid duplicating identical open exceptions
    existing = conn.execute(
        """
        SELECT id FROM exception_queue
        WHERE status = 'open' AND issue_type = ? AND entity_type = ? AND entity_ref = ?
        """,
        (issue_type, entity_type, entity_ref),
    ).fetchone()
    if existing:
        return int(existing["id"])
    cur = conn.execute(
        """
        INSERT INTO exception_queue (severity, issue_type, entity_type, entity_ref, summary, details_json)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (severity, issue_type, entity_type, entity_ref, summary, json.dumps(details or {}, sort_keys=True)),
    )
    return int(cur.lastrowid)


def upsert_category(conn: sqlite3.Connection, cat: Dict[str, Any]) -> int:
    slug = slugify(cat.get("slug") or cat["name"])
    conn.execute(
        """
        INSERT INTO categories (slug, name, description, safety_classification, active)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET
            name = excluded.name,
            description = excluded.description,
            safety_classification = excluded.safety_classification,
            active = excluded.active
        """,
        (
            slug,
            cat["name"].strip(),
            cat["description"].strip(),
            cat.get("safety_classification", "non_safety_critical"),
            1 if cat.get("active", True) else 0,
        ),
    )
    row = conn.execute("SELECT id FROM categories WHERE slug = ?", (slug,)).fetchone()
    return int(row["id"])


def upsert_manufacturer(conn: sqlite3.Connection, mfr: Dict[str, Any]) -> int:
    canonical_name = normalize_manufacturer(mfr["name"])
    norm = canonical_name.lower()
    slug = slugify(canonical_name)
    conn.execute(
        """
        INSERT INTO manufacturers (slug, name, normalized_name, website_url, support_url, country, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(normalized_name) DO UPDATE SET
            website_url = COALESCE(excluded.website_url, manufacturers.website_url),
            support_url = COALESCE(excluded.support_url, manufacturers.support_url),
            country = COALESCE(excluded.country, manufacturers.country),
            notes = COALESCE(excluded.notes, manufacturers.notes)
        """,
        (
            slug,
            canonical_name,
            norm,
            mfr.get("website_url"),
            mfr.get("support_url"),
            mfr.get("country"),
            mfr.get("notes"),
        ),
    )
    row = conn.execute("SELECT id FROM manufacturers WHERE normalized_name = ?", (norm,)).fetchone()
    return int(row["id"])


def ingest_manifest(
    conn: sqlite3.Connection,
    manifest_path: Path,
    affiliate_config: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Ingest a single structured JSON source manifest with full validation & auditing."""
    aff_cfg = affiliate_config if affiliate_config is not None else load_affiliate_config()
    cur = conn.execute(
        "INSERT INTO ingestion_runs (source_file, status) VALUES (?, 'running')",
        (str(manifest_path.name),),
    )
    run_id = int(cur.lastrowid)
    conn.commit()

    stats = {
        "run_id": run_id,
        "source_file": manifest_path.name,
        "status": "success",
        "models_upserted": 0,
        "parts_upserted": 0,
        "links_upserted": 0,
        "duplicates_detected": 0,
        "conflicts_detected": 0,
        "exceptions_created": 0,
        "error_message": None,
    }

    try:
        payload = json.loads(manifest_path.read_text(encoding="utf-8"))
        if not isinstance(payload, dict):
            raise ValueError("Manifest root must be a JSON object.")

        # 1. Categories
        category_ids: Dict[str, int] = {}
        for cat in payload.get("categories", []):
            cid = upsert_category(conn, cat)
            category_ids[slugify(cat.get("slug") or cat["name"])] = cid
        # Load existing categories too
        for row in conn.execute("SELECT id, slug FROM categories"):
            category_ids[row["slug"]] = int(row["id"])

        # 2. Manufacturers
        mfr_ids: Dict[str, int] = {}
        for mfr in payload.get("manufacturers", []):
            mid = upsert_manufacturer(conn, mfr)
            mfr_ids[normalize_manufacturer(mfr["name"]).lower()] = mid
        for row in conn.execute("SELECT id, normalized_name FROM manufacturers"):
            mfr_ids[row["normalized_name"]] = int(row["id"])

        # 3. Equipment Models
        seen_models_in_file = set()
        model_lookup: Dict[Tuple[str, str], int] = {}
        for row in conn.execute(
            """
            SELECT em.id, m.normalized_name, em.normalized_model
            FROM equipment_models em JOIN manufacturers m ON m.id = em.manufacturer_id
            """
        ):
            model_lookup[(row["normalized_name"], row["normalized_model"])] = int(row["id"])

        for m in payload.get("equipment_models", []):
            raw_model = m.get("model_number", "")
            raw_mfr = m.get("manufacturer", "")
            if not is_valid_model_number(raw_model):
                log_exception(
                    conn,
                    issue_type="invalid_model",
                    entity_type="equipment_model",
                    entity_ref=f"{raw_mfr}:{raw_model}",
                    summary=f"Rejected invalid equipment model number '{raw_model}' from {manifest_path.name}",
                    severity="high",
                    details={"record": m},
                )
                stats["exceptions_created"] += 1
                continue

            if not is_valid_http_url(m.get("source_url")) or not (m.get("source_document_ref") or "").strip():
                log_exception(
                    conn,
                    issue_type="missing_evidence",
                    entity_type="equipment_model",
                    entity_ref=f"{raw_mfr}:{raw_model}",
                    summary=f"Equipment model '{raw_mfr} {raw_model}' missing valid source_url or source_document_ref",
                    severity="high",
                    details={"record": m},
                )
                stats["exceptions_created"] += 1
                continue

            canonical_mfr = normalize_manufacturer(raw_mfr)
            mfr_key = canonical_mfr.lower()
            if mfr_key not in mfr_ids:
                mfr_ids[mfr_key] = upsert_manufacturer(conn, {"name": canonical_mfr})

            cat_slug = slugify(m["category"])
            if cat_slug not in category_ids:
                raise ValueError(f"Unknown category '{m['category']}' referenced by model {raw_model}")

            norm_model = normalize_model_number(raw_model)
            dedup_key = (mfr_key, norm_model)
            if dedup_key in seen_models_in_file:
                stats["duplicates_detected"] += 1
                log_exception(
                    conn,
                    issue_type="duplicate_candidate",
                    entity_type="equipment_model",
                    entity_ref=f"{canonical_mfr}:{norm_model}",
                    summary=f"Duplicate model '{canonical_mfr} {raw_model}' encountered within {manifest_path.name}",
                    severity="low",
                    details={"model_number": raw_model},
                )
                stats["exceptions_created"] += 1
                continue
            seen_models_in_file.add(dedup_key)

            model_slug = slugify(f"{canonical_mfr}-{raw_model}")
            conf = m.get("confidence_status", "manufacturer_confirmed")
            if conf not in VALID_CONFIDENCE:
                conf = "unverified_potential"

            conn.execute(
                """
                INSERT INTO equipment_models (
                    slug, category_id, manufacturer_id, brand_name, model_number,
                    normalized_model, model_name, series, status, specs_json,
                    fit_trap_warning, source_url, source_document_ref,
                    verification_date, confidence_status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(manufacturer_id, normalized_model) DO UPDATE SET
                    model_name = excluded.model_name,
                    series = excluded.series,
                    status = excluded.status,
                    specs_json = excluded.specs_json,
                    fit_trap_warning = excluded.fit_trap_warning,
                    source_url = excluded.source_url,
                    source_document_ref = excluded.source_document_ref,
                    verification_date = excluded.verification_date,
                    confidence_status = excluded.confidence_status,
                    updated_at = datetime('now')
                """,
                (
                    model_slug,
                    category_ids[cat_slug],
                    mfr_ids[mfr_key],
                    m.get("brand_name") or canonical_mfr,
                    raw_model.strip(),
                    norm_model,
                    m["model_name"].strip(),
                    m.get("series"),
                    m.get("status", "active"),
                    json.dumps(m.get("specs", {}), sort_keys=True),
                    m.get("fit_trap_warning"),
                    m["source_url"].strip(),
                    m["source_document_ref"].strip(),
                    m["verification_date"].strip(),
                    conf,
                ),
            )
            row = conn.execute(
                "SELECT id FROM equipment_models WHERE manufacturer_id = ? AND normalized_model = ?",
                (mfr_ids[mfr_key], norm_model),
            ).fetchone()
            model_id = int(row["id"])
            model_lookup[dedup_key] = model_id
            stats["models_upserted"] += 1

            # Register explicit + auto-generated formatting aliases
            aliases = list(m.get("aliases", []))
            for v in generate_format_variants(raw_model):
                aliases.append({"text": v, "type": "formatting_variant"})
            for a in aliases:
                alias_text = a["text"] if isinstance(a, dict) else str(a)
                alias_type = a.get("type", "formatting_variant") if isinstance(a, dict) else "formatting_variant"
                norm_alias = normalize_model_number(alias_text)
                if norm_alias:
                    conn.execute(
                        """
                        INSERT OR IGNORE INTO model_aliases
                            (equipment_model_id, alias_text, normalized_alias, alias_type)
                        VALUES (?, ?, ?, ?)
                        """,
                        (model_id, alias_text.strip(), norm_alias, alias_type),
                    )

        # 4. Replacement Products
        seen_parts_in_file = set()
        part_lookup: Dict[Tuple[str, str], int] = {}
        for row in conn.execute(
            """
            SELECT rp.id, m.normalized_name, rp.normalized_part_number
            FROM replacement_products rp JOIN manufacturers m ON m.id = rp.manufacturer_id
            """
        ):
            part_lookup[(row["normalized_name"], row["normalized_part_number"])] = int(row["id"])

        for p in payload.get("replacement_products", []):
            raw_part = p.get("part_number", "")
            raw_mfr = p.get("manufacturer", "")
            if not raw_part or not raw_part.strip() or not raw_mfr.strip():
                log_exception(
                    conn,
                    issue_type="invalid_model",
                    entity_type="replacement_product",
                    entity_ref=f"{raw_mfr}:{raw_part}",
                    summary=f"Invalid replacement product record missing manufacturer or part_number in {manifest_path.name}",
                    severity="high",
                    details={"record": p},
                )
                stats["exceptions_created"] += 1
                continue

            if not is_valid_http_url(p.get("source_url")) or not (p.get("source_document_ref") or "").strip():
                log_exception(
                    conn,
                    issue_type="missing_evidence",
                    entity_type="replacement_product",
                    entity_ref=f"{raw_mfr}:{raw_part}",
                    summary=f"Replacement product '{raw_mfr} {raw_part}' missing valid source_url or source_document_ref",
                    severity="high",
                    details={"record": p},
                )
                stats["exceptions_created"] += 1
                continue

            canonical_mfr = normalize_manufacturer(raw_mfr)
            mfr_key = canonical_mfr.lower()
            if mfr_key not in mfr_ids:
                mfr_ids[mfr_key] = upsert_manufacturer(conn, {"name": canonical_mfr})

            cat_slug = slugify(p["category"])
            norm_part = normalize_part_number(raw_part)
            dedup_key = (mfr_key, norm_part)
            if dedup_key in seen_parts_in_file:
                stats["duplicates_detected"] += 1
                log_exception(
                    conn,
                    issue_type="duplicate_candidate",
                    entity_type="replacement_product",
                    entity_ref=f"{canonical_mfr}:{norm_part}",
                    summary=f"Duplicate replacement part '{canonical_mfr} {raw_part}' in {manifest_path.name}",
                    severity="low",
                    details={"part_number": raw_part},
                )
                stats["exceptions_created"] += 1
                continue
            seen_parts_in_file.add(dedup_key)

            # Check for conflicting dimensions against existing record
            existing_part = conn.execute(
                """
                SELECT id, dimensions_in, pack_quantity
                FROM replacement_products
                WHERE manufacturer_id = ? AND normalized_part_number = ?
                """,
                (mfr_ids[mfr_key], norm_part),
            ).fetchone()
            incoming_dims = p.get("dimensions_in")
            if (
                existing_part
                and existing_part["dimensions_in"]
                and incoming_dims
                and existing_part["dimensions_in"].strip() != incoming_dims.strip()
            ):
                stats["conflicts_detected"] += 1
                log_exception(
                    conn,
                    issue_type="conflict",
                    entity_type="replacement_product",
                    entity_ref=f"{canonical_mfr}:{norm_part}",
                    summary=(
                        f"Conflicting dimensions for {canonical_mfr} {raw_part}: "
                        f"existing='{existing_part['dimensions_in']}' vs incoming='{incoming_dims}'"
                    ),
                    severity="high",
                    details={
                        "existing_dimensions": existing_part["dimensions_in"],
                        "incoming_dimensions": incoming_dims,
                        "source_file": manifest_path.name,
                    },
                )
                stats["exceptions_created"] += 1
                continue

            part_slug = slugify(f"{canonical_mfr}-{raw_part}")
            conf = p.get("confidence_status", "manufacturer_confirmed" if p.get("is_oem", True) else "documented_third_party")
            if conf not in VALID_CONFIDENCE:
                conf = "unverified_potential"

            conn.execute(
                """
                INSERT INTO replacement_products (
                    slug, category_id, manufacturer_id, brand_name, part_number,
                    normalized_part_number, product_name, part_type, is_oem,
                    oem_equivalent_part_number, pack_quantity, dimensions_in,
                    dimensions_mm, filtration_grade, carbon_media_type,
                    recommended_interval_months, specs_json, guidance_notes,
                    source_url, source_document_ref, verification_date, confidence_status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(manufacturer_id, normalized_part_number) DO UPDATE SET
                    product_name = excluded.product_name,
                    part_type = excluded.part_type,
                    is_oem = excluded.is_oem,
                    oem_equivalent_part_number = excluded.oem_equivalent_part_number,
                    pack_quantity = excluded.pack_quantity,
                    dimensions_in = COALESCE(excluded.dimensions_in, replacement_products.dimensions_in),
                    dimensions_mm = COALESCE(excluded.dimensions_mm, replacement_products.dimensions_mm),
                    filtration_grade = excluded.filtration_grade,
                    carbon_media_type = excluded.carbon_media_type,
                    recommended_interval_months = excluded.recommended_interval_months,
                    specs_json = excluded.specs_json,
                    guidance_notes = excluded.guidance_notes,
                    source_url = excluded.source_url,
                    source_document_ref = excluded.source_document_ref,
                    verification_date = excluded.verification_date,
                    confidence_status = excluded.confidence_status,
                    updated_at = datetime('now')
                """,
                (
                    part_slug,
                    category_ids[cat_slug],
                    mfr_ids[mfr_key],
                    p.get("brand_name") or canonical_mfr,
                    raw_part.strip(),
                    norm_part,
                    p["product_name"].strip(),
                    p.get("part_type", "hepa_combo"),
                    1 if p.get("is_oem", True) else 0,
                    p.get("oem_equivalent_part_number"),
                    int(p.get("pack_quantity", 1)),
                    p.get("dimensions_in"),
                    p.get("dimensions_mm"),
                    p.get("filtration_grade"),
                    p.get("carbon_media_type"),
                    p.get("recommended_interval_months"),
                    json.dumps(p.get("specs", {}), sort_keys=True),
                    p.get("guidance_notes"),
                    p["source_url"].strip(),
                    p["source_document_ref"].strip(),
                    p["verification_date"].strip(),
                    conf,
                ),
            )
            row = conn.execute(
                "SELECT id FROM replacement_products WHERE manufacturer_id = ? AND normalized_part_number = ?",
                (mfr_ids[mfr_key], norm_part),
            ).fetchone()
            part_id = int(row["id"])
            part_lookup[dedup_key] = part_id
            stats["parts_upserted"] += 1

            # Upsert retailer links (CA + US)
            retailer_entries = p.get("retailer_links") or []
            if not retailer_entries:
                # Generate clean default CA & US search links from verified part number
                default_query = f"{canonical_mfr} {raw_part} replacement filter"
                retailer_entries = [
                    {"program_key": "amazon_ca", "search_query": default_query},
                    {"program_key": "amazon_us", "search_query": default_query},
                    {"program_key": "homedepot_ca", "search_query": f"{canonical_mfr} {raw_part}"},
                    {"program_key": "sylvane_us", "search_query": f"{canonical_mfr} {raw_part}"},
                ]
            for rl in retailer_entries:
                prog_key = rl["program_key"]
                built = build_retailer_url(
                    program_key=prog_key,
                    destination_url=rl.get("destination_url"),
                    search_query=rl.get("search_query"),
                    config=aff_cfg,
                )
                conn.execute(
                    """
                    INSERT INTO retailer_links (
                        replacement_product_id, program_key, region, destination_url,
                        search_query, is_direct_product_url
                    ) VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT(replacement_product_id, program_key) DO UPDATE SET
                        destination_url = excluded.destination_url,
                        search_query = excluded.search_query,
                        is_direct_product_url = excluded.is_direct_product_url
                    """,
                    (
                        part_id,
                        prog_key,
                        built["region"],
                        rl.get("destination_url") or built["url"],
                        rl.get("search_query"),
                        1 if rl.get("destination_url") else 0,
                    ),
                )

        # 5. Compatibility Links (many-to-many with strict evidence enforcement)
        seen_links_in_file = set()
        for link in payload.get("compatibility_links", []):
            em_mfr = normalize_manufacturer(link["equipment_manufacturer"]).lower()
            em_norm = normalize_model_number(link["equipment_model_number"])
            rp_mfr = normalize_manufacturer(link["part_manufacturer"]).lower()
            rp_norm = normalize_part_number(link["part_number"])
            ref_str = f"{em_mfr}:{em_norm}<->{rp_mfr}:{rp_norm}"

            if (em_mfr, em_norm) not in model_lookup or (rp_mfr, rp_norm) not in part_lookup:
                log_exception(
                    conn,
                    issue_type="invalid_model",
                    entity_type="compatibility_link",
                    entity_ref=ref_str,
                    summary=f"Compatibility link references missing model or part: {ref_str}",
                    severity="high",
                    details={"link": link},
                )
                stats["exceptions_created"] += 1
                continue

            model_id = model_lookup[(em_mfr, em_norm)]
            part_id = part_lookup[(rp_mfr, rp_norm)]

            if (model_id, part_id) in seen_links_in_file:
                stats["duplicates_detected"] += 1
                continue
            seen_links_in_file.add((model_id, part_id))

            evidence = (link.get("compatibility_evidence") or "").strip()
            src_url = (link.get("source_url") or "").strip()
            src_ref = (link.get("source_document_ref") or "").strip()
            conf = link.get("confidence_status", "unverified_potential")
            rel_type = link.get("relationship_type", "compatible")

            # Strict evidence gate: NEVER publish without evidence + valid URL + publishable confidence
            if not evidence or not is_valid_http_url(src_url) or not src_ref:
                log_exception(
                    conn,
                    issue_type="missing_evidence",
                    entity_type="compatibility_link",
                    entity_ref=ref_str,
                    summary=f"Blocked compatibility link {ref_str}: missing evidence, source_url, or source_document_ref",
                    severity="high",
                    details={"link": link},
                )
                stats["exceptions_created"] += 1
                continue

            if conf not in VALID_CONFIDENCE:
                conf = "unverified_potential"

            # Check for conflict against existing relationship in DB (e.g., compatible vs not_compatible)
            existing_link = conn.execute(
                """
                SELECT id, relationship_type, quantity_required_per_unit, confidence_status, source_url
                FROM compatibility_links
                WHERE equipment_model_id = ? AND replacement_product_id = ?
                """,
                (model_id, part_id),
            ).fetchone()

            if existing_link and existing_link["relationship_type"] != rel_type:
                stats["conflicts_detected"] += 1
                conn.execute(
                    """
                    UPDATE compatibility_links
                    SET confidence_status = 'conflicting', published = 0, updated_at = datetime('now')
                    WHERE id = ?
                    """,
                    (existing_link["id"],),
                )
                log_exception(
                    conn,
                    issue_type="conflict",
                    entity_type="compatibility_link",
                    entity_ref=ref_str,
                    summary=(
                        f"Conflicting compatibility claim for {ref_str}: "
                        f"existing='{existing_link['relationship_type']}' vs incoming='{rel_type}'"
                    ),
                    severity="critical",
                    details={
                        "existing": dict(existing_link),
                        "incoming": link,
                    },
                )
                stats["exceptions_created"] += 1
                continue

            should_publish = 1 if conf in PUBLISHABLE_CONFIDENCE else 0
            if not should_publish:
                issue_t = "conflict" if conf == "conflicting" else "unverified_match"
                log_exception(
                    conn,
                    issue_type=issue_t,
                    entity_type="compatibility_link",
                    entity_ref=ref_str,
                    summary=f"Compatibility link {ref_str} held in review queue (status={conf})",
                    severity="medium",
                    details={"link": link},
                )
                stats["exceptions_created"] += 1

            conn.execute(
                """
                INSERT INTO compatibility_links (
                    equipment_model_id, replacement_product_id, relationship_type,
                    quantity_required_per_unit, compatibility_role,
                    compatibility_restrictions, source_url, source_document_ref,
                    compatibility_evidence, verification_date, confidence_status, published
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(equipment_model_id, replacement_product_id) DO UPDATE SET
                    relationship_type = excluded.relationship_type,
                    quantity_required_per_unit = excluded.quantity_required_per_unit,
                    compatibility_role = excluded.compatibility_role,
                    compatibility_restrictions = excluded.compatibility_restrictions,
                    source_url = excluded.source_url,
                    source_document_ref = excluded.source_document_ref,
                    compatibility_evidence = excluded.compatibility_evidence,
                    verification_date = excluded.verification_date,
                    confidence_status = excluded.confidence_status,
                    published = excluded.published,
                    updated_at = datetime('now')
                """,
                (
                    model_id,
                    part_id,
                    rel_type,
                    int(link.get("quantity_required_per_unit", 1)),
                    link.get("compatibility_role", "primary"),
                    link.get("compatibility_restrictions"),
                    src_url,
                    src_ref,
                    evidence,
                    link["verification_date"].strip(),
                    conf,
                    should_publish,
                ),
            )
            stats["links_upserted"] += 1

        if stats["exceptions_created"] > 0 and stats["conflicts_detected"] > 0:
            stats["status"] = "partial"

        conn.execute(
            """
            UPDATE ingestion_runs
            SET run_finished_at = datetime('now'),
                status = ?,
                models_upserted = ?,
                parts_upserted = ?,
                links_upserted = ?,
                duplicates_detected = ?,
                conflicts_detected = ?,
                exceptions_created = ?
            WHERE id = ?
            """,
            (
                stats["status"],
                stats["models_upserted"],
                stats["parts_upserted"],
                stats["links_upserted"],
                stats["duplicates_detected"],
                stats["conflicts_detected"],
                stats["exceptions_created"],
                run_id,
            ),
        )
        conn.commit()
    except Exception as exc:
        stats["status"] = "failed"
        stats["error_message"] = str(exc)
        conn.execute(
            """
            UPDATE ingestion_runs
            SET run_finished_at = datetime('now'), status = 'failed', error_message = ?
            WHERE id = ?
            """,
            (str(exc), run_id),
        )
        log_exception(
            conn,
            issue_type="ingestion_failure",
            entity_type="manifest",
            entity_ref=manifest_path.name,
            summary=f"Failed to ingest {manifest_path.name}: {exc}",
            severity="critical",
            details={"error": str(exc)},
        )
        conn.commit()
    return stats


def ingest_all_sources(
    db_path: Path = DEFAULT_DB_PATH,
    sources_dir: Path = SOURCES_DIR,
) -> List[Dict[str, Any]]:
    conn = init_db(db_path)
    results: List[Dict[str, Any]] = []
    # Deterministic order: OEM manifests before aftermarket manifests
    manifest_files = sorted(
        sources_dir.glob("*.json"),
        key=lambda p: (0 if "oem" in p.name else 1, p.name),
    )
    for mf in manifest_files:
        results.append(ingest_manifest(conn, mf))
    conn.close()
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest approved FitLedger source manifests into SQLite.")
    parser.add_argument("--db", type=Path, default=DEFAULT_DB_PATH, help="Path to SQLite database.")
    parser.add_argument("--sources", type=Path, default=SOURCES_DIR, help="Directory of JSON source manifests.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Delete and recreate the SQLite database before ingesting (destructive to clicks/reports).",
    )
    args = parser.parse_args()
    if args.reset and args.db.exists():
        args.db.unlink()
    results = ingest_all_sources(db_path=args.db, sources_dir=args.sources)
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
