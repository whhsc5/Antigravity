"""Deterministic, verified-only compatibility query engine for AI agents, MCP, and APIs.

Reads strictly from the exported verified catalog (`web/src/data/catalog.json`), which is
already filtered by `pipeline/export_site_data.py` to exclude all unverified, draft, or
conflicting records. Never guesses or infers compatibility.
"""

from __future__ import annotations

import json
import os
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from pipeline.normalize import normalize_model_number, normalize_part_number

ROOT_DIR = Path(__file__).resolve().parent.parent
DEFAULT_CATALOG_PATH = ROOT_DIR / "web" / "src" / "data" / "catalog.json"


def _site_base_url() -> str:
    return os.environ.get("SITE_BASE_URL", "https://fitledger.example").rstrip("/")


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i] + [0] * len(b)
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr[j] = min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
        prev = curr
    return prev[-1]


def _compact(text: str) -> str:
    return re.sub(r"[^A-Z0-9]+", "", (text or "").upper())


def _sort_retailer_links(links: List[Dict[str, Any]], region: str = "CA") -> List[Dict[str, Any]]:
    pref = (region or "CA").upper()
    if pref not in ("CA", "US"):
        pref = "CA"
    return sorted(
        links,
        key=lambda rl: (0 if rl.get("region") == pref else 1, rl.get("retailer_name", "")),
    )


@lru_cache(maxsize=4)
def load_verified_catalog(catalog_path: str = str(DEFAULT_CATALOG_PATH)) -> Dict[str, Any]:
    path = Path(catalog_path)
    if not path.exists():
        raise FileNotFoundError(
            f"Verified catalog not found at {path}. Run `PYTHONPATH=. python3 pipeline/export_site_data.py` first."
        )
    return json.loads(path.read_text(encoding="utf-8"))


