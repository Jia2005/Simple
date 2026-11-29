from __future__ import annotations

from dataclasses import dataclass
from typing import Any

SIMULATED_KFS_LABEL = "SIMULATED KFS — NOT ISSUED BY A LENDER — SYNTHETIC DEMO DATA"
GST_RATE = 0.18


@dataclass(frozen=True)
class SyntheticOfferSpec:
    offer_id: str
    lender_id: str
    lender_name: str
    product_name: str
    default_principal: float
    min_principal: float
    max_principal: float
    default_tenure_months: int
    allowed_tenures: tuple[int, ...]
    annual_interest_rate_pct: float
    interest_type: str
    processing_fee_pct: float
    foreclosure_charge_pct: float
    penal_charge_desc: str
    cooling_off_days: int
    grievance_officer: str


SYNTHETIC_OFFERS: dict[str, SyntheticOfferSpec] = {
    "demo_alpha_pl": SyntheticOfferSpec(
        offer_id="demo_alpha_pl",
        lender_id="demo_alpha",
        lender_name="Demo NBFC Alpha",
        product_name="Demo Personal Loan — Standard",
        default_principal=100000.0,
        min_principal=10000.0,
        max_principal=500000.0,
        default_tenure_months=12,
        allowed_tenures=(6, 12, 18, 24, 36),
        annual_interest_rate_pct=13.5,
        interest_type="Fixed",
        processing_fee_pct=2.0,
        foreclosure_charge_pct=3.0,
        penal_charge_desc="2% per month on overdue EMI amount (synthetic demo term)",
        cooling_off_days=3,
        grievance_officer="Demo Grievance Desk — Alpha (demo-only@example.invalid)",
    ),
    "demo_beta_pl": SyntheticOfferSpec(
        offer_id="demo_beta_pl",
        lender_id="demo_beta",
        lender_name="Demo NBFC Beta",
        product_name="Demo Personal Loan — Low Fee",
        default_principal=100000.0,
        min_principal=15000.0,
        max_principal=500000.0,
        default_tenure_months=12,
        allowed_tenures=(6, 12, 24, 36),
        annual_interest_rate_pct=14.75,
        interest_type="Fixed",
        processing_fee_pct=1.0,
        foreclosure_charge_pct=2.0,
        penal_charge_desc="Rs. 500 + GST per bounced EMI (synthetic demo term)",
        cooling_off_days=5,
        grievance_officer="Demo Grievance Desk — Beta (demo-only@example.invalid)",
    ),
    "demo_gamma_pl": SyntheticOfferSpec(
        offer_id="demo_gamma_pl",
        lender_id="demo_gamma",
        lender_name="Demo NBFC Gamma",
        product_name="Demo Personal Loan — Express",
        default_principal=100000.0,
        min_principal=10000.0,
        max_principal=300000.0,
        default_tenure_months=12,
        allowed_tenures=(6, 9, 12, 18, 24),
        annual_interest_rate_pct=16.0,
        interest_type="Fixed",
        processing_fee_pct=2.5,
        foreclosure_charge_pct=4.0,
        penal_charge_desc="2.5% per month on overdue instalment (synthetic demo term)",
        cooling_off_days=3,
        grievance_officer="Demo Grievance Desk — Gamma (demo-only@example.invalid)",
    ),
}


def calculate_monthly_emi(principal: float, annual_rate_pct: float, tenure_months: int) -> float:
    if principal <= 0 or tenure_months <= 0:
        raise ValueError("Principal and tenure_months must be positive.")
    if annual_rate_pct <= 0:
        return round(principal / tenure_months, 2)
    r = (annual_rate_pct / 100.0) / 12.0
    factor = (1.0 + r) ** tenure_months
    emi = principal * r * factor / (factor - 1.0)
    return round(emi, 2)


