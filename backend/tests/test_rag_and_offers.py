from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi import HTTPException

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.offers import (
    CompareOffersRequest,
    SimulateRequest,
    get_demo_kfs_pdf,
    get_demo_kfs_preview,
    get_demo_offers,
    post_audit_demo_offer,
    post_compare_demo_offers,
    post_simulate_demo_offer,
)
from app.api.rag import (
    RagQueryRequest,
    get_source_pdf,
    rag_health,
    rag_query,
    rag_sources,
    require_admin_key,
)
from app.rag.router import classify_intent, resolve_conversational_context
from app.rag.synthetic_offers import (
    SIMULATED_KFS_LABEL,
    calculate_apr_pct,
    calculate_monthly_emi,
)


def test_rag_health_and_sources():
    data = rag_health()
    assert data["status"] == "ok"
    assert data["embedding_model"] == "BAAI/bge-small-en-v1.5"
    assert data["collections"]["regulatory_knowledge"] >= 200
    assert data["collections"]["customer_offer_kfs"] >= 12
    assert data["total_indexed_chunks"] >= 500

    manifest = rag_sources()
    assert manifest["active_rag_count"] == 9
    assert manifest["historical_archive_count"] == 1


def test_rag_ingest_requires_admin_key():
    with pytest.raises(HTTPException) as exc1:
        require_admin_key(None)
    assert exc1.value.status_code == 403

    with pytest.raises(HTTPException) as exc2:
        require_admin_key("wrong-key")
    assert exc2.value.status_code == 403


def test_rag_query_knowledge_and_citations():
    data = rag_query(
        RagQueryRequest(
            query="What is Gap Day Interest and when is it applicable?",
            use_llm=False,
        )
    )
    assert data["evidence_status"] == "sufficient"
    assert len(data["citations"]) >= 1
    assert data["citations"][0]["source_name"] == "paytm_personal_loan_faqs.pdf"
    assert "paytm_personal_loan_faqs.pdf" in data["answer"]
    assert len(data["source_cards"]) >= 1


def test_rag_query_abstains_on_unavailable_lender_and_reference_kfs():
    r1 = rag_query(
        RagQueryRequest(
            query="What does Aditya Birla Finance Fair Practices Code say?",
            use_llm=False,
        )
    )
    assert r1["evidence_status"] == "insufficient"

    r2 = rag_query(
        RagQueryRequest(
            query="What is YES Bank personal loan processing fee?",
            use_llm=False,
        )
    )
    assert r2["evidence_status"] == "insufficient"


def test_rag_hinglish_catch_and_layered_cards():
    res = rag_query(
        RagQueryRequest(
            query="Isme kuch catch hai kya?",
            selected_offer_id="offer_gamma_001",
            customer_session_id="demo_session_rahul",
            use_llm=False,
        )
    )
    assert res["language_info"]["detected_language"] == "hinglish"
    assert res["audit_findings"] is not None
    assert res["audit_findings"]["overall_status"] == "potential_regulatory_mismatch"
    categories = {c["category"] for c in res["source_cards"]}
    assert "CUSTOMER_OFFER" in categories


def test_rag_multi_turn_and_intent_routing():
    resolved = resolve_conversational_context(
        "What if I miss two months?",
        [{"role": "user", "content": "What happens if I miss my EMI?"}],
    )
    assert "miss my EMI" in resolved
    assert classify_intent("Calculate EMI for 100000 for 12 months")["intent"] == "financial_calculation"
    assert classify_intent("Explain APR", selected_offer_id="offer_alpha_001")["intent"] == "kfs_explanation"


def test_synthetic_offers_audit_simulator_and_pdfs():
    data = get_demo_offers(principal=None, tenure_months=None)
    assert data["disclaimer"] == SIMULATED_KFS_LABEL
    assert data["count"] == 3

    cmp = post_compare_demo_offers(CompareOffersRequest(principal=200000, tenure_months=12))
    assert "lowest_apr_offer_id" in cmp["comparison_summary"]

    kfs = get_demo_kfs_preview(offer_id="offer_alpha_001", principal=None, tenure_months=None)
    assert kfs["label"] == SIMULATED_KFS_LABEL
    assert len(kfs["amortisation_schedule"]) == 24
    assert kfs["amortisation_schedule"][-1]["closing_balance"] == 0.0

    # Audit Offer C (Gamma) -> flags potential_regulatory_mismatch on prepayment & penal charges
    audit_c = post_audit_demo_offer("offer_gamma_001")
    assert audit_c["overall_status"] == "potential_regulatory_mismatch"

    # What-If Simulator
    sim = post_simulate_demo_offer(
        "offer_alpha_001",
        SimulateRequest(scenario_type="early_repayment", foreclose_after_month=12),
    )
    assert sim["net_interest_savings"] > 0

    # Clickable PDF endpoints
    pdf_resp = get_source_pdf("doc_paytm_pl_faqs")
    assert pdf_resp.media_type == "application/pdf"
    kfs_pdf = get_demo_kfs_pdf("offer_gamma_001")
    assert kfs_pdf.media_type == "application/pdf"

    emi = calculate_monthly_emi(100000, 13.5, 12)
    assert 8950 < emi < 9000
    apr = calculate_apr_pct(97640, emi, 12)
    assert apr > 13.5