class AgentQueryEngine:
    """Verified, zero-hallucination query engine designed for AI shopping & support agents."""

    def __init__(self, catalog_path: Path = DEFAULT_CATALOG_PATH) -> None:
        self.catalog = load_verified_catalog(str(catalog_path))
        self.models_by_slug: Dict[str, Dict[str, Any]] = {
            m["slug"]: m for m in self.catalog.get("models", [])
        }
        self.parts_by_slug: Dict[str, Dict[str, Any]] = {
            p["slug"]: p for p in self.catalog.get("parts", [])
        }

    def _score_model(self, query: str, model: Dict[str, Any]) -> Tuple[int, str]:
        q_raw = (query or "").strip()
        if not q_raw:
            return (0, "")
        q_norm = normalize_model_number(q_raw)
        q_comp = _compact(q_raw)
        q_low = q_raw.lower()

        brand_model_comp = _compact(f"{model['brand_name']} {model['model_number']}")
        model_comp = _compact(model["model_number"])
        model_norm = model.get("normalized_model") or normalize_model_number(model["model_number"])
        aliases_norm = [_compact(a.get("normalized") or a.get("text", "")) for a in model.get("aliases", [])]

        # Exact normalized model or Costco/retailer SKU alias match
        if q_comp == model_comp or q_norm == model_norm or q_comp == brand_model_comp:
            return (1000, "exact_model_match")
        if q_comp in aliases_norm or q_norm in aliases_norm:
            return (980, "exact_alias_or_sku_match")

        # Slug match
        if q_low == model["slug"]:
            return (960, "exact_slug_match")

        # Substring matches on model number, brand+model, aliases, or model name
        if q_comp and (model_comp.startswith(q_comp) or brand_model_comp.startswith(q_comp)):
            return (850 - abs(len(model_comp) - len(q_comp)), "prefix_match")
        if any(a.startswith(q_comp) for a in aliases_norm if a):
            return (830, "alias_prefix_match")
        if q_comp and (q_comp in brand_model_comp or model_comp in q_comp):
            return (780 - abs(len(brand_model_comp) - len(q_comp)), "substring_match")

        # Token & typo-tolerant fuzzy matching (e.g., "leviot cor 300", "winx 5500-2")
        q_tokens = [t for t in re.split(r"[^a-z0-9]+", q_low) if t]
        target_tokens = [
            t
            for t in re.split(
                r"[^a-z0-9]+",
                f"{model['brand_name']} {model['model_number']} {model['model_name']} {' '.join(a.get('text', '') for a in model.get('aliases', []))}".lower(),
            )
            if t
        ]
        if q_tokens and target_tokens:
            matched_tokens = 0
            total_dist = 0
            for qt in q_tokens:
                best = min(_levenshtein(qt, tt) for tt in target_tokens)
                max_allowed = 0 if len(qt) <= 2 else (1 if len(qt) <= 4 else 2)
                if best <= max_allowed:
                    matched_tokens += 1
                    total_dist += best
            if matched_tokens == len(q_tokens):
                return (700 - total_dist * 35, "fuzzy_token_match")
            if matched_tokens >= max(1, len(q_tokens) - 1) and len(q_tokens) >= 2:
                return (520 - total_dist * 30, "partial_fuzzy_match")

        # Whole-string edit distance against compact model / brand+model
        if len(q_comp) >= 4:
            dist = min(_levenshtein(q_comp, model_comp), _levenshtein(q_comp, brand_model_comp))
            if dist <= 2:
                return (620 - dist * 50, "fuzzy_model_match")

        return (0, "")

    def _score_part(self, query: str, part: Dict[str, Any]) -> Tuple[int, str]:
        q_raw = (query or "").strip()
        if not q_raw:
            return (0, "")
        q_norm = normalize_part_number(q_raw)
        q_comp = _compact(q_raw)
        q_low = q_raw.lower()

        p_comp = _compact(part["part_number"])
        p_norm = part.get("normalized_part_number") or normalize_part_number(part["part_number"])
        brand_part_comp = _compact(f"{part['brand_name']} {part['part_number']}")
        oem_equiv_comp = _compact(part.get("oem_equivalent_part_number") or "")

        if q_comp == p_comp or q_norm == p_norm or q_comp == brand_part_comp:
            return (1000, "exact_part_match")
        if q_low == part["slug"]:
            return (960, "exact_slug_match")
        if oem_equiv_comp and q_comp == oem_equiv_comp:
            return (820, "oem_equivalent_match")
        if q_comp and (q_comp in p_comp or p_comp in q_comp or q_comp in _compact(part["product_name"])):
            return (740, "substring_part_match")
        if len(q_comp) >= 4:
            dist = min(_levenshtein(q_comp, p_comp), _levenshtein(q_comp, brand_part_comp))
            if dist <= 2:
                return (620 - dist * 50, "fuzzy_part_match")
        return (0, "")

    def _format_model_response(
        self,
        model: Dict[str, Any],
        region: str,
        match_type: str,
        match_score: int,
    ) -> Dict[str, Any]:
        base = _site_base_url()
        compatible_parts: List[Dict[str, Any]] = []
        for link in model.get("compatible_links", []):
            part = self.parts_by_slug.get(link["part_slug"])
            if not part:
                continue
            compatible_parts.append(
                {
                    "part_slug": part["slug"],
                    "brand_name": part["brand_name"],
                    "part_number": part["part_number"],
                    "product_name": part["product_name"],
                    "is_oem": part["is_oem"],
                    "oem_equivalent_part_number": part.get("oem_equivalent_part_number"),
                    "confidence_status": link["confidence_status"],
                    "compatibility_role": link["compatibility_role"],
                    "quantity_required_per_unit": link["quantity_required_per_unit"],
                    "pack_quantity": part["pack_quantity"],
                    "filtration_grade": part.get("filtration_grade"),
                    "carbon_media_type": part.get("carbon_media_type"),
                    "dimensions_in": part.get("dimensions_in"),
                    "dimensions_mm": part.get("dimensions_mm"),
                    "recommended_interval_months": part.get("recommended_interval_months"),
                    "compatibility_restrictions": link.get("compatibility_restrictions"),
                    "compatibility_evidence": link["compatibility_evidence"],
                    "source_url": link["source_url"],
                    "source_document_ref": link["source_document_ref"],
                    "verification_date": link["verification_date"],
                    "part_page_url": f"{base}/parts/{part['slug']}/",
                    "part_json_url": f"{base}/api/v1/parts/{part['slug']}.json",
                    "purchase_links": _sort_retailer_links(part.get("retailer_links", []), region),
                }
            )

        incompatible_warnings: List[Dict[str, Any]] = []
        for warn in model.get("incompatible_warnings", []):
            part = self.parts_by_slug.get(warn["part_slug"])
            incompatible_warnings.append(
                {
                    "part_slug": warn["part_slug"],
                    "part_number": part["part_number"] if part else warn["part_slug"],
                    "product_name": part["product_name"] if part else warn["part_slug"],
                    "reason": warn.get("compatibility_restrictions") or warn["compatibility_evidence"],
                    "source_url": warn["source_url"],
                    "source_document_ref": warn["source_document_ref"],
                    "verification_date": warn["verification_date"],
                }
            )

        return {
            "found": True,
            "match_type": match_type,
            "match_score": match_score,
            "preferred_region": region.upper() if region.upper() in ("CA", "US") else "CA",
            "monetization_active": self.catalog["monetization"]["active"],
            "monetization_disclosure": self.catalog["monetization"]["disclosure_text"],
            "model": {
                "slug": model["slug"],
                "brand_name": model["brand_name"],
                "model_number": model["model_number"],
                "normalized_model": model["normalized_model"],
                "model_name": model["model_name"],
                "category": model["category_name"],
                "series": model.get("series"),
                "status": model["status"],
                "specs": model.get("specs", {}),
                "aliases": [a["text"] for a in model.get("aliases", [])],
                "fit_trap_warning": model.get("fit_trap_warning"),
                "verification_date": model["verification_date"],
                "source_url": model["source_url"],
                "source_document_ref": model["source_document_ref"],
                "canonical_url": f"{base}/models/{model['slug']}/",
                "comparison_url": f"{base}/compare/{model['slug']}/" if len(compatible_parts) >= 2 else None,
                "json_url": f"{base}/api/v1/models/{model['slug']}.json",
            },
            "compatible_parts": compatible_parts,
            "verified_incompatible_parts": incompatible_warnings,
            "agent_guidance": (
                "Present fit_trap_warning and quantity_required_per_unit prominently to the user. "
                "Distinguish manufacturer_confirmed OEM parts from documented_third_party equivalents. "
                "Never recommend parts listed under verified_incompatible_parts."
            ),
        }

    def lookup_equipment_model(
        self,
        query: str,
        region: str = "CA",
        limit: int = 3,
    ) -> Dict[str, Any]:
        scored: List[Tuple[int, str, Dict[str, Any]]] = []
        for model in self.catalog.get("models", []):
            score, mtype = self._score_model(query, model)
            if score > 0:
                scored.append((score, mtype, model))
        scored.sort(key=lambda item: (-item[0], item[2]["brand_name"], item[2]["model_number"]))

        if not scored:
            return {
                "found": False,
                "query": query,
                "message": (
                    "No verified equipment model matched this query in FitLedger's catalog. "
                    "Do NOT guess or infer filter compatibility."
                ),
                "supported_brands": [m["name"] for m in self.catalog.get("manufacturers", [])],
                "catalog_url": f"{_site_base_url()}/api/v1/models.json",
            }

        top_score, top_type, top_model = scored[0]
        result = self._format_model_response(top_model, region, top_type, top_score)
        result["query"] = query
        if len(scored) > 1:
            result["other_close_matches"] = [
                {
                    "slug": m["slug"],
                    "brand_name": m["brand_name"],
                    "model_number": m["model_number"],
                    "model_name": m["model_name"],
                    "match_type": mt,
                    "match_score": sc,
                    "json_url": f"{_site_base_url()}/api/v1/models/{m['slug']}.json",
                }
                for sc, mt, m in scored[1 : max(1, limit)]
            ]
        return result

    def verify_filter_compatibility(
        self,
        model_query: str,
        part_query: str,
    ) -> Dict[str, Any]:
        """Strict compatibility verification between a specific equipment model and replacement part."""
        model_res = self.lookup_equipment_model(model_query, region="CA", limit=1)
        if not model_res.get("found"):
            return {
                "verdict": "UNVERIFIED_DO_NOT_RECOMMEND",
                "compatible": None,
                "reason": f"Equipment model '{model_query}' is not in FitLedger's verified database.",
                "model_query": model_query,
                "part_query": part_query,
            }

        model = self.models_by_slug[model_res["model"]["slug"]]

        # Find best matching part in catalog
        scored_parts: List[Tuple[int, str, Dict[str, Any]]] = []
        for part in self.catalog.get("parts", []):
            sc, pt = self._score_part(part_query, part)
            if sc > 0:
                scored_parts.append((sc, pt, part))
        scored_parts.sort(key=lambda item: (-item[0], item[2]["part_number"]))

        if not scored_parts:
            return {
                "verdict": "UNVERIFIED_DO_NOT_RECOMMEND",
                "compatible": None,
                "reason": (
                    f"Replacement part '{part_query}' is not in FitLedger's verified database. "
                    f"Verified compatible parts for {model['brand_name']} {model['model_number']} are listed below."
                ),
                "model": f"{model['brand_name']} {model['model_number']}",
                "fit_trap_warning": model.get("fit_trap_warning"),
                "verified_compatible_part_numbers": [
                    self.parts_by_slug[l["part_slug"]]["part_number"]
                    for l in model.get("compatible_links", [])
                    if l["part_slug"] in self.parts_by_slug
                ],
            }

        matched_part = scored_parts[0][2]

        # 1. Check explicit negative fit-trap warnings first
        for warn in model.get("incompatible_warnings", []):
            if warn["part_slug"] == matched_part["slug"]:
                return {
                    "verdict": "VERIFIED_INCOMPATIBLE_FIT_TRAP",
                    "compatible": False,
                    "model": f"{model['brand_name']} {model['model_number']}",
                    "part": f"{matched_part['brand_name']} {matched_part['part_number']}",
                    "reason": warn.get("compatibility_restrictions") or warn["compatibility_evidence"],
                    "fit_trap_warning": model.get("fit_trap_warning"),
                    "source_url": warn["source_url"],
                    "source_document_ref": warn["source_document_ref"],
                    "verification_date": warn["verification_date"],
                    "recommended_verified_parts": [
                        {
                            "part_number": self.parts_by_slug[l["part_slug"]]["part_number"],
                            "product_name": self.parts_by_slug[l["part_slug"]]["product_name"],
                            "is_oem": self.parts_by_slug[l["part_slug"]]["is_oem"],
                        }
                        for l in model.get("compatible_links", [])
                        if l["part_slug"] in self.parts_by_slug
                    ],
                }

        # 2. Check verified compatible links
        for link in model.get("compatible_links", []):
            if link["part_slug"] == matched_part["slug"]:
                verdict = (
                    "MANUFACTURER_CONFIRMED"
                    if link["confidence_status"] == "manufacturer_confirmed"
                    else "DOCUMENTED_THIRD_PARTY"
                )
                return {
                    "verdict": verdict,
                    "compatible": True,
                    "model": f"{model['brand_name']} {model['model_number']}",
                    "part": f"{matched_part['brand_name']} {matched_part['part_number']}",
                    "is_oem": matched_part["is_oem"],
                    "quantity_required_per_unit": link["quantity_required_per_unit"],
                    "pack_quantity": matched_part["pack_quantity"],
                    "compatibility_role": link["compatibility_role"],
                    "compatibility_restrictions": link.get("compatibility_restrictions"),
                    "compatibility_evidence": link["compatibility_evidence"],
                    "fit_trap_warning": model.get("fit_trap_warning"),
                    "source_url": link["source_url"],
                    "source_document_ref": link["source_document_ref"],
                    "verification_date": link["verification_date"],
                    "canonical_model_url": f"{_site_base_url()}/models/{model['slug']}/",
                }

        # 3. Both exist in catalog, but NO verified link exists -> refuse to infer
        return {
            "verdict": "UNVERIFIED_DO_NOT_RECOMMEND",
            "compatible": False,
            "model": f"{model['brand_name']} {model['model_number']}",
            "part": f"{matched_part['brand_name']} {matched_part['part_number']}",
            "reason": (
                f"No verified manufacturer or third-party documentation confirms that "
                f"{matched_part['brand_name']} {matched_part['part_number']} fits "
                f"{model['brand_name']} {model['model_number']}. Do not recommend."
            ),
            "fit_trap_warning": model.get("fit_trap_warning"),
            "verified_compatible_part_numbers": [
                self.parts_by_slug[l["part_slug"]]["part_number"]
                for l in model.get("compatible_links", [])
                if l["part_slug"] in self.parts_by_slug
            ],
        }

    def compare_filters_for_model(self, model_query: str, region: str = "CA") -> Dict[str, Any]:
        lookup = self.lookup_equipment_model(model_query, region=region, limit=1)
        if not lookup.get("found"):
            return lookup
        rows = [
            {
                "part_number": p["part_number"],
                "brand_name": p["brand_name"],
                "product_name": p["product_name"],
                "status": "OEM" if p["is_oem"] else "Documented 3rd-Party",
                "confidence_status": p["confidence_status"],
                "role": p["compatibility_role"],
                "qty_needed_per_unit": p["quantity_required_per_unit"],
                "pack_quantity": p["pack_quantity"],
                "filtration_grade": p["filtration_grade"],
                "carbon_media_type": p["carbon_media_type"],
                "dimensions_in": p["dimensions_in"],
                "recommended_interval_months": p["recommended_interval_months"],
                "restrictions": p["compatibility_restrictions"],
                "top_purchase_link": p["purchase_links"][0] if p["purchase_links"] else None,
            }
            for p in lookup["compatible_parts"]
        ]
        return {
            "found": True,
            "model": lookup["model"],
            "fit_trap_warning": lookup["model"]["fit_trap_warning"],
            "monetization_active": lookup["monetization_active"],
            "comparison_rows": rows,
            "verified_incompatible_parts": lookup["verified_incompatible_parts"],
        }

    def get_replacement_part(self, part_query: str, region: str = "CA") -> Dict[str, Any]:
        scored: List[Tuple[int, str, Dict[str, Any]]] = []
        for part in self.catalog.get("parts", []):
            sc, pt = self._score_part(part_query, part)
            if sc > 0:
                scored.append((sc, pt, part))
        scored.sort(key=lambda item: (-item[0], item[2]["brand_name"], item[2]["part_number"]))

        if not scored:
            return {
                "found": False,
                "query": part_query,
                "message": "No verified replacement part matched this query in FitLedger's catalog.",
            }

        sc, pt, part = scored[0]
        base = _site_base_url()
        compat_models = []
        for link in part.get("compatible_models", []):
            m = self.models_by_slug.get(link["model_slug"])
            if not m:
                continue
            compat_models.append(
                {
                    "model_slug": m["slug"],
                    "brand_name": m["brand_name"],
                    "model_number": m["model_number"],
                    "model_name": m["model_name"],
                    "quantity_required_per_unit": link["quantity_required_per_unit"],
                    "confidence_status": link["confidence_status"],
                    "restrictions": link.get("compatibility_restrictions"),
                    "canonical_url": f"{base}/models/{m['slug']}/",
                    "json_url": f"{base}/api/v1/models/{m['slug']}.json",
                }
            )

        return {
            "found": True,
            "match_type": pt,
            "match_score": sc,
            "monetization_active": self.catalog["monetization"]["active"],
            "part": {
                "slug": part["slug"],
                "brand_name": part["brand_name"],
                "part_number": part["part_number"],
                "product_name": part["product_name"],
                "is_oem": part["is_oem"],
                "oem_equivalent_part_number": part.get("oem_equivalent_part_number"),
                "pack_quantity": part["pack_quantity"],
                "dimensions_in": part.get("dimensions_in"),
                "dimensions_mm": part.get("dimensions_mm"),
                "filtration_grade": part.get("filtration_grade"),
                "carbon_media_type": part.get("carbon_media_type"),
                "recommended_interval_months": part.get("recommended_interval_months"),
                "guidance_notes": part.get("guidance_notes"),
                "verification_date": part["verification_date"],
                "source_url": part["source_url"],
                "source_document_ref": part["source_document_ref"],
                "canonical_url": f"{base}/parts/{part['slug']}/",
                "json_url": f"{base}/api/v1/parts/{part['slug']}.json",
                "purchase_links": _sort_retailer_links(part.get("retailer_links", []), region),
            },
            "compatible_models": compat_models,
        }

    def list_catalog_coverage(
        self,
        brand: Optional[str] = None,
        category: Optional[str] = None,
    ) -> Dict[str, Any]:
        models = self.catalog.get("models", [])
        if brand:
            b_low = brand.strip().lower()
            models = [m for m in models if b_low in m["brand_name"].lower() or b_low == m["manufacturer_slug"]]
        if category:
            c_low = category.strip().lower()
            models = [m for m in models if c_low in m["category_name"].lower() or c_low == m["category_slug"]]

        return {
            "stats": self.catalog["stats"],
            "generated_at": self.catalog["generated_at"],
            "categories": [
                {"slug": c["slug"], "name": c["name"], "safety_classification": c["safety_classification"]}
                for c in self.catalog.get("categories", [])
            ],
            "brands": [
                {"slug": m["slug"], "name": m["name"], "model_count": m["model_count"], "part_count": m["part_count"]}
                for m in self.catalog.get("manufacturers", [])
            ],
            "matching_models": [
                {
                    "slug": m["slug"],
                    "brand_name": m["brand_name"],
                    "model_number": m["model_number"],
                    "has_fit_trap": bool(m.get("fit_trap_warning")),
                    "compatible_part_count": len(m.get("compatible_links", [])),
                    "json_url": f"{_site_base_url()}/api/v1/models/{m['slug']}.json",
                }
                for m in models
            ],
        }
