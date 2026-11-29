from __future__ import annotations

from typing import Any

SIMULATED_PROVIDER_LABEL = "SIMULATED PROVIDER DATA — NOT LIVE CIBIL / AA / LENDER RECORDS"

MONTHS = ["June", "July", "August", "September", "October", "November"]


def _build_monthly_txns(
    month: str,
    month_idx: int,
    income_items: list[dict[str, Any]],
    essential_rent: float,
    essential_grocery: float,
    essential_util: float,
    emis: list[tuple[str, str, float]],
    extra_medical: float = 0.0,
    internal_transfer: float = 0.0,
    refund_amt: float = 0.0,
    loan_disbursal: float = 0.0,
    unexplained_credit: float = 0.0,
) -> list[dict[str, Any]]:
    m_num = f"2026-{6 + month_idx:02d}"
    txns: list[dict[str, Any]] = []
    tid = 1

    for inc in income_items:
        txns.append({
            "txn_id": f"{month[:3].lower()}_{tid}",
            "date": f"{m_num}-05",
            "month": month,
            "type": "CREDIT",
            "amount": float(inc["amount"]),
            "description": inc["description"],
            "category": inc["category"],
            "verified_source": inc.get("verified_source", "account_aggregator_sim"),
        })
        tid += 1

    # Essential expenses
    for desc, cat, amt, day in [
        ("House Rent UPI Transfer", "essential_rent", essential_rent, "06"),
        ("Kirana & Groceries UPI", "essential_grocery", essential_grocery, "12"),
        ("Electricity & Mobile Utility Bill", "essential_utilities", essential_util, "15"),
    ]:
        if amt > 0:
            txns.append({
                "txn_id": f"{month[:3].lower()}_{tid}",
                "date": f"{m_num}-{day}",
                "month": month,
                "type": "DEBIT",
                "amount": float(amt),
                "description": desc,
                "category": cat,
                "verified_source": "account_aggregator_sim",
            })
            tid += 1

    # Existing EMI auto-debits (reconciled against loan statements)
    for loan_id, lender_name, emi_amt in emis:
        txns.append({
            "txn_id": f"{month[:3].lower()}_{tid}",
            "date": f"{m_num}-10",
            "month": month,
            "type": "DEBIT",
            "amount": float(emi_amt),
            "description": f"NACH EMI DEBIT - {lender_name} ({loan_id})",
            "category": "emi_repayment",
            "linked_loan_id": loan_id,
            "verified_source": "account_aggregator_sim",
        })
        tid += 1

    if extra_medical > 0:
        txns.append({
            "txn_id": f"{month[:3].lower()}_{tid}",
            "date": f"{m_num}-19",
            "month": month,
            "type": "DEBIT",
            "amount": float(extra_medical),
            "description": "Clinic & Pharmacy Medical Expense UPI",
            "category": "medical_expense",
            "verified_source": "account_aggregator_sim",
        })
        tid += 1

    # Non-income credits (MUST be excluded from earned income by Digital Twin)
    if internal_transfer > 0:
        txns.append({
            "txn_id": f"{month[:3].lower()}_{tid}",
            "date": f"{m_num}-21",
            "month": month,
            "type": "CREDIT",
            "amount": float(internal_transfer),
            "description": "SELF TRANSFER FROM SAVINGS A/C",
            "category": "internal_transfer",
            "verified_source": "account_aggregator_sim",
        })
        tid += 1

    if refund_amt > 0:
        txns.append({
            "txn_id": f"{month[:3].lower()}_{tid}",
            "date": f"{m_num}-22",
            "month": month,
            "type": "CREDIT",
            "amount": float(refund_amt),
            "description": "Merchant Order Refund Reversal",
            "category": "refund",
            "verified_source": "account_aggregator_sim",
        })
        tid += 1

    if loan_disbursal > 0:
        txns.append({
            "txn_id": f"{month[:3].lower()}_{tid}",
            "date": f"{m_num}-03",
            "month": month,
            "type": "CREDIT",
            "amount": float(loan_disbursal),
            "description": "LOAN DISBURSAL CREDIT - DEMO MICROFIN",
            "category": "loan_disbursement",
            "verified_source": "account_aggregator_sim",
        })
        tid += 1

    if unexplained_credit > 0:
        txns.append({
            "txn_id": f"{month[:3].lower()}_{tid}",
            "date": f"{m_num}-24",
            "month": month,
            "type": "CREDIT",
            "amount": float(unexplained_credit),
            "description": "UPI/MISC CREDIT - UNCLASSIFIED",
            "category": "unexplained_credit",
            "verified_source": "account_aggregator_sim",
        })
        tid += 1

    return txns


