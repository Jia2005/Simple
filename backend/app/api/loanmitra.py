from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.loanmitra.chat_orchestrator import (
    delete_loanmitra_conversation,
    handle_loanmitra_chat,
)
from app.loanmitra.engine import (
    detect_debt_pressure,
    reconstruct_financial_profile,
    simulate_strategies,
)
from app.loanmitra.fixtures import DEMO_CUSTOMERS, SIMULATED_PROVIDER_LABEL

router = APIRouter(prefix="/loanmitra", tags=["loanmitra"])

# Shared in-memory state between LoanMitra Customer and LoanMitra Partner (strictly keyed by customer_id)
_CUSTOMER_STATE: dict[str, dict[str, Any]] = {}


def _get_customer_or_404(customer_id: str) -> dict[str, Any]:
    if customer_id not in DEMO_CUSTOMERS:
        raise HTTPException(status_code=404, detail=f"Customer '{customer_id}' not found.")
    return DEMO_CUSTOMERS[customer_id]


def _get_state(customer_id: str) -> dict[str, Any]:
    if customer_id not in _CUSTOMER_STATE:
        cust = _get_customer_or_404(customer_id)
        _CUSTOMER_STATE[customer_id] = {
            "consent_granted": False,
            "consented_sources": [],
            "consent_timestamp": None,
            "context": {
                "reason": cust["default_reason"],
                "expecting_income_drop": False,
                "upcoming_expenses": 0.0,
                "self_reported_cash_income": cust.get("self_reported_cash_income", 0.0),
                "difficulty_type": "temporary",
            },
            "last_sim_params": {},
            "shared_with_customer": False,
            "partner_notes": "",
            "assessment_completed": False,
        }
    return _CUSTOMER_STATE[customer_id]


def _require_consent(customer_id: str) -> dict[str, Any]:
    st = _get_state(customer_id)
    if not st["consent_granted"]:
        raise HTTPException(
            status_code=403,
            detail="Simulated customer consent is required before retrieving financial provider records.",
        )
    return st


class ConsentRequest(BaseModel):
    customer_id: str
    sources: list[str] = Field(
        default_factory=lambda: ["credit_bureau_sim", "account_aggregator_sim", "lender_statements_sim"]
    )
    initiated_by: str = Field(default="customer", pattern="^(customer|partner)$")


class SimulateLoanMitraRequest(BaseModel):
    customer_id: str
    new_loan_amount: float | None = Field(default=None, gt=0)
    new_tenure_months: int | None = Field(default=None, ge=3, le=120)
    interest_rate_pct: float = Field(default=18.0, gt=0, le=60)
    income_drop_pct: float = Field(default=0.0, ge=0, le=80)
    unexpected_expense: float = Field(default=0.0, ge=0)


class ContextRequest(BaseModel):
    customer_id: str
    reason: str | None = None
    expecting_income_drop: bool | None = None
    upcoming_expenses: float | None = Field(default=None, ge=0)
    self_reported_cash_income: float | None = Field(default=None, ge=0)
    difficulty_type: str | None = Field(default=None, pattern="^(temporary|recurring)$")


class ShareAssessmentRequest(BaseModel):
    customer_id: str
    partner_notes: str = ""
    preferred_language: str = "en"


class LoanMitraChatRequest(BaseModel):
    conversation_id: str = "demo_session_imran"
    customer_id: str = "cust_imran"
    message: str = Field(..., min_length=1, max_length=2000)
    action_id: str | None = None
    selected_offer_id: str | None = None
    sim_overrides: dict[str, Any] | None = None
    use_llm: bool = True


@router.post("/chat")
def post_loanmitra_chat(req: LoanMitraChatRequest) -> dict[str, Any]:
    _get_customer_or_404(req.customer_id)
    if req.action_id == "grant_consent":
        st = _get_state(req.customer_id)
        st["consent_granted"] = True
        st["consent_timestamp"] = datetime.now(timezone.utc).isoformat()
    return handle_loanmitra_chat(
        conversation_id=req.conversation_id,
        customer_id=req.customer_id,
        message=req.message,
        action_id=req.action_id,
        selected_offer_id=req.selected_offer_id,
        sim_overrides=req.sim_overrides,
        consent_granted_state_fn=lambda cid: _get_state(cid)["consent_granted"],
        use_llm=req.use_llm,
    )


@router.delete("/chat/{conversation_id}")
def delete_loanmitra_chat(conversation_id: str) -> dict[str, Any]:
    deleted = delete_loanmitra_conversation(conversation_id)
    return {"conversation_id": conversation_id, "deleted": deleted}


