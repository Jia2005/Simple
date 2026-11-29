from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.rag.config import REPO_ROOT
from app.rag.offer_auditor import audit_offer, load_synthetic_offers
from app.rag.retriever import HybridRetriever
from app.rag.simulator import simulate_repayment_scenario
from app.rag.synthetic_offers import (
    SIMULATED_KFS_LABEL,
    SYNTHETIC_OFFERS,
    build_kfs_preview,
    compare_demo_offers,
    compute_offer_metrics,
    list_demo_offers,
)

router = APIRouter(prefix="/offers", tags=["demo-offers"])

_OFFER_ALIAS = {
    "demo_alpha_pl": "offer_alpha_001",
    "demo_beta_pl": "offer_beta_001",
    "demo_gamma_pl": "offer_gamma_001",
}


class CompareOffersRequest(BaseModel):
    offer_ids: list[str] | None = None
    principal: float = Field(default=200000.0, gt=0)
    tenure_months: int = Field(default=12, ge=1, le=120)


class SimulateRequest(BaseModel):
    scenario_type: str = Field(..., pattern="^(tenure_change|amount_change|early_repayment|missed_emi)$")
    new_principal: float | None = Field(default=None, gt=0)
    new_tenure_months: int | None = Field(default=None, ge=3, le=120)
    foreclose_after_month: int | None = Field(default=None, ge=1, le=120)
    missed_emi_count: int = Field(default=1, ge=1, le=12)


@router.get("/demo")
def get_demo_offers(
    principal: float | None = Query(default=None, gt=0),
    tenure_months: int | None = Query(default=None, ge=1, le=120),
) -> dict[str, Any]:
    lender_offers = list(load_synthetic_offers().values())
    if lender_offers and principal is None and tenure_months is None:
        return {
            "disclaimer": SIMULATED_KFS_LABEL,
            "count": len(lender_offers),
            "offers": lender_offers,
        }
    offers = list_demo_offers(principal=principal, tenure_months=tenure_months)
    return {
        "disclaimer": SIMULATED_KFS_LABEL,
        "count": len(offers),
        "offers": offers,
    }


@router.get("/demo/{offer_id}")
def get_demo_offer(
    offer_id: str,
    principal: float | None = Query(default=None, gt=0),
    tenure_months: int | None = Query(default=None, ge=1, le=120),
    include_schedule: bool = Query(default=False),
) -> dict[str, Any]:
    lender_offers = load_synthetic_offers()
    if offer_id in lender_offers and principal is None and tenure_months is None:
        o = dict(lender_offers[offer_id])
        if not include_schedule:
            o.pop("amortisation_schedule", None)
        return o
    if offer_id not in SYNTHETIC_OFFERS:
        raise HTTPException(status_code=404, detail=f"Demo offer '{offer_id}' not found.")
    return compute_offer_metrics(
        SYNTHETIC_OFFERS[offer_id],
        principal=principal,
        tenure_months=tenure_months,
        include_schedule=include_schedule,
    )


@router.post("/demo/compare")
def post_compare_demo_offers(req: CompareOffersRequest) -> dict[str, Any]:
    lender_offers = load_synthetic_offers()
    if lender_offers and (not req.offer_ids or all(oid in lender_offers for oid in req.offer_ids)):
        selected = [lender_offers[oid] for oid in (req.offer_ids or lender_offers.keys())]
        lowest_apr = min(selected, key=lambda x: x["APR"])
        lowest_emi = min(selected, key=lambda x: x["EMI"])
        highest_net = max(selected, key=lambda x: x["net_disbursement"])
        return {
            "disclaimer": SIMULATED_KFS_LABEL,
            "offers": selected,
            "comparison_summary": {
                "lowest_apr_offer_id": lowest_apr["offer_id"],
                "lowest_emi_offer_id": lowest_emi["offer_id"],
                "highest_net_disbursement_offer_id": highest_net["offer_id"],
            },
        }
    try:
        return compare_demo_offers(
            offer_ids=req.offer_ids,
            principal=req.principal,
            tenure_months=req.tenure_months,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/demo/{offer_id}/kfs-preview")
def get_demo_kfs_preview(
    offer_id: str,
    principal: float | None = Query(default=None, gt=0),
    tenure_months: int | None = Query(default=None, ge=1, le=120),
) -> dict[str, Any]:
    canonical = _OFFER_ALIAS.get(offer_id, offer_id)
    lender_offers = load_synthetic_offers()
    if canonical in lender_offers and principal is None and tenure_months is None:
        o = lender_offers[canonical]
        return {
            "label": SIMULATED_KFS_LABEL,
            "offer_id": o["offer_id"],
            "document_id": o["document_id"],
            "pdf_url": f"/rag/documents/{o['document_id']}/pdf#page=1",
            "offer": o,
            "amortisation_schedule": o["amortisation_schedule"],
        }
    try:
        return build_kfs_preview(
            offer_id=offer_id,
            principal=principal,
            tenure_months=tenure_months,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/demo/{offer_id}/kfs-pdf")
def get_demo_kfs_pdf(offer_id: str):
    canonical = _OFFER_ALIAS.get(offer_id, offer_id)
    lender_offers = load_synthetic_offers()
    if canonical not in lender_offers:
        raise HTTPException(status_code=404, detail=f"Demo offer '{offer_id}' not found.")
    pdf_path = REPO_ROOT / lender_offers[canonical]["pdf_path"]
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="Generated KFS PDF not found.")
    return FileResponse(path=str(pdf_path), media_type="application/pdf", filename=pdf_path.name)


@router.post("/demo/{offer_id}/audit")
def post_audit_demo_offer(offer_id: str) -> dict[str, Any]:
    canonical = _OFFER_ALIAS.get(offer_id, offer_id)
    try:
        return audit_offer(canonical, retriever=HybridRetriever())
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/demo/{offer_id}/simulate")
def post_simulate_demo_offer(offer_id: str, req: SimulateRequest) -> dict[str, Any]:
    canonical = _OFFER_ALIAS.get(offer_id, offer_id)
    try:
        return simulate_repayment_scenario(
            offer_id=canonical,
            scenario_type=req.scenario_type,
            new_principal=req.new_principal,
            new_tenure_months=req.new_tenure_months,
            foreclose_after_month=req.foreclose_after_month,
            missed_emi_count=req.missed_emi_count,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
