from __future__ import annotations

import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.loanmitra import LoanMitraChatRequest, delete_loanmitra_chat, post_loanmitra_chat


def test_11_conversational_e2e_scenarios():
    conv_id = f"e2e_conv_imran_{uuid.uuid4().hex[:8]}"
    cid = "cust_imran"

    # 0. Greeting -> does NOT trigger RAG or hallucinate FAQs
    r0 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="hello", use_llm=False))
    assert r0["journey_stage"] == "idle"
    assert r0["intent"] == "greeting_or_ack"
    assert r0["citations"] == []

    # 1. "What is APR?" -> RAG explanation + citations, NO loan journey
    r1 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="What is APR?", use_llm=False))
    assert r1["journey_stage"] == "idle"
    assert len(r1["citations"]) >= 1
    assert any(c["type"] == "layered_sources" for c in r1["components"])

    # 2. "What is Paytm's personal loan cooling-off period?" -> RAG evidence
    r2 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="What is Paytm's personal loan cooling-off period?", use_llm=False))
    assert r2["journey_stage"] == "idle"
    assert len(r2["citations"]) >= 1

    # 3a. "I need a personal loan of Rs. 50,000." -> asks for purpose before consent
    r3a = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="I need a personal loan of Rs. 50,000.", use_llm=False))
    assert r3a["journey_stage"] == "awaiting_purpose_before_consent"

    # 3b. Provide purpose -> moves to kyc_pending + kyc_pan_aadhaar_card BEFORE consent/proceeding
    r3k = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="For home repair", use_llm=False))
    assert r3k["journey_stage"] == "kyc_pending"
    assert any(c["type"] == "kyc_pan_aadhaar_card" for c in r3k["components"])

    # 3c. Submit PAN & Aadhaar -> moves to consent_pending + preserves 50,000 (never extracts 1234 from PAN!)
    r3 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Uploaded & verified PAN (ABCDE1234F) & Aadhaar (XXXX XXXX 4821)", action_id="submit_kyc:ABCDE1234F:XXXX XXXX 4821", use_llm=False))
    assert r3["journey_stage"] == "consent_pending"
    assert "50,000" in r3["message"]
    assert "1,234" not in r3["message"]
    assert any(c["type"] == "consent_card" for c in r3["components"])

    # 4. Select simulated consent -> existing loan detected + optional 2 choices
    r4 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Grant Simulated Consent", action_id="grant_consent", use_llm=False))
    assert r4["journey_stage"] == "existing_loan_detected"
    assert "4,000" in r4["message"]
    action_ids = {a["id"] for a in r4["available_actions"]}
    assert {"estimate_capacity", "continue_application"}.issubset(action_ids)

    # 5. "Estimate my borrowing capacity." -> dynamic financial_health + findings + Continue application (NO Explore repayment options)
    r5 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Estimate my borrowing capacity.", use_llm=False))
    assert any(c["type"] == "financial_health" for c in r5["components"])
    assert any(c["type"] == "debt_pressure_findings" for c in r5["components"])
    r5_actions = {a["id"] for a in r5["available_actions"]}
    assert "continue_application" in r5_actions
    assert "simulate_loan" not in r5_actions

    # 6. Continue application -> Choose lender with explanation of which is better
    r6 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Continue application", action_id="continue_application", use_llm=False))
    assert r6["journey_stage"] == "offer_comparison"
    assert any(c["type"] == "loan_offer_comparison" for c in r6["components"])
    assert "Best overall cost" in r6["message"]

    # 7. Interruption: "Can RBI allow foreclosure charges?" -> regulatory RAG + Show lender options button
    r7 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Can RBI allow foreclosure charges?", use_llm=False))
    assert len(r7["citations"]) >= 1
    assert any(c["type"] == "layered_sources" for c in r7["components"])

    # 8. "fine show me options" -> shows lender options again
    r8 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="fine show me options", use_llm=False))
    assert r8["journey_stage"] == "offer_comparison"
    assert any(c["type"] == "loan_offer_comparison" for c in r8["components"])

    # 9. "compare all 3" -> audits all 3 lenders
    r9_all = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="compare all 3", use_llm=False))
    assert len([c for c in r9_all["components"] if c["type"] == "offer_audit"]) == 3

    # 9b. "Isme koi catch hai?" -> Offer Auditor + selected offer evidence
    r9 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Isme koi catch hai?", selected_offer_id="offer_gamma_001", use_llm=False))
    assert any(c["type"] == "offer_audit" for c in r9["components"])

    # 10a. Select lender -> Bank account selector
    r10a = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Select & Start with Alpha Bank", action_id="select_lender:offer_alpha_001", use_llm=False))
    assert r10a["journey_stage"] == "bank_pending"
    assert any(c["type"] == "bank_account_selector" for c in r10a["components"])

    # 10b. Select bank -> Selfie capture
    r10b = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Selected bank account", action_id="select_bank:bank_hdfc_4821", use_llm=False))
    assert r10b["journey_stage"] == "selfie_pending"
    assert any(c["type"] == "selfie_kyc_card" for c in r10b["components"])

    # 10c. Submit Selfie -> Loading animation + Done (disbursement_success)
    r10c = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Selfie captured & submitted", action_id="submit_selfie", use_llm=False))
    assert r10c["journey_stage"] == "handoff"
    disp_comp = next(c for c in r10c["components"] if c["type"] == "disbursement_success")
    assert disp_comp["data"]["selected_offer"]["offer_id"] == "offer_alpha_001"
    assert "Success!" in r10c["message"]

    # 11. "Cancel." -> pauses without corrupting history
    r11 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="Cancel.", use_llm=False))
    assert r11["journey_stage"] == "paused"

    # 12. Delete conversation -> wipes persisted context completely
    del_res = delete_loanmitra_chat(conv_id)
    assert del_res["deleted"] is True
    r12 = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_id, customer_id=cid, message="I need a personal loan", use_llm=False))
    assert r12["journey_stage"] == "awaiting_amount"

    # 13. Spoken word amount ("two lakh rupees") + purpose in one sentence -> kyc_pending directly
    conv_voice = f"e2e_voice_{uuid.uuid4().hex[:8]}"
    rv = post_loanmitra_chat(LoanMitraChatRequest(
        conversation_id=conv_voice,
        customer_id=cid,
        message="I want to opt for a personal loan for my sister's wedding. I am looking for two lakh rupees.",
        use_llm=False,
    ))
    assert rv["journey_stage"] == "kyc_pending"
    assert "200,000" in rv["message"]
    assert any(c["type"] == "kyc_pan_aadhaar_card" for c in rv["components"])

    # 14. Voice KYC confirmation without action_id advances cleanly to consent_pending (no hallucination)
    rv2 = post_loanmitra_chat(LoanMitraChatRequest(
        conversation_id=conv_voice,
        customer_id=cid,
        message="I have uploaded my details",
        use_llm=False,
    ))
    assert rv2["intent"] == "submit_kyc"
    assert rv2["journey_stage"] in ("consent_pending", "existing_loan_detected")

    # 15. Customized offer -> bank_pending -> selfie_pending -> handoff via voice/actions
    post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_voice, customer_id=cid, message="Grant consent", action_id="grant_consent", use_llm=False))
    post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_voice, customer_id=cid, message="Estimate capacity", action_id="estimate_capacity", use_llm=False))
    rv_bank = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_voice, customer_id=cid, message="Go with customized offer", action_id="proceed_customized_offer", use_llm=False))
    assert rv_bank["journey_stage"] == "bank_pending"
    assert any(c["type"] == "bank_account_selector" for c in rv_bank["components"])
    rv_selfie = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_voice, customer_id=cid, message="Use my primary account", use_llm=False))
    assert rv_selfie["journey_stage"] == "selfie_pending"
    assert any(c["type"] == "selfie_kyc_card" for c in rv_selfie["components"])
    rv_done = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_voice, customer_id=cid, message="Done", use_llm=False))
    assert rv_done["journey_stage"] == "handoff"
    disp_v = next(c for c in rv_done["components"] if c["type"] == "disbursement_success")
    assert disp_v["data"]["bank_name"] == "HDFC Bank"
    assert disp_v["data"]["sanctioned_amount"] == 200000.0

    # 16. "Thank you" -> farewell intent
    rv_bye = post_loanmitra_chat(LoanMitraChatRequest(conversation_id=conv_voice, customer_id=cid, message="Thank you", use_llm=False))
    assert rv_bye["intent"] == "farewell"
    assert "You're welcome" in rv_bye["message"]
