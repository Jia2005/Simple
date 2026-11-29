from __future__ import annotations

from typing import Any

from app.rag.offer_auditor import load_synthetic_offers
from app.rag.synthetic_offers import (
    GST_RATE,
    SIMULATED_KFS_LABEL,
    calculate_apr_pct,
    calculate_monthly_emi,
    generate_amortisation_schedule,
)


def simulate_repayment_scenario(
    offer_id: str,
    scenario_type: str,
    new_principal: float | None = None,
    new_tenure_months: int | None = None,
    foreclose_after_month: int | None = None,
    missed_emi_count: int = 1,
) -> dict[str, Any]:
    """Deterministic What-If simulator supporting loan amount, tenure, early repayment, and missed EMI."""
    offers = load_synthetic_offers()
    if offer_id not in offers:
        raise KeyError(f"Unknown offer_id: {offer_id}")
    offer = offers[offer_id]

    p = float(offer["sanctioned_amount"])
    r = float(offer["interest_rate"])
    t = int(offer["tenure_months"])
    base_emi = float(offer["EMI"])
    base_apr = float(offer["APR"])
    base_total_interest = float(offer["total_interest"])
    base_total_rep = float(offer["total_repayment"])

    if scenario_type in ("tenure_change", "amount_change"):
        target_p = float(new_principal or p)
        target_t = int(new_tenure_months or (t + 12 if scenario_type == "tenure_change" else t))
        new_emi = calculate_monthly_emi(target_p, r, target_t)
        new_total_rep = round(new_emi * target_t, 2)
        new_total_int = round(new_total_rep - target_p, 2)
        proc_fee = round(target_p * (float(offer["processing_fee_pct"]) / 100.0), 2)
        other_upfront = float(offer.get("other_upfront_charges", 0.0))
        tax = round((proc_fee + other_upfront) * GST_RATE, 2)
        net_disb = round(target_p - (proc_fee + other_upfront + tax), 2)
        new_apr = calculate_apr_pct(net_disb, new_emi, target_t)
        delta_int = round(new_total_int - base_total_interest, 2)

        return {
            "disclaimer": SIMULATED_KFS_LABEL,
            "scenario_type": scenario_type,
            "offer_id": offer_id,
            "lender_name": offer["lender_name"],
            "baseline": {
                "sanctioned_amount": p,
                "tenure_months": t,
                "emi": base_emi,
                "apr_pct": base_apr,
                "total_interest": base_total_interest,
                "total_repayment": base_total_rep,
            },
            "simulated": {
                "sanctioned_amount": target_p,
                "tenure_months": target_t,
                "emi": new_emi,
                "apr_pct": new_apr,
                "net_disbursement": net_disb,
                "total_interest": new_total_int,
                "total_repayment": new_total_rep,
            },
            "interest_difference": delta_int,
            "explanation": (
                f"With Rs. {target_p:,.2f} over {target_t} months, monthly EMI is Rs. {new_emi:,.2f}, "
                f"APR is {new_apr}%, total interest is Rs. {new_total_int:,.2f}, and total repayment is "
                f"Rs. {new_total_rep:,.2f} (simulated projection)."
            ),
        }

    if scenario_type == "early_repayment":
        m = int(foreclose_after_month or max(1, t // 2))
        m = max(1, min(m, t - 1))
        sched = generate_amortisation_schedule(p, r, t, base_emi)
        paid_interest = round(sum(row["interest"] for row in sched[:m]), 2)
        remaining_principal = float(sched[m - 1]["closing_balance"])
        foreclosure_pct = float(offer["foreclosure_charge_pct"])
        foreclosure_fee = round(remaining_principal * (foreclosure_pct / 100.0), 2)
        remaining_scheduled_interest = round(base_total_interest - paid_interest, 2)
        net_savings = round(remaining_scheduled_interest - foreclosure_fee, 2)
        total_cost_if_foreclosed = round(p + paid_interest + foreclosure_fee, 2)
        return {
            "disclaimer": SIMULATED_KFS_LABEL,
            "scenario_type": "early_repayment",
            "offer_id": offer_id,
            "lender_name": offer["lender_name"],
            "foreclose_after_month": m,
            "remaining_principal": remaining_principal,
            "interest_paid_so_far": paid_interest,
            "remaining_interest_avoided": remaining_scheduled_interest,
            "disclosed_foreclosure_charge_pct": foreclosure_pct,
            "estimated_foreclosure_fee": foreclosure_fee,
            "net_interest_savings": net_savings,
            "total_borrowing_cost": total_cost_if_foreclosed,
            "explanation": (
                f"Foreclosing after month {m} avoids Rs. {remaining_scheduled_interest:,.2f} in future interest, "
                f"with an estimated {foreclosure_pct}% foreclosure fee of Rs. {foreclosure_fee:,.2f} "
                f"(net savings: Rs. {net_savings:,.2f}; total repayment: Rs. {total_cost_if_foreclosed:,.2f}, simulated projection)."
            ),
        }

    if scenario_type == "missed_emi":
        missed = max(1, int(missed_emi_count))
        if "500" in offer["penal_charge_structure"]:
            est_penal = round(500.0 * 1.18 * missed, 2)
        elif offer.get("penal_on_total_outstanding"):
            est_penal = round((p * 0.03) * missed, 2)
        else:
            est_penal = round((base_emi * 0.02) * missed, 2)
        return {
            "disclaimer": SIMULATED_KFS_LABEL,
            "scenario_type": "missed_emi",
            "offer_id": offer_id,
            "lender_name": offer["lender_name"],
            "missed_emi_count": missed,
            "overdue_emi_amount": round(base_emi * missed, 2),
            "estimated_penal_charge": est_penal,
            "total_borrowing_cost": round(base_total_rep + est_penal, 2),
            "penal_clause": offer["penal_charge_structure"],
            "explanation": (
                f"Missing {missed} EMI(s) leaves Rs. {base_emi * missed:,.2f} overdue, plus an estimated "
                f"Rs. {est_penal:,.2f} in penal/bounce charges under this offer's clause."
            ),
        }

    raise ValueError(f"Unsupported scenario_type: {scenario_type}")
