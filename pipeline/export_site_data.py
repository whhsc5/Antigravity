"""Export ONLY verified, published compatibility data from SQLite for Astro static site generation.

Crucial invariant:
- Unverified potential matches and conflicting records are NEVER exported as confirmed
  recommendations to the public site.
- Affiliate links are resolved through pipeline/affiliate.py so tracking IDs remain
  centralized and monetization remains clearly marked inactive until approved credentials exist.
"""

from __future__ import annotations

import argparse
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

from pipeline.affiliate import build_retailer_url, is_monetization_active, load_affiliate_config
from pipeline.ingest import DEFAULT_DB_PATH, ROOT_DIR

DEFAULT_WEB_DATA_PATH = ROOT_DIR / "web" / "src" / "data" / "catalog.json"


def export_catalog(
    db_path: Path = DEFAULT_DB_PATH,
    out_path: Path = DEFAULT_WEB_DATA_PATH,
) -> Dict[str, Any]:
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    aff_cfg = load_affiliate_config()
    monetization_on = is_monetization_active(aff_cfg)

    categories = [
        dict(r)
        for r in conn.execute(
            """
            SELECT id, slug, name, description, safety_classification
            FROM categories WHERE active = 1 ORDER BY id ASC
            """
        )
    ]

    manufacturers = [
        dict(r)
        for r in conn.execute(
            """
            SELECT m.id, m.slug, m.name, m.website_url, m.support_url, m.country, m.notes,
                   COUNT(DISTINCT em.id) AS model_count,
                   COUNT(DISTINCT rp.id) AS part_count
            FROM manufacturers m
            LEFT JOIN equipment_models em ON em.manufacturer_id = m.id
            LEFT JOIN replacement_products rp ON rp.manufacturer_id = m.id
            GROUP BY m.id
            HAVING model_count > 0 OR part_count > 0
            ORDER BY model_count DESC, m.name ASC
            """
        )
    ]

    # Models with at least 1 published compatible link
    model_rows = conn.execute(
        """
        SELECT em.*, c.slug AS category_slug, c.name AS category_name,
               m.slug AS manufacturer_slug, m.name AS manufacturer_name
        FROM equipment_models em
        JOIN categories c ON c.id = em.category_id
        JOIN manufacturers m ON m.id = em.manufacturer_id
        WHERE em.confidence_status IN ('manufacturer_confirmed', 'documented_third_party')
        ORDER BY m.name ASC, em.model_number ASC
        """
    ).fetchall()

    aliases_by_model: Dict[int, List[Dict[str, str]]] = {}
    for a in conn.execute("SELECT equipment_model_id, alias_text, normalized_alias, alias_type FROM model_aliases"):
        aliases_by_model.setdefault(int(a["equipment_model_id"]), []).append(
            {
                "text": a["alias_text"],
                "normalized": a["normalized_alias"],
                "type": a["alias_type"],
            }
        )

    part_rows = conn.execute(
        """
        SELECT rp.*, c.slug AS category_slug, c.name AS category_name,
               m.slug AS manufacturer_slug, m.name AS manufacturer_name
        FROM replacement_products rp
        JOIN categories c ON c.id = rp.category_id
        JOIN manufacturers m ON m.id = rp.manufacturer_id
        WHERE rp.confidence_status IN ('manufacturer_confirmed', 'documented_third_party')
        ORDER BY rp.is_oem DESC, m.name ASC, rp.part_number ASC
        """
    ).fetchall()

    retailers_by_part: Dict[int, List[Dict[str, Any]]] = {}
    for rl in conn.execute(
        """
        SELECT replacement_product_id, program_key, region, destination_url, search_query,
               is_direct_product_url, link_status
        FROM retailer_links
        WHERE link_status != 'broken'
        ORDER BY CASE region WHEN 'CA' THEN 1 WHEN 'US' THEN 2 ELSE 3 END, id ASC
        """
    ):
        built = build_retailer_url(
            program_key=rl["program_key"],
            destination_url=rl["destination_url"] if rl["is_direct_product_url"] else None,
            search_query=rl["search_query"],
            config=aff_cfg,
        )
        retailers_by_part.setdefault(int(rl["replacement_product_id"]), []).append(built)

    # STRICT FILTER: published = 1 AND publishable confidence status
    compat_rows = conn.execute(
        """
        SELECT cl.*,
               em.slug AS model_slug,
               rp.slug AS part_slug
        FROM compatibility_links cl
        JOIN equipment_models em ON em.id = cl.equipment_model_id
        JOIN replacement_products rp ON rp.id = cl.replacement_product_id
        WHERE cl.published = 1
          AND cl.confidence_status IN ('manufacturer_confirmed', 'documented_third_party')
        ORDER BY
            CASE cl.relationship_type WHEN 'compatible' THEN 1 ELSE 2 END,
            rp.is_oem DESC,
            CASE cl.compatibility_role
                WHEN 'primary' THEN 1
                WHEN 'pre_filter' THEN 2
                WHEN 'specialty_upgrade' THEN 3
                WHEN 'alternative_aftermarket' THEN 4
                ELSE 5
            END,
            cl.id ASC
        """
    ).fetchall()

    compat_by_model: Dict[str, List[Dict[str, Any]]] = {}
    incompat_by_model: Dict[str, List[Dict[str, Any]]] = {}
    models_by_part: Dict[str, List[Dict[str, Any]]] = {}

    for c in compat_rows:
        entry = {
            "model_slug": c["model_slug"],
            "part_slug": c["part_slug"],
            "relationship_type": c["relationship_type"],
            "quantity_required_per_unit": int(c["quantity_required_per_unit"]),
            "compatibility_role": c["compatibility_role"],
            "compatibility_restrictions": c["compatibility_restrictions"],
            "source_url": c["source_url"],
            "source_document_ref": c["source_document_ref"],
            "compatibility_evidence": c["compatibility_evidence"],
            "verification_date": c["verification_date"],
            "confidence_status": c["confidence_status"],
        }
        if c["relationship_type"] == "compatible":
            compat_by_model.setdefault(c["model_slug"], []).append(entry)
            models_by_part.setdefault(c["part_slug"], []).append(entry)
        else:
            incompat_by_model.setdefault(c["model_slug"], []).append(entry)

    models_out: List[Dict[str, Any]] = []
    for m in model_rows:
        mslug = m["slug"]
        compatible_links = compat_by_model.get(mslug, [])
        # SEO Quality Gate: only index equipment models with >= 1 verified compatible product
        if not compatible_links:
            continue
        models_out.append(
            {
                "slug": mslug,
                "category_slug": m["category_slug"],
                "category_name": m["category_name"],
                "manufacturer_slug": m["manufacturer_slug"],
                "manufacturer_name": m["manufacturer_name"],
                "brand_name": m["brand_name"],
                "model_number": m["model_number"],
                "normalized_model": m["normalized_model"],
                "model_name": m["model_name"],
                "series": m["series"],
                "status": m["status"],
                "specs": json.loads(m["specs_json"] or "{}"),
                "fit_trap_warning": m["fit_trap_warning"],
                "aliases": aliases_by_model.get(int(m["id"]), []),
                "source_url": m["source_url"],
                "source_document_ref": m["source_document_ref"],
                "verification_date": m["verification_date"],
                "confidence_status": m["confidence_status"],
                "compatible_links": compatible_links,
                "incompatible_warnings": incompat_by_model.get(mslug, []),
            }
        )

    parts_out: List[Dict[str, Any]] = []
    for p in part_rows:
        pslug = p["slug"]
        linked_models = models_by_part.get(pslug, [])
        if not linked_models:
            continue
        parts_out.append(
            {
                "slug": pslug,
                "category_slug": p["category_slug"],
                "category_name": p["category_name"],
                "manufacturer_slug": p["manufacturer_slug"],
                "manufacturer_name": p["manufacturer_name"],
                "brand_name": p["brand_name"],
                "part_number": p["part_number"],
                "normalized_part_number": p["normalized_part_number"],
                "product_name": p["product_name"],
                "part_type": p["part_type"],
                "is_oem": bool(p["is_oem"]),
                "oem_equivalent_part_number": p["oem_equivalent_part_number"],
                "pack_quantity": int(p["pack_quantity"]),
                "dimensions_in": p["dimensions_in"],
                "dimensions_mm": p["dimensions_mm"],
                "filtration_grade": p["filtration_grade"],
                "carbon_media_type": p["carbon_media_type"],
                "recommended_interval_months": p["recommended_interval_months"],
                "specs": json.loads(p["specs_json"] or "{}"),
                "guidance_notes": p["guidance_notes"],
                "source_url": p["source_url"],
                "source_document_ref": p["source_document_ref"],
                "verification_date": p["verification_date"],
                "confidence_status": p["confidence_status"],
                "retailer_links": retailers_by_part.get(int(p["id"]), []),
                "compatible_models": linked_models,
            }
        )

    # Comparison pages: generated ONLY for equipment models with >= 2 verified compatible parts
    comparisons_out: List[Dict[str, Any]] = []
    for m in models_out:
        if len(m["compatible_links"]) >= 2:
            comparisons_out.append(
                {
                    "slug": m["slug"],
                    "title": f"{m['brand_name']} {m['model_number']} Compatible Filters Comparison (OEM vs. Alternatives)",
                    "model_slug": m["slug"],
                    "brand_name": m["brand_name"],
                    "model_number": m["model_number"],
                    "model_name": m["model_name"],
                    "part_count": len(m["compatible_links"]),
                    "has_third_party": any(
                        lk["confidence_status"] == "documented_third_party" for lk in m["compatible_links"]
                    ),
                }
            )

    catalog = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "brand_name": "FitLedger",
        "working_name": "FindMyPart",
        "monetization": {
            "active": monetization_on,
            "default_region": aff_cfg.get("default_region", "CA"),
            "disclosure_text": aff_cfg["active_disclosure_text"] if monetization_on else aff_cfg["disclosure_text"],
            "programs": {
                k: {
                    "retailer_name": v["retailer_name"],
                    "region": v["region"],
                    "network": v["network"],
                    "status": "active" if (monetization_on and v.get("env_var")) else "inactive",
                }
                for k, v in aff_cfg.get("programs", {}).items()
            },
        },
        "stats": {
            "categories": len(categories),
            "manufacturers": len([m for m in manufacturers if m["model_count"] > 0]),
            "models": len(models_out),
            "parts": len(parts_out),
            "verified_compatibility_links": sum(len(m["compatible_links"]) for m in models_out),
            "verified_incompatibility_warnings": sum(len(m["incompatible_warnings"]) for m in models_out),
            "comparison_pages": len(comparisons_out),
        },
        "categories": categories,
        "manufacturers": [m for m in manufacturers if m["model_count"] > 0],
        "models": models_out,
        "parts": parts_out,
        "comparisons": comparisons_out,
    }

    conn.close()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    return catalog


def main() -> None:
    parser = argparse.ArgumentParser(description="Export verified FitLedger SQLite data to Astro JSON.")
    parser.add_argument("--db", type=Path, default=DEFAULT_DB_PATH)
    parser.add_argument("--out", type=Path, default=DEFAULT_WEB_DATA_PATH)
    args = parser.parse_args()
    cat = export_catalog(db_path=args.db, out_path=args.out)
    print(json.dumps(cat["stats"], indent=2))


if __name__ == "__main__":
    main()
