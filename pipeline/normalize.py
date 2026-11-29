"""Deterministic manufacturer, model number, and part number normalization utilities.

Used across ingestion, deduplication, conflict detection, and search indexing.
Zero external dependencies or paid APIs required.
"""

from __future__ import annotations

import re
from typing import Dict, List


MANUFACTURER_CANONICAL_MAP: Dict[str, str] = {
    "levoit": "Levoit",
    "vesync": "Levoit",
    "levoit vesync": "Levoit",
    "winix": "Winix",
    "winix america": "Winix",
    "coway": "Coway",
    "coway airmega": "Coway",
    "cowaymega": "Coway",
    "honeywell": "Honeywell",
    "honeywell home": "Honeywell",
    "honeywell plugged in": "Honeywell",
    "kaz": "Honeywell",
    "blueair": "Blueair",
    "blue air": "Blueair",
    "dyson": "Dyson",
    "shark": "Shark",
    "sharkninja": "Shark",
    "shark ninja": "Shark",
    "germguardian": "GermGuardian",
    "germ guardian": "GermGuardian",
    "guardian technologies": "GermGuardian",
    "medify": "Medify Air",
    "medify air": "Medify Air",
    "filterbuy": "Filterbuy",
    "filters fast": "Filters Fast",
    "filtersfast": "Filters Fast",
    "nispira": "Nispira",
    "fil-fresh": "Fil-fresh",
    "filfresh": "Fil-fresh",
    "hqrp": "HQRP",
    "lifesupplyusa": "LifeSupplyUSA",
}


def slugify(value: str) -> str:
    """Convert any human string into a clean, lowercase, URL-safe hyphenated slug."""
    cleaned = value.strip().lower()
    cleaned = cleaned.replace("+", "-plus")
    cleaned = re.sub(r"[^a-z0-9]+", "-", cleaned)
    cleaned = re.sub(r"-{2,}", "-", cleaned).strip("-")
    return cleaned


def normalize_manufacturer(raw_name: str) -> str:
    """Normalize manufacturer/brand display name using canonical mapping."""
    if not raw_name or not raw_name.strip():
        raise ValueError("Manufacturer name cannot be empty.")
    compact = re.sub(r"\s+", " ", raw_name.strip())
    key = re.sub(r"[^a-z0-9 ]+", "", compact.lower()).strip()
    return MANUFACTURER_CANONICAL_MAP.get(key, compact)


def normalize_model_number(raw_model: str) -> str:
    """Normalize model number for deterministic matching and deduplication.

    Examples:
        'HPA-300' -> 'HPA300'
        'AP-1512HH ' -> 'AP1512HH'
        'Blue Pure 211+ Auto' -> 'BLUEPURE211PLUSAUTO'
        'Core 300-P' -> 'CORE300P'
    """
    if not raw_model or not raw_model.strip():
        raise ValueError("Model number cannot be empty.")
    upper = raw_model.strip().upper()
    upper = upper.replace("+", "PLUS")
    return re.sub(r"[^A-Z0-9]+", "", upper)


def normalize_part_number(raw_part: str) -> str:
    """Normalize replacement part number for deterministic deduplication."""
    if not raw_part or not raw_part.strip():
        raise ValueError("Part number cannot be empty.")
    upper = raw_part.strip().upper()
    upper = upper.replace("+", "PLUS")
    return re.sub(r"[^A-Z0-9]+", "", upper)


def is_valid_model_number(raw_model: str) -> bool:
    """Reject empty, overly short, symbolic, or placeholder/garbage model strings."""
    if not raw_model or not isinstance(raw_model, str):
        return False
    stripped = raw_model.strip()
    if len(stripped) < 2 or len(stripped) > 64:
        return False
    norm = normalize_model_number(stripped)
    if len(norm) < 2:
        return False
    forbidden = {
        "UNKNOWN", "NA", "NONE", "TBD", "TEST", "PLACEHOLDER",
        "SAMPLE", "INVALID", "NULL", "MODEL", "FILTER", "DEFAULT",
    }
    if norm in forbidden:
        return False
    # Accept alphanumeric models containing at least one digit, OR multi-word
    # named consumer models (e.g. "Core Mini-P") of >= 5 alphanumeric chars.
    has_digit = any(ch.isdigit() for ch in norm)
    is_named_model = (" " in stripped or "-" in stripped) and len(norm) >= 5 and any(ch.isalpha() for ch in norm)
    if not (has_digit or is_named_model):
        return False
    return True


def generate_format_variants(model_number: str) -> List[str]:
    """Generate common user-typed formatting variants (hyphens/spaces stripped or added)."""
    variants = set()
    clean = model_number.strip()
    variants.add(clean)
    no_hyphen = clean.replace("-", " ")
    variants.add(re.sub(r"\s+", " ", no_hyphen).strip())
    compact = re.sub(r"[\s\-]+", "", clean)
    variants.add(compact)
    # Insert hyphen between alpha prefix and numeric suffix (e.g. HPA300 -> HPA-300)
    m = re.match(r"^([A-Za-z]{2,})([0-9].*)$", compact)
    if m:
        variants.add(f"{m.group(1)}-{m.group(2)}")
        variants.add(f"{m.group(1)} {m.group(2)}")
    variants.discard(clean)
    return sorted(v for v in variants if v and v != clean)
