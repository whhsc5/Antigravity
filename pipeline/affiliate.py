"""Centralized affiliate link management for FitLedger (Canada + US).

Reads config/affiliates.json and environment variables.
NEVER fabricates tracking IDs. When MONETIZATION_ACTIVE is false or a program's
tracking ID is blank, returns clean, legitimate non-affiliate retailer URLs and
explicitly flags monetization_active=False.
"""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict, Optional
from urllib.parse import parse_qsl, quote_plus, urlencode, urlparse, urlunparse


DEFAULT_CONFIG_PATH = Path(__file__).resolve().parent.parent / "config" / "affiliates.json"


def load_affiliate_config(config_path: Path = DEFAULT_CONFIG_PATH) -> Dict[str, Any]:
    with config_path.open("r", encoding="utf-8") as fh:
        cfg = json.load(fh)
    env_active = os.environ.get("MONETIZATION_ACTIVE")
    if env_active is not None:
        cfg["monetization_active"] = env_active.strip().lower() in {"1", "true", "yes", "on"}
    return cfg


def is_monetization_active(config: Optional[Dict[str, Any]] = None) -> bool:
    cfg = config if config is not None else load_affiliate_config()
    return bool(cfg.get("monetization_active", False))


def get_tracking_id(program_key: str, config: Optional[Dict[str, Any]] = None) -> Optional[str]:
    cfg = config if config is not None else load_affiliate_config()
    prog = cfg.get("programs", {}).get(program_key)
    if not prog:
        return None
    env_var = prog.get("env_var")
    if not env_var:
        return None
    val = os.environ.get(env_var, "").strip()
    return val if val else None


def build_retailer_url(
    program_key: str,
    destination_url: Optional[str] = None,
    search_query: Optional[str] = None,
    config: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Build either a clean non-affiliate URL (default) or a tagged affiliate URL.

    Returns dict with:
        url: final outbound URL
        is_affiliate: True only when MONETIZATION_ACTIVE=true AND tracking ID is configured
        rel: HTML rel attribute ('sponsored nofollow noopener noreferrer' or 'nofollow noopener noreferrer')
        retailer_name: display name
        region: 'CA' or 'US'
        program_key: canonical key
    """
    cfg = config if config is not None else load_affiliate_config()
    programs = cfg.get("programs", {})
    if program_key not in programs:
        raise ValueError(f"Unknown affiliate program key: {program_key}")

    prog = programs[program_key]
    raw_url = (destination_url or "").strip()
    if not raw_url:
        if not search_query or not search_query.strip():
            raise ValueError(f"Either destination_url or search_query is required for {program_key}")
        raw_url = prog["base_search_url"].format(query=quote_plus(search_query.strip()))

    parsed = urlparse(raw_url)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError(f"Invalid retailer URL for {program_key}: {raw_url}")

    active = is_monetization_active(cfg)
    tracking_id = get_tracking_id(program_key, cfg) if active else None

    if active and tracking_id:
        param_name = prog.get("param_name", "ref")
        query_pairs = [(k, v) for k, v in parse_qsl(parsed.query, keep_blank_values=True) if k != param_name]
        query_pairs.append((param_name, tracking_id))
        final_url = urlunparse(parsed._replace(query=urlencode(query_pairs)))
        is_aff = True
        rel_attr = "sponsored nofollow noopener noreferrer"
    else:
        final_url = raw_url
        is_aff = False
        rel_attr = "nofollow noopener noreferrer"

    return {
        "program_key": program_key,
        "retailer_name": prog["retailer_name"],
        "region": prog["region"],
        "url": final_url,
        "is_affiliate": is_aff,
        "rel": rel_attr,
        "network": prog["network"],
    }