@router.get("/customers/demo")
def list_demo_customers() -> dict[str, Any]:
    return {
        "brand": "LoanMitra",
        "tagline": "Borrow Better, Not More.",
        "disclaimer": SIMULATED_PROVIDER_LABEL,
        "customers": [
            {
                "customer_id": cid,
                "name": c["name"],
                "occupation": c["occupation"],
                "income_pattern": c["income_pattern"],
                "requested_loan_amount": c["requested_loan_amount"],
                "requested_tenure_months": c["requested_tenure_months"],
                "default_reason": c["default_reason"],
                "consent_granted": _get_state(cid)["consent_granted"],
            }
            for cid, c in DEMO_CUSTOMERS.items()
        ],
    }


@router.post("/consent")
def grant_simulated_consent(req: ConsentRequest) -> dict[str, Any]:
    _get_customer_or_404(req.customer_id)
    st = _get_state(req.customer_id)
    st["consent_granted"] = True
    st["consented_sources"] = req.sources
    st["consent_timestamp"] = datetime.now(timezone.utc).isoformat()
    return {
        "disclaimer": SIMULATED_PROVIDER_LABEL,
        "customer_id": req.customer_id,
        "consent_granted": True,
        "consented_sources": req.sources,
        "initiated_by": req.initiated_by,
        "consent_timestamp": st["consent_timestamp"],
    }


@router.get("/profile/{customer_id}")
def get_financial_profile(customer_id: str) -> dict[str, Any]:
    cust = _get_customer_or_404(customer_id)
    st = _require_consent(customer_id)
    profile = reconstruct_financial_profile(cust, context_overrides=st["context"])
    return {
        "disclaimer": SIMULATED_PROVIDER_LABEL,
        "context": st["context"],
        "profile": profile,
    }


@router.get("/assessment/{customer_id}")
def get_debt_assessment(customer_id: str) -> dict[str, Any]:
    cust = _get_customer_or_404(customer_id)
    st = _require_consent(customer_id)
    profile = reconstruct_financial_profile(cust, context_overrides=st["context"])
    sim = simulate_strategies(cust, profile, **st["last_sim_params"])
    findings = detect_debt_pressure(cust, profile, sim, context_overrides=st["context"])
    st["assessment_completed"] = True

    return {
        "brand": "LoanMitra",
        "disclaimer": SIMULATED_PROVIDER_LABEL,
        "customer_id": customer_id,
        "context": st["context"],
        "profile": profile,
        "simulation": sim,
        "findings": findings,
        "shared_with_customer": st["shared_with_customer"],
        "partner_notes": st["partner_notes"],
    }


@router.post("/simulate")
def post_simulate_strategies(req: SimulateLoanMitraRequest) -> dict[str, Any]:
    cust = _get_customer_or_404(req.customer_id)
    st = _require_consent(req.customer_id)
    params = {
        "new_loan_amount": req.new_loan_amount,
        "new_tenure_months": req.new_tenure_months,
        "new_interest_rate_pct": req.interest_rate_pct,
        "income_drop_pct": req.income_drop_pct,
        "unexpected_expense": req.unexpected_expense,
    }
    st["last_sim_params"] = params
    profile = reconstruct_financial_profile(cust, context_overrides=st["context"])
    sim = simulate_strategies(cust, profile, **params)
    findings = detect_debt_pressure(cust, profile, sim, context_overrides=st["context"])
    return {
        "disclaimer": sim["disclaimer"],
        "profile": profile,
        "simulation": sim,
        "findings": findings,
    }


@router.post("/context")
def update_customer_context(req: ContextRequest) -> dict[str, Any]:
    cust = _get_customer_or_404(req.customer_id)
    st = _require_consent(req.customer_id)
    ctx = st["context"]
    if req.reason is not None:
        ctx["reason"] = req.reason
    if req.expecting_income_drop is not None:
        ctx["expecting_income_drop"] = req.expecting_income_drop
    if req.upcoming_expenses is not None:
        ctx["upcoming_expenses"] = req.upcoming_expenses
    if req.self_reported_cash_income is not None:
        ctx["self_reported_cash_income"] = req.self_reported_cash_income
    if req.difficulty_type is not None:
        ctx["difficulty_type"] = req.difficulty_type

    profile = reconstruct_financial_profile(cust, context_overrides=ctx)
    sim = simulate_strategies(cust, profile, **st["last_sim_params"])
    findings = detect_debt_pressure(cust, profile, sim, context_overrides=ctx)
    return {
        "customer_id": req.customer_id,
        "context": ctx,
        "profile": profile,
        "findings": findings,
    }


