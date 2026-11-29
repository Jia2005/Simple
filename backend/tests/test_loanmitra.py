from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi import HTTPException

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.loanmitra import (
    ConsentRequest,
    ContextRequest,
    ShareAssessmentRequest,
    SimulateLoanMitraRequest,
    get_debt_assessment,
    get_financial_profile,
    grant_simulated_consent,
    list_demo_customers,
    partner_dashboard,
    partner_share_assessment,
    post_simulate_strategies,
    update_customer_context,
)


def test_consent_required_and_session_isolation():
    # Before consent, accessing profile must raise 403
    with pytest.raises(HTTPException) as exc:
        get_financial_profile("cust_sunita")
    assert exc.value.status_code == 403

    # Grant consent for Imran only; Sunita must remain unconsented
    grant_simulated_consent(ConsentRequest(customer_id="cust_imran", initiated_by="customer"))
    with pytest.raises(HTTPException) as exc2:
        get_financial_profile("cust_sunita")
    assert exc2.value.status_code == 403


def test_ramesh_salaried_profile_consolidation_and_emi_reconciliation():
    grant_simulated_consent(ConsentRequest(customer_id="cust_ramesh", initiated_by="customer"))
    prof = get_financial_profile("cust_ramesh")["profile"]

    # Salaried Rs. 25,000; internal transfers and refunds MUST be excluded from earned income
    assert prof["average_monthly_income"] == 25000.0
    assert prof["excluded_non_income_credits"]["internal_transfer"] == 2000.0
    assert prof["excluded_non_income_credits"]["refund"] == 450.0

    # Existing EMIs reconciled (6000 + 4000 = 10000), NOT double-counted in essential expenses (14000)
    assert prof["total_monthly_emi"] == 10000.0
    assert prof["essential_monthly_expenses"] == 14000.0
    assert prof["monthly_available_cash_flow"] == 1000.0
    assert prof["total_closure_quotation"] == 108000.0  # 64000 + 44000

    # Strategy B (20k @ 18% 12m) + Strategy C (108k + 20k + 2k = 130k @ 18% 24m)
    sim = post_simulate_strategies(
        SimulateLoanMitraRequest(customer_id="cust_ramesh", new_loan_amount=20000, new_tenure_months=12)
    )["simulation"]
    sb = sim["strategies"]["additional_loan"]
    sc = sim["strategies"]["consolidation"]
    assert sb["additional_emi"] > 1800
    assert sb["remaining_monthly_balance"] < 0
    assert sc["hypothetical_sanctioned_amount"] == 130000.0
    assert sc["is_hypothetical"] is True
    assert "Lower EMI does not necessarily mean lower borrowing cost" in sc["note"]


def test_imran_variable_income_stress_test_and_deficits():
    grant_simulated_consent(ConsentRequest(customer_id="cust_imran", initiated_by="customer"))
    assess = get_debt_assessment("cust_imran")
    prof = assess["profile"]

    assert prof["average_monthly_income"] == 30000.0
    assert prof["lowest_observed_monthly_income"] == 16000.0
    assert prof["essential_monthly_expenses"] == 12000.0
    assert prof["total_monthly_emi"] == 4000.0

    # Strategy B (50k @ 18% 12m): October income (16,000) - 12,000 - (4,000 + ~4,584) < 0 -> deficit month!
    sb = assess["simulation"]["strategies"]["additional_loan"]
    assert sb["historical_deficit_months"] >= 1
    assert sb["worst_monthly_deficit"] < 0

    # Stress test with -20% income drop increases deficits
    stressed = post_simulate_strategies(
        SimulateLoanMitraRequest(customer_id="cust_imran", income_drop_pct=20.0, unexpected_expense=5000.0)
    )["simulation"]["strategies"]["additional_loan"]
    assert stressed["historical_deficit_months"] >= sb["historical_deficit_months"]


def test_sunita_partially_documented_income_and_exclusion_of_loan_disbursal():
    grant_simulated_consent(ConsentRequest(customer_id="cust_sunita", initiated_by="customer"))
    assess = get_debt_assessment("cust_sunita")
    prof = assess["profile"]

    # Loan disbursal (10000) and unexplained credits (5000) must NOT be counted as earned income
    assert prof["excluded_non_income_credits"]["loan_disbursement"] == 10000.0
    assert prof["excluded_non_income_credits"]["unexplained_credit"] == 5000.0
    assert prof["documented_vs_self_reported"]["self_reported_verified"] is False
    assert any(f["finding_id"] == "incomplete_income_evidence" for f in assess["findings"])


def test_customer_and_partner_state_synchronisation():
    grant_simulated_consent(ConsentRequest(customer_id="cust_imran", initiated_by="partner"))
    update_customer_context(ContextRequest(customer_id="cust_imran", reason="Medical bills"))
    partner_share_assessment(ShareAssessmentRequest(customer_id="cust_imran", partner_notes="Reviewed Oct deficit"))

    dash = partner_dashboard()
    assert dash["metrics"]["customers_assigned"] == 3
    cust_view = get_debt_assessment("cust_imran")
    assert cust_view["shared_with_customer"] is True
    assert cust_view["partner_notes"] == "Reviewed Oct deficit"
    assert cust_view["context"]["reason"] == "Medical bills"