def _build_ramesh() -> dict[str, Any]:
    txns: list[dict[str, Any]] = []
    emis = [("LN-RAM-A", "Demo FinServe A", 6000.0), ("LN-RAM-B", "Demo Credit B", 4000.0)]
    for idx, m in enumerate(MONTHS):
        txns.extend(
            _build_monthly_txns(
                month=m,
                month_idx=idx,
                income_items=[{"amount": 25000.0, "description": "SALARY CREDIT - SHRI GANESH TEXTILE WORKS", "category": "salary_credit"}],
                essential_rent=6500.0,
                essential_grocery=5500.0,
                essential_util=2000.0,
                emis=emis,
                internal_transfer=2000.0 if idx == 2 else 0.0,
                refund_amt=450.0 if idx == 4 else 0.0,
            )
        )

    return {
        "customer_id": "cust_ramesh",
        "name": "Ramesh",
        "occupation": "Factory worker",
        "income_pattern": "salaried",
        "requested_loan_amount": 20000.0,
        "requested_tenure_months": 12,
        "default_reason": "Financial emergency and existing repayment pressure",
        "self_reported_cash_income": 0.0,
        "bureau_report": {
            "disclaimer": SIMULATED_PROVIDER_LABEL,
            "reporting_date": "2026-11-25",
            "accounts": [
                {"account_id": "LN-RAM-A", "lender_name": "Demo FinServe A", "loan_type": "Personal Loan", "status": "Active", "bureau_outstanding": 66500.0, "emi": 6000.0, "overdue_amount": 0.0, "dpd_history": "000/000/000/000/000/000"},
                {"account_id": "LN-RAM-B", "lender_name": "Demo Credit B", "loan_type": "Consumer Durable / Personal Loan", "status": "Active", "bureau_outstanding": 45500.0, "emi": 4000.0, "overdue_amount": 0.0, "dpd_history": "000/000/000/000/000/000"},
            ],
        },
        "lender_statements": [
            {"loan_id": "LN-RAM-A", "lender_name": "Demo FinServe A", "originated_via_paytm": True, "outstanding_principal": 62000.0, "closure_quotation": 64000.0, "remaining_tenure_months": 12, "interest_rate_pct": 18.0, "emi": 6000.0, "foreclosure_charge_pct": 3.0, "quote_valid_until": "2026-12-05"},
            {"loan_id": "LN-RAM-B", "lender_name": "Demo Credit B", "originated_via_paytm": False, "outstanding_principal": 42500.0, "closure_quotation": 44000.0, "remaining_tenure_months": 12, "interest_rate_pct": 19.0, "emi": 4000.0, "foreclosure_charge_pct": 3.5, "quote_valid_until": "2026-12-05"},
        ],
        "bank_transactions": txns,
    }


def _build_imran() -> dict[str, Any]:
    monthly_gig = [18000.0, 42000.0, 24000.0, 38000.0, 16000.0, 42000.0]
    txns: list[dict[str, Any]] = []
    emis = [("LN-IMR-1", "Demo Mobility Finance", 4000.0)]
    for idx, (m, inc) in enumerate(zip(MONTHS, monthly_gig)):
        txns.extend(
            _build_monthly_txns(
                month=m,
                month_idx=idx,
                income_items=[
                    {"amount": round(inc * 0.65, 2), "description": "ZOMATO / SWIGGY WEEKLY PAYOUT", "category": "gig_payout"},
                    {"amount": round(inc * 0.35, 2), "description": "BLINKIT DELIVERY PARTNER SETTLEMENT", "category": "gig_payout"},
                ],
                essential_rent=5500.0,
                essential_grocery=4500.0,
                essential_util=2000.0,
                emis=emis,
                extra_medical=3500.0 if idx == 4 else 0.0,
                internal_transfer=3000.0 if idx == 1 else 0.0,
                refund_amt=600.0 if idx == 3 else 0.0,
            )
        )

    return {
        "customer_id": "cust_imran",
        "name": "Imran",
        "occupation": "Delivery partner",
        "income_pattern": "variable_gig",
        "requested_loan_amount": 50000.0,
        "requested_tenure_months": 12,
        "default_reason": "Medical emergency and temporary income pressure",
        "self_reported_cash_income": 0.0,
        "bureau_report": {
            "disclaimer": SIMULATED_PROVIDER_LABEL,
            "reporting_date": "2026-11-25",
            "accounts": [
                {"account_id": "LN-IMR-1", "lender_name": "Demo Mobility Finance", "loan_type": "Personal Loan", "status": "Active", "bureau_outstanding": 36200.0, "emi": 4000.0, "overdue_amount": 0.0, "dpd_history": "000/000/000/000/000/000"},
            ],
        },
        "lender_statements": [
            {"loan_id": "LN-IMR-1", "lender_name": "Demo Mobility Finance", "originated_via_paytm": True, "outstanding_principal": 34000.0, "closure_quotation": 35200.0, "remaining_tenure_months": 10, "interest_rate_pct": 17.5, "emi": 4000.0, "foreclosure_charge_pct": 3.5, "quote_valid_until": "2026-12-05"},
        ],
        "bank_transactions": txns,
    }


