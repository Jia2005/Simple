from __future__ import annotations

from typing import Any

from app.rag.config import CUSTOMER_OFFER_COLLECTION, REPO_ROOT
from app.rag.generator import generate_grounded_answer
from app.rag.layered_answer import build_layered_source_cards
from app.rag.multilingual import normalize_query_for_retrieval
from app.rag.offer_auditor import audit_offer, load_synthetic_offers
from app.rag.retriever import HybridRetriever
from app.rag.router import classify_intent, resolve_conversational_context
from app.rag.simulator import simulate_repayment_scenario
from app.rag.synthetic_offers import calculate_apr_pct, calculate_monthly_emi


class FinPathAgentOrchestrator:
    """Modular 10-tool financial agent orchestrator."""

    def __init__(self, retriever: HybridRetriever | None = None) -> None:
        self.retriever = retriever or HybridRetriever()

    # --- 10 Modular Tools ---
    def search_knowledge_base(self, query: str, top_k: int = 5) -> dict[str, Any]:
        return self.retriever.retrieve(query=query, mode="hybrid", top_k=top_k)

    def search_selected_offer_kfs(
        self, query: str, offer_id: str, customer_session_id: str | None = None
    ) -> dict[str, Any]:
        return self.retriever.retrieve(
            query=query,
            mode="hybrid",
            top_k=3,
            collections=[CUSTOMER_OFFER_COLLECTION],
            offer_id=offer_id,
            customer_session_id=customer_session_id,
        )

    def retrieve_rbi_regulation(self, query: str, top_k: int = 3) -> dict[str, Any]:
        return self.retriever.retrieve(
            query=query, mode="hybrid", top_k=top_k, collections=["regulatory_knowledge"]
        )

    def retrieve_paytm_policy(self, query: str, top_k: int = 3) -> dict[str, Any]:
        return self.retriever.retrieve(
            query=query, mode="hybrid", top_k=top_k, collections=["platform_knowledge", "customer_faqs"]
        )

    def retrieve_lender_policy(self, query: str, top_k: int = 3) -> dict[str, Any]:
        return self.retriever.retrieve(
            query=query, mode="hybrid", top_k=top_k, collections=["lender_policies"]
        )

    def calculate_emi(self, principal: float, annual_rate_pct: float, tenure_months: int) -> float:
        return calculate_monthly_emi(principal, annual_rate_pct, tenure_months)

    def calculate_apr(self, net_disbursement: float, monthly_emi: float, tenure_months: int) -> float:
        return calculate_apr_pct(net_disbursement, monthly_emi, tenure_months)

    def audit_loan_offer(self, offer_id: str) -> dict[str, Any]:
        return audit_offer(offer_id, retriever=self.retriever)

    def simulate_repayment_scenario(
        self,
        offer_id: str,
        scenario_type: str,
        new_tenure_months: int | None = None,
        foreclose_after_month: int | None = None,
        missed_emi_count: int = 1,
    ) -> dict[str, Any]:
        return simulate_repayment_scenario(
            offer_id=offer_id,
            scenario_type=scenario_type,
            new_tenure_months=new_tenure_months,
            foreclose_after_month=foreclose_after_month,
            missed_emi_count=missed_emi_count,
        )

    def open_source_document(self, document_id: str, page_number: int = 1) -> dict[str, Any]:
        return {
            "document_id": document_id,
            "page_number": page_number,
            "pdf_url": f"/rag/documents/{document_id}/pdf#page={page_number}",
        }

    # --- Selective Tool Dispatch ---
    def handle_query(
        self,
        query: str,
        history: list[dict[str, str]] | None = None,
        selected_offer_id: str | None = None,
        compare_offer_ids: list[str] | None = None,
        customer_session_id: str | None = None,
        mode: str = "hybrid",
        top_k: int = 5,
        collections: list[str] | None = None,
        include_reference: bool = False,
        use_llm: bool = True,
    ) -> dict[str, Any]:
        lang_info = normalize_query_for_retrieval(query)
        retrieval_q = resolve_conversational_context(lang_info["retrieval_query"], history)
        q_low = retrieval_q.lower()
        tools_used: list[str] = []

        intent_info = classify_intent(retrieval_q, selected_offer_id=selected_offer_id)
        if intent_info["intent"] == "ambiguous":
            return {
                "query": query,
                "language_info": lang_info,
                "resolved_query": retrieval_q,
                "intent": intent_info,
                "tools_used": [],
                "answer": (
                    "Could you please clarify what you would like help with? For example: loan terms, "
                    "net disbursement, APR, RBI cooling-off or prepayment rules, or auditing a demo offer."
                ),
                "evidence_status": "insufficient",
                "source_cards": [],
                "citations": [],
                "audit_findings": None,
                "simulation": None,
                "retrieved_chunks": [],
                "latency_ms": 0.0,
            }

        offers = load_synthetic_offers()
        offer_ctx = offers.get(selected_offer_id) if selected_offer_id else None

        audit_findings = None
        simulation_res = None

        # Detect "What's the catch?" / audit intent on a selected offer
        is_audit_req = bool(
            selected_offer_id
            and any(
                k in q_low
                for k in ("catch", "disadvantage", "hidden", "audit", "inconsistency", "worth taking", "red flag")
            )
        )
        if is_audit_req and selected_offer_id:
            tools_used.append("audit_loan_offer")
            audit_findings = self.audit_loan_offer(selected_offer_id)

        # Detect What-If simulation intent on a selected offer
        if selected_offer_id and any(k in q_low for k in ("what if", "longer tenure", "repay early", "foreclose after", "save with", "miss two", "miss an emi")):
            if "tenure" in q_low or "longer" in q_low:
                tools_used.append("simulate_repayment_scenario")
                simulation_res = self.simulate_repayment_scenario(selected_offer_id, "tenure_change", new_tenure_months=36)
            elif "early" in q_low or "foreclos" in q_low or "save" in q_low:
                tools_used.append("simulate_repayment_scenario")
                simulation_res = self.simulate_repayment_scenario(selected_offer_id, "early_repayment")
            elif "miss" in q_low:
                tools_used.append("simulate_repayment_scenario")
                cnt = 2 if "two" in q_low or "2" in q_low else 1
                simulation_res = self.simulate_repayment_scenario(selected_offer_id, "missed_emi", missed_emi_count=cnt)

        # Selective retrieval across relevant sources
        if selected_offer_id:
            tools_used.append("search_selected_offer_kfs")
        tools_used.append("search_knowledge_base")

        ret = self.retriever.retrieve(
            query=retrieval_q,
            mode=mode,
            top_k=top_k,
            collections=collections,
            include_reference=include_reference,
            offer_id=selected_offer_id,
            compare_offer_ids=compare_offer_ids,
            customer_session_id=customer_session_id,
        )
        chunks = ret["chunks"]
        source_cards = build_layered_source_cards(chunks)

        gen = generate_grounded_answer(
            query=retrieval_q,
            chunks=chunks,
            filters=ret["filters"],
            history=history,
            offer_context=offer_ctx,
            use_llm=use_llm,
        )

        answer_text = gen["answer"]
        if audit_findings:
            flagged = [c for c in audit_findings["checks"] if c["severity"] in ("warning", "potential_regulatory_mismatch", "review")]
            if flagged:
                answer_text = (
                    f"I audited {audit_findings['lender_name']}’s KFS against RBI guidelines and found "
                    f"{len(flagged)} item(s) to review (status: {audit_findings['overall_status'].replace('_', ' ')}). "
                    f"See the detailed cards below."
                )
        if simulation_res:
            answer_text = f"{simulation_res['explanation']}\n\n{answer_text}"

        return {
            "query": query,
            "language_info": lang_info,
            "resolved_query": retrieval_q,
            "intent": intent_info,
            "tools_used": tools_used,
            "answer": answer_text,
            "evidence_status": gen["evidence_status"],
            "source_cards": source_cards,
            "citations": gen["citations"],
            "conflicts_noted": gen.get("conflicts_noted", []),
            "audit_findings": audit_findings,
            "simulation": simulation_res,
            "provider": gen.get("provider", "deterministic_fallback"),
            "retrieved_chunks": [
                {
                    "chunk_id": c["chunk_id"],
                    "collection": c["collection"],
                    "metadata": c["metadata"],
                    "dense_score": c.get("dense_score"),
                    "bm25_score": c.get("bm25_score"),
                    "rrf_score": c.get("rrf_score"),
                }
                for c in chunks
            ],
            "latency_ms": ret["latency_ms"],
        }
