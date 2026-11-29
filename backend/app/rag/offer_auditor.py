from __future__ import annotations

import json
from typing import Any

from app.rag.config import DEMO_DATA_DIR
from app.rag.rbi_rules import RBI_REGULATORY_RULES, evaluate_prepayment_rule_applicability
from app.rag.synthetic_offers import (
    SIMULATED_KFS_LABEL,
    calculate_apr_pct,
    calculate_monthly_emi,
)


def load_synthetic_offers() -> dict[str, dict[str, Any]]:
    path = DEMO_DATA_DIR / "lender_offers.json"
    if not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    return {o["offer_id"]: o for o in data.get("offers", [])}


def audit_offer(offer_id: str, retriever=None) -> dict[str, Any]:
    """Run deterministic 7-check Offer Auditor and attach RAG regulatory/KFS evidence."""
    offers = load_synthetic_offers()
    if offer_id not in offers:
        raise KeyError(f"Unknown offer_id: {offer_id}")
    offer = offers[offer_id]

    p = float(offer["sanctioned_amount"])
    r = float(offer["interest_rate"])
    t = int(offer["tenure_months"])
    proc_fee = float(offer["processing_fee"])
    tax = float(offer["applicable_tax"])
    other = float(offer["other_upfront_charges"])
    displayed_net = float(offer["net_disbursement"])
    displayed_emi = float(offer["EMI"])
    displayed_apr = float(offer["APR"])
    displayed_total = float(offer["total_repayment"])
    foreclosure_pct = float(offer["foreclosure_charge_pct"])

    checks: list[dict[str, Any]] = []

    # CHECK 1 — NET DISBURSEMENT
    expected_net = round(p - (proc_fee + tax + other), 2)
    net_diff = abs(expected_net - displayed_net)
    checks.append({
        "check_id": "net_disbursement_check",
        "severity": "warning" if net_diff > 1.0 else "information",
        "status": "discrepancy" if net_diff > 1.0 else "verified",
        "finding": (
            f"Sanctioned Rs. {p:,.2f} minus upfront deductions Rs. {proc_fee + tax + other:,.2f} "
            f"(Processing fee Rs. {proc_fee:,.2f} + GST Rs. {tax:,.2f} + Other Rs. {other:,.2f}) "
            f"= Net disbursement Rs. {expected_net:,.2f}."
        ),
        "applicability_conditions": [
            f"Sanctioned Amount: Rs. {p:,.2f}",
            f"Upfront Deductions: Rs. {proc_fee + tax + other:,.2f}",
            f"Net Disbursement: Rs. {displayed_net:,.2f}",
        ],
        "evidence": [{"source_name": offer["pdf_filename"], "page_number": 1, "section": "Disbursement, Fees, Taxes and APR Computation"}],
        "explanation": (
            f"You receive Rs. {displayed_net:,.2f} in hand ({round((displayed_net/p)*100, 1)}% of sanctioned amount) "
            f"because Rs. {proc_fee + tax + other:,.2f} is deducted upfront."
        ),
    })

    # CHECK 2 — APR ACCURACY
    calc_emi = calculate_monthly_emi(p, r, t)
    calc_apr = calculate_apr_pct(expected_net, calc_emi, t)
    apr_diff = abs(calc_apr - displayed_apr)
    apr_spread = round(calc_apr - r, 2)
    checks.append({
        "check_id": "apr_accuracy_check",
        "severity": "warning" if apr_diff > 0.25 else ("review" if apr_spread >= 3.0 else "information"),
        "status": "discrepancy" if apr_diff > 0.25 else ("high_fee_spread" if apr_spread >= 3.0 else "verified"),
        "finding": (
            f"Displayed APR is {displayed_apr}% vs nominal interest rate {r}% (IRR-verified APR: {calc_apr}%, "
            f"spread: +{apr_spread}%)."
        ),
        "applicability_conditions": [
            f"Nominal Rate: {r}% p.a.",
            f"IRR-Calculated APR: {calc_apr}%",
            f"Displayed APR: {displayed_apr}%",
        ],
        "evidence": [
            {"source_name": offer["pdf_filename"], "page_number": 1, "section": "Disbursement, Fees, Taxes and APR Computation"},
            {"source_name": "rbi_kfs_circular_2024_04_15.pdf", "page_number": 1, "section": "APR & KFS Disclosure"},
        ],
        "explanation": (
            "APR being higher than the nominal interest rate is normal because APR includes upfront fees. "
            + (
                f"However, here the {apr_spread}% gap between {r}% headline rate and {calc_apr}% APR is steep due to "
                f"{offer['processing_fee_pct']}% processing fee + Rs. {other:,.0f} other charges over {t} months."
                if apr_spread >= 3.0
                else "The displayed APR matches the deterministic IRR calculation over your net cash flows."
            )
        ),
    })

    # CHECK 3 — TOTAL REPAYMENT
    expected_total = round(calc_emi * t, 2)
    total_interest = round(expected_total - p, 2)
    checks.append({
        "check_id": "total_repayment_check",
        "severity": "warning" if abs(expected_total - displayed_total) > 5.0 else "information",
        "status": "discrepancy" if abs(expected_total - displayed_total) > 5.0 else "verified",
        "finding": (
            f"{t} EMIs of Rs. {calc_emi:,.2f} = Total repayment Rs. {expected_total:,.2f} "
            f"(Total interest: Rs. {total_interest:,.2f})."
        ),
        "applicability_conditions": [f"EMI: Rs. {calc_emi:,.2f}", f"Tenure: {t} months"],
        "evidence": [{"source_name": offer["pdf_filename"], "page_number": 1, "section": "Loan Summary"}],
        "explanation": f"Over {t} months, you will pay Rs. {total_interest:,.2f} in interest on top of the Rs. {p:,.2f} principal.",
    })

    # CHECK 4 — FEE BURDEN
    fee_pct_of_sanction = round(((proc_fee + tax + other) / p) * 100.0, 2)
    checks.append({
        "check_id": "fee_burden_check",
        "severity": "warning" if fee_pct_of_sanction >= 4.0 else "information",
        "status": "high_upfront_cost" if fee_pct_of_sanction >= 4.0 else "acceptable",
        "finding": f"Total upfront charges are {fee_pct_of_sanction}% of sanctioned amount (Rs. {proc_fee + tax + other:,.2f}).",
        "applicability_conditions": [f"Processing fee: {offer['processing_fee_pct']}%", f"GST: Rs. {tax:,.2f}", f"Other: Rs. {other:,.2f}"],
        "evidence": [{"source_name": offer["pdf_filename"], "page_number": 1, "section": "Disbursement, Fees, Taxes and APR Computation"}],
        "explanation": (
            f"Upfront deductions take {fee_pct_of_sanction}% off your sanctioned loan before disbursement."
        ),
    })

    # CHECK 5 — TENURE TRADE-OFF
    is_long_tenure = t >= 24
    checks.append({
        "check_id": "tenure_tradeoff_check",
        "severity": "review" if is_long_tenure else "information",
        "status": "longer_tenure_higher_interest" if is_long_tenure else "standard_tenure",
        "finding": f"Tenure is {t} months with EMI Rs. {calc_emi:,.2f} and total interest Rs. {total_interest:,.2f}.",
        "applicability_conditions": [f"Tenure: {t} months", f"Total Interest: Rs. {total_interest:,.2f}"],
        "evidence": [{"source_name": offer["pdf_filename"], "page_number": 1, "section": "Loan Summary"}],
        "explanation": (
            f"A {t}-month tenure lowers your monthly EMI to Rs. {calc_emi:,.2f}, but increases total interest cost to Rs. {total_interest:,.2f}."
            if is_long_tenure
            else f"Shorter {t}-month tenure keeps total interest lower (Rs. {total_interest:,.2f}) with a higher monthly EMI."
        ),
    })

    # CHECK 6 — PENAL CHARGES
    compounds = bool(offer.get("penal_compounds_interest"))
    on_total = bool(offer.get("penal_on_total_outstanding"))
    penal_rule = next(r for r in RBI_REGULATORY_RULES if r.rule_id == "RBI_PENAL_001")
    checks.append({
        "check_id": "penal_charge_check",
        "severity": "potential_regulatory_mismatch" if (compounds or on_total) else "information",
        "status": "potential_mismatch" if (compounds or on_total) else "compliant_disclosed",
        "finding": offer["penal_charge_structure"],
        "applicability_conditions": [
            f"Compounds interest: {compounds}",
            f"Charged on total outstanding instead of defaulted amount: {on_total}",
        ],
        "evidence": [
            {"source_name": offer["pdf_filename"], "page_number": 1, "section": "Penal Charges"},
            {"source_name": penal_rule.source_document, "page_number": penal_rule.source_page, "section": penal_rule.paragraph_number},
        ],
        "explanation": (
            "Potential regulatory mismatch: RBI NBFC Responsible Business Conduct Directions prohibit levying "
            "penal charges as 'penal interest' added to the interest rate, prohibit capitalising/compounding "
            "penal charges, and require penal charges to apply only on the amount in default—not total outstanding."
            if (compounds or on_total)
            else "Penal charges are disclosed as non-compounded charges on the defaulted instalment only."
        ),
    })

    # CHECK 7 — FORECLOSURE AND PREPAYMENT
    prepay_eval = evaluate_prepayment_rule_applicability(
        regulated_entity_category=offer["regulated_entity_category"],
        interest_rate_type=offer["interest_rate_type"],
        loan_purpose=offer["loan_purpose"],
        borrower_category=offer["borrower_category"],
        sanction_date=offer["sanction_date"],
        foreclosure_charge_pct=foreclosure_pct,
    )
    checks.append({
        "check_id": "prepayment_rule_check",
        "severity": prepay_eval["severity"],
        "status": prepay_eval["status"],
        "finding": f"Disclosed foreclosure charge: {foreclosure_pct}%. {offer['foreclosure_conditions']}",
        "applicability_conditions": prepay_eval["conditions"],
        "evidence": [
            {"source_name": offer["pdf_filename"], "page_number": 1, "section": "Foreclosure and Prepayment Conditions"},
            {
                "source_name": prepay_eval["rule"]["source_document"],
                "page_number": prepay_eval["rule"]["source_page"],
                "section": prepay_eval["rule"]["paragraph_number"],
            },
        ],
        "explanation": prepay_eval["summary"],
    })

    # Optional RAG enrichment for regulatory context
    rag_supporting_clauses = []
    if retriever is not None:
        r_res = retriever.retrieve(
            "RBI penal charges capitalisation floating rate prepayment charges cooling off KFS",
            mode="hybrid",
            top_k=3,
            collections=["regulatory_knowledge"],
        )
        rag_supporting_clauses = [
            {
                "source_name": c["metadata"].get("source_name"),
                "page_number": c["metadata"].get("page_number"),
                "section": c["metadata"].get("section"),
                "excerpt": c["text"][:280],
            }
            for c in r_res.get("chunks", [])
        ]

    flagged = [c for c in checks if c["severity"] in ("warning", "potential_regulatory_mismatch", "review")]
    return {
        "disclaimer": SIMULATED_KFS_LABEL,
        "offer_id": offer_id,
        "lender_name": offer["lender_name"],
        "overall_status": (
            "potential_regulatory_mismatch"
            if any(c["severity"] == "potential_regulatory_mismatch" for c in checks)
            else ("review_recommended" if flagged else "clean")
        ),
        "flagged_count": len(flagged),
        "checks": checks,
        "rag_supporting_clauses": rag_supporting_clauses,
    }