def calculate_apr_pct(net_disbursement: float, monthly_emi: float, tenure_months: int) -> float:
    """Compute annualized IRR-based APR (%) using Newton-Raphson on monthly cashflows."""
    if net_disbursement <= 0 or monthly_emi <= 0 or tenure_months <= 0:
        return 0.0
    if monthly_emi * tenure_months <= net_disbursement:
        return 0.0

    r = 0.015  # initial monthly rate guess (18% p.a.)
    for _ in range(60):
        # f(r) = sum_{t=1..N} emi / (1+r)^t - net_disbursement
        pow_term = (1.0 + r) ** (-tenure_months)
        pv = monthly_emi * (1.0 - pow_term) / r
        f_val = pv - net_disbursement
        # derivative d(pv)/dr
        dpv = monthly_emi * (
            (tenure_months * r * (1.0 + r) ** (-tenure_months - 1) - (1.0 - pow_term)) / (r * r)
        )
        if abs(dpv) < 1e-12:
            break
        r_next = r - f_val / dpv
        if r_next <= 1e-7:
            r_next = r / 2.0
        if abs(r_next - r) < 1e-9:
            r = r_next
            break
        r = r_next

    return round(r * 12.0 * 100.0, 2)


def generate_amortisation_schedule(
    principal: float,
    annual_rate_pct: float,
    tenure_months: int,
    monthly_emi: float,
) -> list[dict[str, Any]]:
    r = (annual_rate_pct / 100.0) / 12.0
    balance = principal
    schedule: list[dict[str, Any]] = []

    for month in range(1, tenure_months + 1):
        interest_part = round(balance * r, 2)
        if month == tenure_months:
            principal_part = round(balance, 2)
            emi_paid = round(principal_part + interest_part, 2)
            balance = 0.0
        else:
            principal_part = round(monthly_emi - interest_part, 2)
            emi_paid = monthly_emi
            balance = round(max(0.0, balance - principal_part), 2)

        schedule.append(
            {
                "instalment_no": month,
                "emi": emi_paid,
                "principal": principal_part,
                "interest": interest_part,
                "closing_balance": balance,
            }
        )
    return schedule


def compute_offer_metrics(
    spec: SyntheticOfferSpec,
    principal: float | None = None,
    tenure_months: int | None = None,
    include_schedule: bool = False,
) -> dict[str, Any]:
    p = float(principal if principal is not None else spec.default_principal)
    t = int(tenure_months if tenure_months is not None else spec.default_tenure_months)

    emi = calculate_monthly_emi(p, spec.annual_interest_rate_pct, t)
    total_repayment = round(emi * t, 2)
    total_interest = round(total_repayment - p, 2)
    processing_fee = round(p * (spec.processing_fee_pct / 100.0), 2)
    gst_on_fee = round(processing_fee * GST_RATE, 2)
    total_upfront_charges = round(processing_fee + gst_on_fee, 2)
    net_disbursement = round(p - total_upfront_charges, 2)
    apr_pct = calculate_apr_pct(net_disbursement, emi, t)

    result: dict[str, Any] = {
        "disclaimer": SIMULATED_KFS_LABEL,
        "is_synthetic": True,
        "offer_id": spec.offer_id,
        "lender_id": spec.lender_id,
        "lender_name": spec.lender_name,
        "product_name": spec.product_name,
        "principal": p,
        "tenure_months": t,
        "annual_interest_rate_pct": spec.annual_interest_rate_pct,
        "interest_type": spec.interest_type,
        "monthly_emi": emi,
        "total_interest": total_interest,
        "total_repayment": total_repayment,
        "processing_fee_pct": spec.processing_fee_pct,
        "processing_fee": processing_fee,
        "gst_on_processing_fee": gst_on_fee,
        "total_upfront_charges": total_upfront_charges,
        "net_disbursement": net_disbursement,
        "apr_pct": apr_pct,
        "foreclosure_charge_pct": spec.foreclosure_charge_pct,
        "cooling_off_days": spec.cooling_off_days,
    }
    if include_schedule:
        result["amortisation_schedule"] = generate_amortisation_schedule(
            p, spec.annual_interest_rate_pct, t, emi
        )
    return result


