"""Automated test suite for FitLedger data normalization, ingestion, validation,
conflict handling, broken-link detection, affiliate URL generation, and export invariants.

NOTE: Synthetic test records created inside temporary directories are explicitly
labeled as SYNTHETIC_TEST_FIXTURE and are NEVER written to the production database.
"""

from __future__ import annotations

import json
import sqlite3
from datetime import date
from pathlib import Path

import pytest

from pipeline.affiliate import build_retailer_url, load_affiliate_config
from pipeline.export_site_data import export_catalog
from pipeline.ingest import DEFAULT_DB_PATH, ingest_manifest, init_db
from pipeline.normalize import (
    generate_format_variants,
    is_valid_model_number,
    normalize_manufacturer,
    normalize_model_number,
    normalize_part_number,
    slugify,
)
from pipeline.validate import run_quality_checks


def test_manufacturer_and_model_normalization() -> None:
    assert normalize_manufacturer("Honeywell Home") == "Honeywell"
    assert normalize_manufacturer("  vesync ") == "Levoit"
    assert normalize_manufacturer("Blue Air") == "Blueair"
    assert normalize_manufacturer("SharkNinja") == "Shark"

    assert normalize_model_number("HPA-300") == "HPA300"
    assert normalize_model_number("hpa 300") == "HPA300"
    assert normalize_model_number("Blue Pure 211+ Auto") == "BLUEPURE211PLUSAUTO"
    assert normalize_part_number("hrf-r1 ") == "HRFR1"
    assert slugify("Blue Pure 211+ Auto") == "blue-pure-211-plus-auto"

    variants = generate_format_variants("HPA300")
    assert "HPA-300" in variants
    assert "HPA 300" in variants


def test_invalid_model_validation() -> None:
    assert is_valid_model_number("HPA300")
    assert is_valid_model_number("5500-2")
    assert is_valid_model_number("Core Mini-P")
    assert not is_valid_model_number("")
    assert not is_valid_model_number("X")
    assert not is_valid_model_number("UNKNOWN")
    assert not is_valid_model_number("TBD")
    assert not is_valid_model_number("placeholder")
    assert not is_valid_model_number("???")


def test_affiliate_url_inactive_by_default_and_active_with_env(monkeypatch: pytest.MonkeyPatch) -> None:
    # Default: monetization inactive -> NO tracking tag appended
    monkeypatch.delenv("MONETIZATION_ACTIVE", raising=False)
    monkeypatch.delenv("AFFILIATE_AMAZON_CA_TAG", raising=False)
    res_inactive = build_retailer_url("amazon_ca", search_query="Winix 116130 filter")
    assert res_inactive["is_affiliate"] is False
    assert "tag=" not in res_inactive["url"]
    assert res_inactive["url"].startswith("https://www.amazon.ca/s?k=")
    assert "sponsored" not in res_inactive["rel"]

    # Active with approved tag -> tag appended + rel="sponsored ..."
    monkeypatch.setenv("MONETIZATION_ACTIVE", "true")
    monkeypatch.setenv("AFFILIATE_AMAZON_CA_TAG", "fitledger-test-20")
    cfg = load_affiliate_config()
    res_active = build_retailer_url("amazon_ca", search_query="Winix 116130 filter", config=cfg)
    assert res_active["is_affiliate"] is True
    assert "tag=fitledger-test-20" in res_active["url"]
    assert "sponsored" in res_active["rel"]

    # Active flag true, but blank tracking ID -> still safely non-affiliate!
    monkeypatch.delenv("AFFILIATE_AMAZON_US_TAG", raising=False)
    res_no_id = build_retailer_url("amazon_us", search_query="Winix 116130 filter", config=cfg)
    assert res_no_id["is_affiliate"] is False
    assert "tag=" not in res_no_id["url"]