def _build_sunita() -> dict[str, Any]:
    monthly_bank = [9000.0, 14000.0, 7500.0, 12500.0, 8000.0, 15000.0]
    txns: list[dict[str, Any]] = []
    emis = [("LN-SUN-1", "Demo MicroCredit", 2500.0), ("LN-SUN-2", "Demo Mahila Fin", 1800.0)]
    for idx, (m, inc) in enumerate(zip(MONTHS, monthly_bank)):
        txns.extend(
            _build_monthly_txns(
                month=m,
                month_idx=idx,
                income_items=[
                    {"amount": round(inc * 0.7, 2), "description": "UPI TAILORING CUSTOMER RECEIPT", "category": "irregular_bank_income"},
                    {"amount": round(inc * 0.3, 2), "description": "CASH DEPOSIT AT ATM - TAILORING", "category": "cash_deposit_documented"},
                ],
                essential_rent=4000.0,
                essential_grocery=4000.0,
                essential_util=1500.0,
                emis=emis,
                loan_disbursal=10000.0 if idx == 0 else 0.0,
                unexplained_credit=2500.0 if idx in (2, 4) else 0.0,
            )
        )

    return {
        "customer_id": "cust_sunita",
        "name": "Sunita",
        "occupation": "Independent tailor",
        "income_pattern": "cash_heavy_irregular",
        "requested_loan_amount": 25000.0,
        "requested_tenure_months": 12,
        "default_reason": "Sewing machine repair and household expenses",
        "self_reported_cash_income": 7000.0,  # Undocumented cash earnings reported by customer
        "bureau_report": {
            "disclaimer": SIMULATED_PROVIDER_LABEL,
            "reporting_date": "2026-11-25",
            "accounts": [
                {"account_id": "LN-SUN-1", "lender_name": "Demo MicroCredit", "loan_type": "Micro Personal Loan", "status": "Active", "bureau_outstanding": 19500.0, "emi": 2500.0, "overdue_amount": 0.0, "dpd_history": "000/000/000/000/000/000"},
                {"account_id": "LN-SUN-2", "lender_name": "Demo Mahila Fin", "loan_type": "Micro Personal Loan", "status": "Active", "bureau_outstanding": 11200.0, "emi": 1800.0, "overdue_amount": 0.0, "dpd_history": "000/000/000/000/000/000"},
            ],
        },
        "lender_statements": [
            {"loan_id": "LN-SUN-1", "lender_name": "Demo MicroCredit", "originated_via_paytm": True, "outstanding_principal": 18200.0, "closure_quotation": 18800.0, "remaining_tenure_months": 8, "interest_rate_pct": 21.0, "emi": 2500.0, "foreclosure_charge_pct": 3.0, "quote_valid_until": "2026-12-05"},
            {"loan_id": "LN-SUN-2", "lender_name": "Demo Mahila Fin", "originated_via_paytm": False, "outstanding_principal": 10500.0, "closure_quotation": 10900.0, "remaining_tenure_months": 7, "interest_rate_pct": 22.0, "emi": 1800.0, "foreclosure_charge_pct": 3.5, "quote_valid_until": "2026-12-05"},
        ],
        "bank_transactions": txns,
    }


DEMO_CUSTOMERS: dict[str, dict[str, Any]] = {
    "cust_imran": _build_imran(),
    "cust_ramesh": _build_ramesh(),
    "cust_sunita": _build_sunita(),
}