def build_kfs_preview(
    offer_id: str,
    principal: float | None = None,
    tenure_months: int | None = None,
) -> dict[str, Any]:
    if offer_id not in SYNTHETIC_OFFERS:
        raise KeyError(f"Unknown synthetic offer_id: {offer_id}")
    spec = SYNTHETIC_OFFERS[offer_id]
    metrics = compute_offer_metrics(spec, principal, tenure_months, include_schedule=True)

    return {
        "label": SIMULATED_KFS_LABEL,
        "reference_schema": "RBI Annex I Standard KFS Format (362MD29092026_AN1)",
        "is_synthetic": True,
        "part_1_interest_and_charges": {
            "1_loan_proposal_id": f"SYNTH-{spec.offer_id.upper()}",
            "1_type_of_loan": spec.product_name,
            "2_sanctioned_loan_amount_inr": metrics["principal"],
            "3_disbursal_schedule": "100% upfront (simulated)",
            "4_loan_term_months": metrics["tenure_months"],
            "5_instalment_details": {
                "type_of_instalments": "Monthly",
                "number_of_epis": metrics["tenure_months"],
                "epi_inr": metrics["monthly_emi"],
                "commencement_post_sanction": "Next month EMI due date (subject to cut-off date)",
            },
            "6_interest_rate_pct": metrics["annual_interest_rate_pct"],
            "6_interest_type": metrics["interest_type"],
            "8_fees_and_charges": {
                "processing_fee_inr": metrics["processing_fee"],
                "gst_inr": metrics["gst_on_processing_fee"],
                "total_upfront_deduction_inr": metrics["total_upfront_charges"],
            },
            "9_apr_pct": metrics["apr_pct"],
            "10_contingent_charges": {
                "penal_charges": spec.penal_charge_desc,
                "foreclosure_charge_pct": spec.foreclosure_charge_pct,
            },
        },
        "part_2_qualitative_disclosures": {
            "cooling_off_period_days": spec.cooling_off_days,
            "lender_name": spec.lender_name,
            "grievance_redressal_officer": spec.grievance_officer,
            "net_disbursed_amount_inr": metrics["net_disbursement"],
            "total_amount_to_be_paid_inr": metrics["total_repayment"],
        },
        "amortisation_schedule": metrics["amortisation_schedule"],
    }


def list_demo_offers(
    principal: float | None = None,
    tenure_months: int | None = None,
) -> list[dict[str, Any]]:
    return [
        compute_offer_metrics(spec, principal, tenure_months, include_schedule=False)
        for spec in SYNTHETIC_OFFERS.values()
    ]


def compare_demo_offers(
    offer_ids: list[str] | None = None,
    principal: float = 100000.0,
    tenure_months: int = 12,
) -> dict[str, Any]:
    selected_ids = offer_ids or list(SYNTHETIC_OFFERS.keys())
    items = []
    for oid in selected_ids:
        if oid not in SYNTHETIC_OFFERS:
            raise KeyError(f"Unknown synthetic offer_id: {oid}")
        items.append(compute_offer_metrics(SYNTHETIC_OFFERS[oid], principal, tenure_months))

    lowest_apr = min(items, key=lambda x: x["apr_pct"])
    lowest_emi = min(items, key=lambda x: x["monthly_emi"])
    highest_net = max(items, key=lambda x: x["net_disbursement"])

    return {
        "disclaimer": SIMULATED_KFS_LABEL,
        "principal": principal,
        "tenure_months": tenure_months,
        "offers": items,
        "comparison_summary": {
            "lowest_apr_offer_id": lowest_apr["offer_id"],
            "lowest_emi_offer_id": lowest_emi["offer_id"],
            "highest_net_disbursement_offer_id": highest_net["offer_id"],
        },
    }