@router.get("/action-plan/{customer_id}")
def get_action_plan(customer_id: str) -> dict[str, Any]:
    cust = _get_customer_or_404(customer_id)
    st = _require_consent(customer_id)
    profile = reconstruct_financial_profile(cust, context_overrides=st["context"])
    sim = simulate_strategies(cust, profile, **st["last_sim_params"])
    findings = detect_debt_pressure(cust, profile, sim, context_overrides=st["context"])

    strat_a = sim["strategies"]["continue_existing"]
    strat_b = sim["strategies"]["additional_loan"]
    strat_c = sim["strategies"]["consolidation"]

    trade_offs = [
        f"Strategy A (Continue existing): EMI Rs. {strat_a['monthly_emi']:,.0f}/mo, Rs. 0 new cash, {strat_a['historical_deficit_months']} historical deficit month(s).",
        f"Strategy B (Additional loan): Combined EMI Rs. {strat_b['monthly_emi']:,.0f}/mo, net cash Rs. {strat_b['additional_cash_received']:,.0f}, {strat_b['historical_deficit_months']} historical deficit month(s) (worst: Rs. {strat_b['worst_monthly_deficit']:,.0f}).",
        f"Strategy C (Hypothetical consolidation): EMI Rs. {strat_c['monthly_emi']:,.0f}/mo over {strat_c['repayment_duration_months']}m, total repayment Rs. {strat_c['total_future_repayments']:,.0f}. Lower EMI does not necessarily mean lower borrowing cost.",
        "Strategy D (Lender assistance): Contact existing lender for current foreclosure quote or hardship support without adding debt.",
    ]

    unresolved = [f["missing_information"] for f in findings if f.get("missing_information")]
    next_steps = [
        "Compare the monthly deficit impact across Strategies A, B, C, and D before choosing.",
        "If considering a new offer, review its KFS and run the Offer Auditor ('Isme koi catch hai?').",
        "Contact your existing lender directly for an official closure quotation or hardship clarification.",
    ]

    return {
        "brand": "LoanMitra",
        "tagline": "Borrow Better, Not More.",
        "disclaimer": SIMULATED_PROVIDER_LABEL,
        "customer_id": customer_id,
        "customer_name": cust["name"],
        "circumstances": st["context"],
        "key_findings": findings,
        "strategy_trade_offs": trade_offs,
        "unresolved_questions": unresolved,
        "actionable_next_steps": next_steps,
        "customer_controlled_notice": "You control the final decision. LoanMitra does not approve, reject, or disburse loans.",
        "shared_by_partner": st["shared_with_customer"],
        "partner_notes": st["partner_notes"],
    }


@router.get("/partner/customers")
def partner_dashboard() -> dict[str, Any]:
    cases = []
    assessed = 0
    clarification = 0
    pressure = 0
    completed = 0

    for cid, cust in DEMO_CUSTOMERS.items():
        st = _get_state(cid)
        profile = reconstruct_financial_profile(cust, context_overrides=st["context"])
        sim = simulate_strategies(cust, profile, **st["last_sim_params"])
        findings = detect_debt_pressure(cust, profile, sim, context_overrides=st["context"])

        has_pressure = any(f["severity"] in ("high", "warning") for f in findings)
        needs_clarification = profile["evidence_quality"] != "documented_bank_and_bureau"
        if st["consent_granted"]:
            assessed += 1
        if needs_clarification:
            clarification += 1
        if has_pressure:
            pressure += 1
        if st["assessment_completed"]:
            completed += 1

        cases.append({
            "customer_id": cid,
            "name": cust["name"],
            "occupation": cust["occupation"],
            "income_pattern": cust["income_pattern"],
            "requested_loan_amount": cust["requested_loan_amount"],
            "consent_granted": st["consent_granted"],
            "assessment_completed": st["assessment_completed"],
            "shared_with_customer": st["shared_with_customer"],
            "has_repayment_pressure": has_pressure,
            "needs_clarification": needs_clarification,
            "average_monthly_income": profile["average_monthly_income"],
            "total_monthly_emi": profile["total_monthly_emi"],
            "findings_count": len(findings),
        })

    return {
        "brand": "LoanMitra Partner",
        "disclaimer": SIMULATED_PROVIDER_LABEL,
        "metrics": {
            "customers_assigned": len(cases),
            "customers_assessed": assessed,
            "cases_requiring_clarification": clarification,
            "customers_facing_repayment_pressure": pressure,
            "assessments_completed": completed,
        },
        "cases": cases,
    }


@router.post("/partner/share-assessment")
def partner_share_assessment(req: ShareAssessmentRequest) -> dict[str, Any]:
    _get_customer_or_404(req.customer_id)
    st = _require_consent(req.customer_id)
    st["shared_with_customer"] = True
    st["partner_notes"] = req.partner_notes
    st["assessment_completed"] = True
    return {
        "customer_id": req.customer_id,
        "shared_with_customer": True,
        "partner_notes": req.partner_notes,
        "preferred_language": req.preferred_language,
        "status": "shared_to_customer_session",
    }
