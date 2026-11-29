import math
from datetime import date
from fastapi.testclient import TestClient
import pytest
from app.main import app
from app.services.loan_calculator import calculate_loan_breakdown, calculate_reducing_balance_emi
from app.services.orchestrator import _parse_employment_type


@pytest.mark.parametrize(
    ("message", "expected"),
    [
        ("I am self-employed", "SELF_EMPLOYED"),
        ("I am employed at a company", "SALARIED"),
        ("I run my own business", "SELF_EMPLOYED"),
        ("मैं नौकरी करता हूँ", "SALARIED"),
        ("मी स्वयंरोजगार आहे", "SELF_EMPLOYED"),
        ("I am not self-employed", None),
        ("I am a student", None),
    ],
)
def test_parse_spoken_employment_type(message, expected):
    assert _parse_employment_type(message) == expected


def test_voice_employment_answer_reprompts_invalid_values(monkeypatch):
    class NoOpProvider:
        def generate_text(self, **_kwargs):
            return None

        def generate_json(self, **_kwargs):
            return None

    provider = NoOpProvider()
    monkeypatch.setattr("app.services.orchestrator.get_llm_provider", lambda: provider)
    monkeypatch.setattr("app.services.loan_workflow.get_llm_provider", lambda: provider)

    with TestClient(app) as client:
        conversation = client.post(
            "/api/v1/conversations", json={"language": "en"}
        ).json()
        conversation_id = conversation["conversation_id"]
        start = client.post(
            f"/api/v1/conversations/{conversation_id}/turn",
            json={"message": "I want a personal loan.", "language": "en"},
        ).json()
        application_id = start["application_id"]

        client.patch(
            f"/api/v1/loans/personal/{application_id}",
            json={
                "applicant_name": "Test Applicant",
                "pan_verified": True,
                "aadhaar_demo_ack": True,
                "email": "test@example.com",
            },
        )

        invalid = client.post(
            f"/api/v1/conversations/{conversation_id}/turn",
            json={
                "message": "I am a student",
                "language": "en",
                "application_id": application_id,
            },
        ).json()
        assert "Salaried or Self-employed" in invalid["assistant_message"]
        assert invalid["ui_components"][0]["props"]["employment_type"] is None

        valid = client.post(
            f"/api/v1/conversations/{conversation_id}/turn",
            json={
                "message": "I am self-employed",
                "language": "en",
                "application_id": application_id,
            },
        ).json()
        assert valid["ui_components"][0]["props"]["employment_type"] == "SELF_EMPLOYED"


def test_reducing_balance_emi_formula():
    # P = 150,000, r = 12% p.a. (1% monthly), n = 12
    emi = calculate_reducing_balance_emi(150000, 12.0, 12)
    r = 0.01
    expected = round((150000 * r * ((1 + r) ** 12)) / (((1 + r) ** 12) - 1), 2)
    assert math.isclose(emi, expected, rel_tol=1e-6)


def test_loan_breakdown_consistency():
    res = calculate_loan_breakdown(
        principal=150000,
        tenure_months=24,
        annual_interest_rate=11.49,
        processing_fee_pct=2.0,
        gst_pct=18.0,
        reference_date=date(2026, 11, 10),
    )
    assert res.processing_fee == 3000.0
    assert res.gst_on_processing_fee == 540.0
    assert res.total_deductions == 3540.0
    assert res.net_disbursal == 146460.0
    assert res.total_repayment == round(res.monthly_emi * 24, 2)
    assert res.total_interest == round(res.total_repayment - 150000.0, 2)
    assert res.first_emi_date == "05 Dec 2026"


