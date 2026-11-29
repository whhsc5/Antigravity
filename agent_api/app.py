"""Read-Only Public AI Agent Compatibility API — FitLedger.

Strictly separated from `admin/app.py` so the founder's private admin dashboard
never shares a public ingress or port with external agent traffic.

Provides live typo-tolerant lookup, strict compatibility verification, and
OEM vs. third-party comparisons over FitLedger's verified-only catalog.
"""

from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware

from pipeline.agent_query import AgentQueryEngine

app = FastAPI(
    title="FitLedger Verified Compatibility Agent API",
    version="1.0.0",
    description=(
        "Read-only, zero-hallucination household replacement parts compatibility API "
        "built for AI shopping agents, support bots, and smart-home integrations."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


def _engine() -> AgentQueryEngine:
    return AgentQueryEngine()


@app.get("/health")
def health() -> Dict[str, Any]:
    eng = _engine()
    return {"status": "ok", "service": "fitledger-agent-api", "stats": eng.catalog["stats"]}


@app.get("/api/v1/lookup")
def api_lookup_model(
    q: str = Query(..., min_length=1, description="Brand, model number, Costco SKU, or typo-tolerant query."),
    region: str = Query("CA", pattern="^(CA|US|ca|us)$", description="Preferred shopping region (CA or US)."),
    limit: int = Query(3, ge=1, le=10),
) -> Dict[str, Any]:
    return _engine().lookup_equipment_model(query=q, region=region.upper(), limit=limit)


@app.get("/api/v1/verify")
def api_verify_compatibility(
    model: str = Query(..., min_length=1, description="Equipment model number (e.g., 'Winix 5500-2')."),
    part: str = Query(..., min_length=1, description="Replacement filter part number (e.g., '116130')."),
) -> Dict[str, Any]:
    return _engine().verify_filter_compatibility(model_query=model, part_query=part)


@app.get("/api/v1/compare")
def api_compare_filters(
    model: str = Query(..., min_length=1, description="Equipment model number (e.g., 'Honeywell HPA300')."),
    region: str = Query("CA", pattern="^(CA|US|ca|us)$"),
) -> Dict[str, Any]:
    return _engine().compare_filters_for_model(model_query=model, region=region.upper())


@app.get("/api/v1/part")
def api_get_part(
    q: str = Query(..., min_length=1, description="Replacement part number (e.g., 'HRF-R1')."),
    region: str = Query("CA", pattern="^(CA|US|ca|us)$"),
) -> Dict[str, Any]:
    return _engine().get_replacement_part(part_query=q, region=region.upper())


@app.get("/api/v1/catalog")
def api_catalog_coverage(
    brand: Optional[str] = Query(None, description="Optional brand filter."),
    category: Optional[str] = Query(None, description="Optional category filter."),
) -> Dict[str, Any]:
    return _engine().list_catalog_coverage(brand=brand, category=category)