def test_duplicate_conflict_unverified_and_invalid_handling(tmp_path: Path) -> None:
    """SYNTHETIC_TEST_FIXTURE: Validates duplicate detection, conflicts, invalid records,
    missing evidence rejection, and strict exclusion of unverified matches from public export."""
    db_path = tmp_path / "synthetic_test.db"
    conn = init_db(db_path)

    manifest_1 = tmp_path / "synthetic_base.json"
    manifest_1.write_text(
        json.dumps(
            {
                "categories": [
                    {"slug": "air-purifier-filters", "name": "Air Purifier Filters", "description": "Synthetic test category"}
                ],
                "manufacturers": [{"name": "SynthBrand"}],
                "equipment_models": [
                    {
                        "category": "air-purifier-filters",
                        "manufacturer": "SynthBrand",
                        "model_number": "SB-100",
                        "model_name": "SynthBrand SB-100 Test Purifier",
                        "source_url": "https://example.com/sb100",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE Manual",
                        "verification_date": "2026-11-28",
                    },
                    # Duplicate formatting variant in same manifest
                    {
                        "category": "air-purifier-filters",
                        "manufacturer": "SynthBrand",
                        "model_number": "SB100",
                        "model_name": "Duplicate SB100",
                        "source_url": "https://example.com/sb100",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE Manual",
                        "verification_date": "2026-11-28",
                    },
                    # Invalid placeholder model
                    {
                        "category": "air-purifier-filters",
                        "manufacturer": "SynthBrand",
                        "model_number": "TBD",
                        "model_name": "Bad Model",
                        "source_url": "https://example.com/bad",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE",
                        "verification_date": "2026-11-28",
                    },
                ],
                "replacement_products": [
                    {
                        "category": "air-purifier-filters",
                        "manufacturer": "SynthBrand",
                        "part_number": "SB-F1",
                        "product_name": "SynthBrand Verified Filter F1",
                        "dimensions_in": "10 x 10 x 2 in",
                        "source_url": "https://example.com/sbf1",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE Spec",
                        "verification_date": "2026-11-28",
                    },
                    {
                        "category": "air-purifier-filters",
                        "manufacturer": "SynthBrand",
                        "part_number": "SB-F2-UNVERIFIED",
                        "product_name": "SynthBrand Unverified Filter F2",
                        "source_url": "https://example.com/sbf2",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE Spec",
                        "verification_date": "2026-11-28",
                    },
                ],
                "compatibility_links": [
                    {
                        "equipment_manufacturer": "SynthBrand",
                        "equipment_model_number": "SB-100",
                        "part_manufacturer": "SynthBrand",
                        "part_number": "SB-F1",
                        "source_url": "https://example.com/sbf1",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE Manual",
                        "compatibility_evidence": "Confirmed in manual p.4",
                        "verification_date": "2026-11-28",
                        "confidence_status": "manufacturer_confirmed",
                    },
                    # Unverified match must be held (published=0) and sent to exception queue
                    {
                        "equipment_manufacturer": "SynthBrand",
                        "equipment_model_number": "SB-100",
                        "part_manufacturer": "SynthBrand",
                        "part_number": "SB-F2-UNVERIFIED",
                        "source_url": "https://example.com/sbf2",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE Forum",
                        "compatibility_evidence": "Unverified user guess",
                        "verification_date": "2026-11-28",
                        "confidence_status": "unverified_potential",
                    },
                ],
            }
        ),
        encoding="utf-8",
    )

    stats1 = ingest_manifest(conn, manifest_1)
    assert stats1["models_upserted"] == 1
    assert stats1["duplicates_detected"] == 1
    assert stats1["exceptions_created"] >= 3  # duplicate + invalid model + unverified match

    # Export and verify ONLY confirmed SB-F1 is exported, NEVER unverified SB-F2
    out_json = tmp_path / "catalog.json"
    exported = export_catalog(db_path=db_path, out_path=out_json)
    assert exported["stats"]["models"] == 1
    assert exported["stats"]["verified_compatibility_links"] == 1
    exported_part_nums = [p["part_number"] for p in exported["parts"]]
    assert "SB-F1" in exported_part_nums
    assert "SB-F2-UNVERIFIED" not in exported_part_nums

    # Now ingest a conflicting manifest (claims SB-F1 is NOT compatible + different dimensions)
    manifest_conflict = tmp_path / "synthetic_conflict.json"
    manifest_conflict.write_text(
        json.dumps(
            {
                "replacement_products": [
                    {
                        "category": "air-purifier-filters",
                        "manufacturer": "SynthBrand",
                        "part_number": "SB-F1",
                        "product_name": "SynthBrand Verified Filter F1",
                        "dimensions_in": "14 x 14 x 3 in",
                        "source_url": "https://example.com/sbf1-alt",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE Conflict",
                        "verification_date": "2026-11-28",
                    }
                ],
                "compatibility_links": [
                    {
                        "equipment_manufacturer": "SynthBrand",
                        "equipment_model_number": "SB-100",
                        "part_manufacturer": "SynthBrand",
                        "part_number": "SB-F1",
                        "relationship_type": "not_compatible",
                        "source_url": "https://example.com/sbf1-conflict",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE Conflict",
                        "compatibility_evidence": "Conflicting report says does not fit",
                        "verification_date": "2026-11-28",
                        "confidence_status": "manufacturer_confirmed",
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    stats2 = ingest_manifest(conn, manifest_conflict)
    assert stats2["conflicts_detected"] == 2  # dimension conflict + relationship conflict
    assert stats2["status"] == "partial"

    # Conflicting link must be auto-unpublished!
    exported_after = export_catalog(db_path=db_path, out_path=out_json)
    assert exported_after["stats"]["verified_compatibility_links"] == 0
    conn.close()


def test_ingestion_failure_and_broken_link_validation(tmp_path: Path) -> None:
    """SYNTHETIC_TEST_FIXTURE: Validates malformed JSON failure audit and broken-link queueing."""
    db_path = tmp_path / "fail_test.db"
    conn = init_db(db_path)

    bad_manifest = tmp_path / "malformed.json"
    bad_manifest.write_text("{not valid json", encoding="utf-8")
    res = ingest_manifest(conn, bad_manifest)
    assert res["status"] == "failed"
    assert res["error_message"] is not None

    ex = conn.execute("SELECT issue_type FROM exception_queue WHERE issue_type = 'ingestion_failure'").fetchone()
    assert ex is not None

    # Seed one valid record with an old verification date and simulate a broken link checker
    good_manifest = tmp_path / "stale_and_broken.json"
    good_manifest.write_text(
        json.dumps(
            {
                "categories": [{"slug": "air-purifier-filters", "name": "Air Purifier Filters", "description": "Test"}],
                "manufacturers": [{"name": "SynthBrand"}],
                "equipment_models": [
                    {
                        "category": "air-purifier-filters",
                        "manufacturer": "SynthBrand",
                        "model_number": "SB-900",
                        "model_name": "SynthBrand SB-900",
                        "source_url": "https://example.com/sb900",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE",
                        "verification_date": "2025-01-01",
                    }
                ],
                "replacement_products": [
                    {
                        "category": "air-purifier-filters",
                        "manufacturer": "SynthBrand",
                        "part_number": "SB-900-RF",
                        "product_name": "SynthBrand SB-900 Filter",
                        "source_url": "https://example.com/sb900rf",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE",
                        "verification_date": "2025-01-01",
                    }
                ],
                "compatibility_links": [
                    {
                        "equipment_manufacturer": "SynthBrand",
                        "equipment_model_number": "SB-900",
                        "part_manufacturer": "SynthBrand",
                        "part_number": "SB-900-RF",
                        "source_url": "https://example.com/sb900rf",
                        "source_document_ref": "SYNTHETIC_TEST_FIXTURE",
                        "compatibility_evidence": "Confirmed",
                        "verification_date": "2025-01-01",
                        "confidence_status": "manufacturer_confirmed",
                    }
                ],
            }
        ),
        encoding="utf-8",
    )
    ingest_manifest(conn, good_manifest)

    report = run_quality_checks(
        conn,
        stale_days=180,
        check_links=True,
        max_links_to_check=10,
        link_checker=lambda _url: {"status": "broken", "http_status": 404},
        today=date(2026, 11, 28),
    )
    assert report["counts"]["stale_records"] == 1
    assert report["counts"]["broken_retailer_links"] >= 1
    assert report["link_check_summary"]["broken"] >= 1
    conn.close()


def test_production_database_meets_launch_standards() -> None:
    """Verify the real launch SQLite database satisfies >=100 verified links and zero open exceptions."""
    assert DEFAULT_DB_PATH.exists(), "Production database data/fitledger.db must exist"
    conn = sqlite3.connect(str(DEFAULT_DB_PATH))
    conn.row_factory = sqlite3.Row
    verified_count = conn.execute(
        "SELECT COUNT(*) FROM compatibility_links WHERE published = 1 AND relationship_type = 'compatible'"
    ).fetchone()[0]
    models_count = conn.execute("SELECT COUNT(*) FROM equipment_models").fetchone()[0]
    unverified_pub = conn.execute(
        "SELECT COUNT(*) FROM compatibility_links WHERE published = 1 AND confidence_status NOT IN ('manufacturer_confirmed', 'documented_third_party')"
    ).fetchone()[0]
    open_ex = conn.execute("SELECT COUNT(*) FROM exception_queue WHERE status = 'open'").fetchone()[0]
    conn.close()

    assert models_count >= 50
    assert verified_count >= 100
    assert unverified_pub == 0
    assert open_ex == 0