def test_end_to_end_personal_loan_flow():
    with TestClient(app) as client:
        # 1. Health
        h = client.get("/api/v1/health")
        assert h.status_code == 200

        # 2. Start conversation & personal loan intent
        conv = client.post("/api/v1/conversations", json={"language": "en"}).json()
        conv_id = conv["conversation_id"]
        turn1 = client.post(
            f"/api/v1/conversations/{conv_id}/turn",
            json={"message": "I want a personal loan.", "language": "en"},
        ).json()
        assert turn1["intent"] == "START_PERSONAL_LOAN"
        app_id = turn1["application_id"]
        assert app_id.startswith("PL-")

        # 3. PAN & Aadhaar demo confirmation
        p1 = client.patch(
            f"/api/v1/loans/personal/{app_id}",
            json={
                "applicant_name": "Srushti Kadam",
                "pan_number": "ABCDE1234F",
                "pan_verified": True,
                "aadhaar_demo_ack": True,
                "aadhaar_masked": "XXXX XXXX 4821",
            },
        )
        assert p1.status_code == 200

        # 4. Email, employment, address, purpose
        p2 = client.patch(
            f"/api/v1/loans/personal/{app_id}",
            json={
                "email": "srushti.kadam@paytm.demo",
                "employment_type": "SALARIED",
                "employer_name": "Acme FinTech Pvt Ltd",
                "annual_income": 900000,
                "residential_address": "402 Sea Breeze, Bandra West, Mumbai",
                "pin_code": "400050",
                "loan_purpose": "Home-related expenses",
            },
        )
        assert p2.status_code == 200
        assert p2.json()["workflow_state"] == "LOAN_CONFIGURATION"

        # 5. Calculate loan amount & tenure
        calc_res = client.post(
            f"/api/v1/loans/personal/{app_id}/calculate",
            json={"principal": 150000, "tenure_months": 24, "product_id": "pl-abfl"},
        )
        assert calc_res.status_code == 200
        assert calc_res.json()["calculation"]["net_disbursal"] == 146460.0

        # 6. Mock DigiLocker KYC + Selfie
        kyc1 = client.post(
            f"/api/v1/loans/personal/{app_id}/kyc/initiate",
            json={"action": "INITIATE"},
        )
        assert kyc1.json()["kyc_status"] == "OTP_PENDING"
        kyc2 = client.post(
            f"/api/v1/loans/personal/{app_id}/kyc/initiate",
            json={"action": "VERIFY_OTP", "otp": "123456"},
        )
        assert kyc2.json()["kyc_status"] == "VERIFIED"

        selfie = client.post(
            f"/api/v1/loans/personal/{app_id}/selfie",
            json={"captured": True},
        )
        assert selfie.status_code == 200
        assert selfie.json()["selfie_status"] == "VERIFIED"

        # 7. Linked bank selection
        bank = client.post(
            f"/api/v1/loans/personal/{app_id}/bank-account",
            json={"source": "LINKED", "linked_bank_id": "bank-hdfc"},
        )
        assert bank.status_code == 200
        assert bank.json()["workflow_state"] == "SUMMARY_REVIEW"

        # 8. Natural language edit of amount without restarting
        nl_edit = client.post(
            f"/api/v1/conversations/{conv_id}/turn",
            json={"message": "Change loan amount to 2 lakh", "language": "en"},
        )
        assert nl_edit.status_code == 200
        assert nl_edit.json()["intent"] == "EDIT_PERSONAL_LOAN"
        summary = client.get(f"/api/v1/loans/personal/{app_id}/summary").json()
        assert summary["loan_details"]["loan_amount"] == 200000.0

        # 9. Submit with consent & idempotency
        sub = client.post(
            f"/api/v1/loans/personal/{app_id}/submit",
            json={"consent_accepted": True, "idempotency_key": f"idem-{app_id}"},
        )
        assert sub.status_code == 200
        assert sub.json()["status"] == "COMPLETED"
        assert sub.json()["transaction"]["title"] == "Personal Loan Disbursement"

        # 10. Existing loans query
        ex = client.post(
            f"/api/v1/conversations/{conv_id}/turn",
            json={"message": "What are my existing loans?", "language": "en"},
        )
        assert ex.status_code == 200
        assert ex.json()["intent"] == "GET_EXISTING_LOANS"
        assert ex.json()["ui_components"][0]["type"] == "existing_loans_summary"
