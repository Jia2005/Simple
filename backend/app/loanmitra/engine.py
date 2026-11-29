from __future__ import annotations

import statistics
from typing import Any

from app.loanmitra.fixtures import MONTHS, SIMULATED_PROVIDER_LABEL
from app.rag.synthetic_offers import GST_RATE, calculate_apr_pct, calculate_monthly_emi

EARNED_INCOME_CATS = {
    "salary_credit",
    "gig_payout",
    "irregular_bank_income",
    "cash_deposit_documented",
}
EXCLUDED_CREDIT_CATS = {
    "internal_transfer",
    "loan_disbursement",
    "refund",
    "unexplained_credit",
}
ESSENTIAL_EXPENSE_CATS = {
    "essential_rent",
    "essential_grocery",
    "essential_utilities",
}


def reconstruct_financial_profile(
    customer: dict[str, Any],
    context_overrides: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Reconstruct Financial Digital Twin from consented mock provider records."""
    ctx = context_overrides or {}
    txns = customer.get("bank_transactions", [])
    statements = customer.get("lender_statements", [])
    bureau = customer.get("bureau_report", {})

    # 1. Reconcile active loans (prefer lender_statements for closure quotes & exact EMI; avoid double-counting)
    stmt_by_id = {s["loan_id"]: s for s in statements}
    reconciled_loans: list[dict[str, Any]] = []
    for acc in bureau.get("accounts", []):
        lid = acc["account_id"]
        stmt = stmt_by_id.get(lid, {})
        emi_val = float(stmt.get("emi", acc.get("emi", 0.0)))
        # Verify EMI deductions seen in bank transactions for this loan_id
        bank_emi_txns = [
            t for t in txns
            if t.get("category") == "emi_repayment" and t.get("linked_loan_id") == lid
        ]
        reconciled_loans.append({
            "loan_id": lid,
            "lender_name": acc["lender_name"],
            "loan_type": acc["loan_type"],
            "status": acc["status"],
            "bureau_outstanding": float(acc["bureau_outstanding"]),
            "statement_principal": float(stmt.get("outstanding_principal", acc["bureau_outstanding"])),
            "closure_quotation": float(stmt.get("closure_quotation", acc["bureau_outstanding"])),
            "remaining_tenure_months": int(stmt.get("remaining_tenure_months", 12)),
            "interest_rate_pct": float(stmt.get("interest_rate_pct", 18.0)),
            "emi": emi_val,
            "foreclosure_charge_pct": float(stmt.get("foreclosure_charge_pct", 3.0)),
            "originated_via_paytm": bool(stmt.get("originated_via_paytm", False)),
            "reconciled_in_bank_txns": len(bank_emi_txns) > 0,
        })

    total_outstanding_debt = round(sum(l["statement_principal"] for l in reconciled_loans), 2)
    total_closure_quotation = round(sum(l["closure_quotation"] for l in reconciled_loans), 2)
    total_monthly_emi = round(sum(l["emi"] for l in reconciled_loans), 2)

    # 2. Classify 6-month transactions deterministically (exclude transfers, loan disbursals, refunds, unexplained)
    monthly_income_map: dict[str, float] = {m: 0.0 for m in MONTHS}
    monthly_essential_map: dict[str, float] = {m: 0.0 for m in MONTHS}
    excluded_credits: dict[str, float] = {
        "internal_transfer": 0.0,
        "loan_disbursement": 0.0,
        "refund": 0.0,
        "unexplained_credit": 0.0,
    }
    irregular_medical_total = 0.0

    for t in txns:
        m = t["month"]
        cat = t["category"]
        amt = float(t["amount"])
        if t["type"] == "CREDIT":
            if cat in EARNED_INCOME_CATS:
                monthly_income_map[m] = round(monthly_income_map.get(m, 0.0) + amt, 2)
            elif cat in EXCLUDED_CREDIT_CATS:
                excluded_credits[cat] = round(excluded_credits.get(cat, 0.0) + amt, 2)
        elif t["type"] == "DEBIT":
            if cat in ESSENTIAL_EXPENSE_CATS:
                monthly_essential_map[m] = round(monthly_essential_map.get(m, 0.0) + amt, 2)
            elif cat == "medical_expense":
                irregular_medical_total += amt
            # Note: emi_repayment debits are NOT added to essential_expenses (avoid double counting)

    income_series = [{"month": m, "documented_income": monthly_income_map[m]} for m in MONTHS]
    incomes = [monthly_income_map[m] for m in MONTHS]
    essentials = [monthly_essential_map[m] for m in MONTHS]

    avg_income = round(statistics.mean(incomes), 2)
    median_income = round(statistics.median(incomes), 2)
    lowest_income = round(min(incomes), 2)
    highest_income = round(max(incomes), 2)
    income_std = round(statistics.pstdev(incomes), 2)
    variability_pct = round((income_std / avg_income) * 100.0, 1) if avg_income > 0 else 0.0

    avg_essential = round(statistics.mean(essentials), 2)
    self_reported_cash = float(ctx.get("self_reported_cash_income", customer.get("self_reported_cash_income", 0.0)))
    available_cash_flow = round(avg_income - avg_essential - total_monthly_emi, 2)
    emi_to_income_pct = round((total_monthly_emi / avg_income) * 100.0, 1) if avg_income > 0 else 0.0

    return {
        "disclaimer": SIMULATED_PROVIDER_LABEL,
        "customer_id": customer["customer_id"],
        "name": customer["name"],
        "occupation": customer["occupation"],
        "income_pattern": customer["income_pattern"],
        "active_loans_count": len(reconciled_loans),
        "active_loans": reconciled_loans,
        "total_outstanding_debt": total_outstanding_debt,
        "total_closure_quotation": total_closure_quotation,
        "total_monthly_emi": total_monthly_emi,
        "monthly_income_history": income_series,
        "average_monthly_income": avg_income,
        "median_monthly_income": median_income,
        "lowest_observed_monthly_income": lowest_income,
        "highest_observed_monthly_income": highest_income,
        "income_variability_pct": variability_pct,
        "essential_monthly_expenses": avg_essential,
        "monthly_available_cash_flow": available_cash_flow,
        "emi_to_income_ratio_pct": emi_to_income_pct,
        "documented_vs_self_reported": {
            "documented_avg_monthly_income": avg_income,
            "self_reported_cash_income": self_reported_cash,
            "self_reported_verified": False,
        },
        "excluded_non_income_credits": excluded_credits,
        "irregular_medical_observed": round(irregular_medical_total, 2),
        "evidence_quality": (
            "partial_cash_heavy" if self_reported_cash > 0 or excluded_credits["unexplained_credit"] > 0 else "documented_bank_and_bureau"
        ),
    }


def simulate_strategies(
    customer: dict[str, Any],
    profile: dict[str, Any],
    new_loan_amount: float | None = None,
    new_tenure_months: int | None = None,
    new_interest_rate_pct: float = 18.0,
    income_drop_pct: float = 0.0,
    unexpected_expense: float = 0.0,
) -> dict[str, Any]:
    """Simulate Strategies A, B, C, D with 6-month variable-income stress replay."""
    req_amt = float(new_loan_amount if new_loan_amount is not None else customer["requested_loan_amount"])
    req_ten = int(new_tenure_months if new_tenure_months is not None else customer["requested_tenure_months"])
    existing_emi = float(profile["total_monthly_emi"])
    essential = float(profile["essential_monthly_expenses"])
    avg_inc = float(profile["average_monthly_income"]) * (1.0 - income_drop_pct / 100.0)
    loans = profile["active_loans"]
    max_rem_tenure = max((l["remaining_tenure_months"] for l in loans), default=0)
    total_existing_future = round(sum(l["emi"] * l["remaining_tenure_months"] for l in loans), 2)

    def replay_history(new_emi: float, replace_existing: bool = False) -> dict[str, Any]:
        monthly_rows = []
        deficits = 0
        worst_surplus = float("inf")
        total_surplus = 0.0
        for row in profile["monthly_income_history"]:
            inc = round(row["documented_income"] * (1.0 - income_drop_pct / 100.0), 2)
            obl_emi = new_emi if replace_existing else round(existing_emi + new_emi, 2)
            # Apply unexpected_expense in the stress month (e.g., October / lowest month or all? Apply once on worst month or per stress toggle)
            extra = float(unexpected_expense) if row["month"] == "October" else 0.0
            surplus = round(inc - essential - obl_emi - extra, 2)
            if surplus < 0:
                deficits += 1
            if surplus < worst_surplus:
                worst_surplus = surplus
            total_surplus += surplus
            monthly_rows.append({
                "month": row["month"],
                "income": inc,
                "essential_expenses": essential,
                "emi_obligations": obl_emi,
                "unexpected_expense": extra,
                "cash_remaining": surplus,
                "is_deficit": surplus < 0,
            })
        return {
            "monthly_replay": monthly_rows,
            "historical_deficit_months": deficits,
            "worst_monthly_deficit": round(worst_surplus, 2),
            "average_monthly_balance": round(total_surplus / max(len(monthly_rows), 1), 2),
        }

    # Strategy A — Continue existing loans
    stress_a = replay_history(0.0, replace_existing=False)
    strat_a = {
        "strategy_id": "A_continue_existing",
        "label": "Continue Existing Loans",
        "monthly_emi": existing_emi,
        "remaining_monthly_balance": round(avg_inc - essential - existing_emi, 2),
        "additional_cash_received": 0.0,
        "total_future_repayments": total_existing_future,
        "repayment_duration_months": max_rem_tenure,
        "upfront_charges": 0.0,
        "apr_pct": None,
        "historical_deficit_months": stress_a["historical_deficit_months"],
        "worst_monthly_deficit": stress_a["worst_monthly_deficit"],
        "monthly_replay": stress_a["monthly_replay"],
        "limitation": "Provides Rs. 0 additional emergency cash.",
    }

    # Strategy B — Take another personal loan
    add_emi = calculate_monthly_emi(req_amt, new_interest_rate_pct, req_ten)
    add_proc_fee = round(req_amt * 0.02, 2)
    add_gst = round(add_proc_fee * GST_RATE, 2)
    add_upfront = round(add_proc_fee + add_gst, 2)
    add_net = round(req_amt - add_upfront, 2)
    add_apr = calculate_apr_pct(add_net, add_emi, req_ten)
    combined_emi = round(existing_emi + add_emi, 2)
    total_future_b = round(total_existing_future + (add_emi * req_ten), 2)
    stress_b = replay_history(add_emi, replace_existing=False)

    strat_b = {
        "strategy_id": "B_additional_loan",
        "label": "Take Another Personal Loan",
        "requested_amount": req_amt,
        "additional_emi": add_emi,
        "monthly_emi": combined_emi,
        "remaining_monthly_balance": round(avg_inc - essential - combined_emi, 2),
        "additional_cash_received": add_net,
        "total_future_repayments": total_future_b,
        "repayment_duration_months": max(max_rem_tenure, req_ten),
        "upfront_charges": add_upfront,
        "apr_pct": add_apr,
        "historical_deficit_months": stress_b["historical_deficit_months"],
        "worst_monthly_deficit": stress_b["worst_monthly_deficit"],
        "monthly_replay": stress_b["monthly_replay"],
    }

    # Strategy C — Hypothetical Debt Consolidation
    closure_total = float(profile["total_closure_quotation"])
    consol_upfront = 2000.0
    consol_sanctioned = round(closure_total + req_amt + consol_upfront, 2)
    consol_tenure = 24
    consol_emi = calculate_monthly_emi(consol_sanctioned, new_interest_rate_pct, consol_tenure)
    consol_total_rep = round(consol_emi * consol_tenure, 2)
    consol_apr = calculate_apr_pct(consol_sanctioned - consol_upfront, consol_emi, consol_tenure)
    stress_c = replay_history(consol_emi, replace_existing=True)

    strat_c = {
        "strategy_id": "C_hypothetical_consolidation",
        "label": "Hypothetical Consolidation",
        "is_hypothetical": True,
        "note": "Hypothetical scenario requiring lender approval. Lower EMI does not necessarily mean lower borrowing cost.",
        "existing_closure_costs": closure_total,
        "hypothetical_sanctioned_amount": consol_sanctioned,
        "monthly_emi": consol_emi,
        "monthly_repayment_relief": round(combined_emi - consol_emi, 2),
        "remaining_monthly_balance": round(avg_inc - essential - consol_emi, 2),
        "additional_cash_received": req_amt,
        "total_future_repayments": consol_total_rep,
        "additional_total_borrowing_cost": round(consol_total_rep - total_existing_future - req_amt, 2),
        "repayment_duration_months": consol_tenure,
        "upfront_charges": consol_upfront,
        "apr_pct": consol_apr,
        "historical_deficit_months": stress_c["historical_deficit_months"],
        "worst_monthly_deficit": stress_c["worst_monthly_deficit"],
        "monthly_replay": stress_c["monthly_replay"],
    }

    # Strategy D — Request Lender Assistance
    strat_d = {
        "strategy_id": "D_lender_assistance",
        "label": "Request Lender Assistance",
        "monthly_emi": existing_emi,
        "remaining_monthly_balance": round(avg_inc - essential - existing_emi, 2),
        "additional_cash_received": 0.0,
        "recommended_steps": [
            "Contact your existing lender's customer support / grievance desk for current foreclosure quotation or hardship options.",
            "Do not assume EMI rescheduling or restructuring is guaranteed—confirm directly with the regulated lender.",
        ],
    }

    return {
        "disclaimer": "SIMULATED PROJECTIONS — NOT A LOAN OFFER OR APPROVAL GUARANTEE",
        "customer_id": customer["customer_id"],
        "stress_parameters": {
            "new_loan_amount": req_amt,
            "new_tenure_months": req_ten,
            "interest_rate_pct": new_interest_rate_pct,
            "income_drop_pct": income_drop_pct,
            "unexpected_expense": unexpected_expense,
        },
        "strategies": {
            "continue_existing": strat_a,
            "additional_loan": strat_b,
            "consolidation": strat_c,
            "lender_assistance": strat_d,
        },
    }


def detect_debt_pressure(
    customer: dict[str, Any],
    profile: dict[str, Any],
    sim_result: dict[str, Any],
    context_overrides: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """Transparent, explainable Debt Trap Detection Engine (never invents credit scores)."""
    ctx = context_overrides or {}
    findings: list[dict[str, Any]] = []
    strat_b = sim_result["strategies"]["additional_loan"]
    avg_inc = profile["average_monthly_income"]
    low_inc = profile["lowest_observed_monthly_income"]
    avail = profile["monthly_available_cash_flow"]
    emi_ratio = profile["emi_to_income_ratio_pct"]

    if avail <= 1500.0:
        findings.append({
            "finding_id": "thin_monthly_buffer",
            "severity": "high" if avail <= 1000.0 else "warning",
            "title": "Very Thin Monthly Cash-Flow Buffer",
            "supporting_evidence": f"Avg income Rs. {avg_inc:,.0f} - Essential expenses Rs. {profile['essential_monthly_expenses']:,.0f} - Existing EMIs Rs. {profile['total_monthly_emi']:,.0f} = Rs. {avail:,.0f}/month.",
            "explanation": f"Only Rs. {avail:,.0f} remains each month before unexpected expenses. Additional borrowing would push your monthly budget into a deficit (Rs. {strat_b['remaining_monthly_balance']:,.0f}/month).",
            "missing_information": "Whether upcoming emergency expenses are one-time or recurring.",
            "suggested_next_step": "Avoid adding a high-cost fixed EMI; compare Strategy A, C (hypothetical), and D (lender assistance).",
        })

    if profile["income_variability_pct"] >= 20.0:
        oct_row = next((r for r in strat_b["monthly_replay"] if r["is_deficit"]), None)
        deficit_months = strat_b["historical_deficit_months"]
        findings.append({
            "finding_id": "variable_income_mismatch",
            "severity": "high" if deficit_months > 0 else "warning",
            "title": "Variable Income vs Fixed EMI Vulnerability",
            "supporting_evidence": f"Avg income is Rs. {avg_inc:,.0f}, but lowest observed month fell to Rs. {low_inc:,.0f} (variability {profile['income_variability_pct']}%). Under Strategy B, {deficit_months} of 6 historical months show a deficit.",
            "explanation": (
                f"Your average monthly income is Rs. {avg_inc:,.0f}. However, your income fell to Rs. {low_inc:,.0f} "
                f"(e.g. {oct_row['month'] if oct_row else 'low month'}). With existing expenses and a proposed new EMI of "
                f"Rs. {strat_b['additional_emi']:,.0f}, your monthly budget would have been negative (worst: Rs. {strat_b['worst_monthly_deficit']:,.0f})."
            ),
            "missing_information": "Whether low-income months are seasonal or expected again.",
            "suggested_next_step": "Stress-test a smaller loan amount or longer tenure, or explore non-borrowing assistance.",
        })

    if emi_ratio >= 35.0:
        findings.append({
            "finding_id": "high_emi_burden",
            "severity": "warning",
            "title": "High Existing EMI-to-Income Ratio",
            "supporting_evidence": f"Existing EMIs (Rs. {profile['total_monthly_emi']:,.0f}) consume {emi_ratio}% of average documented income.",
            "explanation": "A large share of your monthly income is already committed to existing EMIs before household essentials.",
            "missing_information": "Exact current foreclosure quotes if considering consolidation.",
            "suggested_next_step": "Review remaining tenures of existing loans before taking new debt.",
        })

    if profile["documented_vs_self_reported"]["self_reported_cash_income"] > 0 or profile["excluded_non_income_credits"]["unexplained_credit"] > 0:
        findings.append({
            "finding_id": "incomplete_income_evidence",
            "severity": "info",
            "title": "Partially Documented / Unverified Cash Income",
            "supporting_evidence": f"Documented bank income avg Rs. {avg_inc:,.0f}/mo; self-reported cash income Rs. {profile['documented_vs_self_reported']['self_reported_cash_income']:,.0f}/mo (unverified); unexplained credits Rs. {profile['excluded_non_income_credits']['unexplained_credit']:,.0f} excluded.",
            "explanation": "Undocumented cash earnings are not treated as verified income, and unexplained credits/transfers are excluded. This creates assessment uncertainty—you are not penalised for incomplete records, and supporting receipts can be added.",
            "missing_information": "Supporting cash receipts or customer confirmation of recurring tailoring/business income.",
            "suggested_next_step": "Confirm recurring cash income or upload supporting records with a LoanMitra Partner.",
        })

    reason = str(ctx.get("reason", customer.get("default_reason", ""))).lower()
    if any(k in reason for k in ("repayment", "existing", "emi", "medical", "emergency")):
        findings.append({
            "finding_id": "debt_cycle_or_emergency_pressure",
            "severity": "warning",
            "title": "Borrowing Under Repayment / Emergency Pressure",
            "supporting_evidence": f"Stated need: {ctx.get('reason', customer.get('default_reason'))}.",
            "explanation": "Taking a new personal loan during active repayment or medical pressure can compound monthly obligations rather than resolve the underlying shortfall.",
            "missing_information": "Whether medical/emergency costs are covered by savings or employer/family support.",
            "suggested_next_step": "Review total borrowing cost across all strategies before accepting any loan.",
        })

    return findings
