from __future__ import annotations

import json
import logging
from pathlib import Path
import re
from typing import Any

from app.loanmitra.engine import (
    detect_debt_pressure,
    reconstruct_financial_profile,
    simulate_strategies,
)
from app.loanmitra.fixtures import DEMO_CUSTOMERS, SIMULATED_PROVIDER_LABEL
from app.rag.agent_tools import FinPathAgentOrchestrator
from app.rag.offer_auditor import audit_offer, load_synthetic_offers
from app.rag.synthetic_offers import (
    GST_RATE,
    SIMULATED_KFS_LABEL,
    calculate_apr_pct,
    calculate_monthly_emi,
)

logger = logging.getLogger("loanmitra.chat")

ALLOWED_COMPONENT_TYPES = {
    "kyc_pan_aadhaar_card",
    "bank_account_selector",
    "selfie_kyc_card",
    "disbursement_success",
    "consent_card",
    "financial_health",
    "income_chart",
    "debt_breakdown",
    "debt_pressure_findings",
    "financial_simulator",
    "strategy_comparison",
    "loan_offer_comparison",
    "disbursement_breakdown",
    "offer_audit",
    "kfs_document",
    "layered_sources",
    "action_buttons",
    "action_plan",
    "application_summary",
}

_STATE_FILE = Path(__file__).resolve().parents[2] / "data" / "loanmitra_conversations.json"
_CONVERSATIONS: dict[str, dict[str, Any]] = {}


def _load_persisted_convs() -> None:
    if not _CONVERSATIONS and _STATE_FILE.exists():
        try:
            _CONVERSATIONS.update(json.loads(_STATE_FILE.read_text(encoding="utf-8")))
        except Exception:
            pass


def _save_persisted_convs() -> None:
    try:
        _STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
        _STATE_FILE.write_text(json.dumps(_CONVERSATIONS, indent=2, default=str), encoding="utf-8")
    except Exception:
        pass


def delete_loanmitra_conversation(conversation_id: str) -> bool:
    """Delete a persisted conversation and its context from memory and disk."""
    _load_persisted_convs()
    existed = conversation_id in _CONVERSATIONS
    _CONVERSATIONS.pop(conversation_id, None)
    _save_persisted_convs()
    return existed


def _get_conv(conversation_id: str, customer_id: str) -> dict[str, Any]:
    _load_persisted_convs()
    if conversation_id not in _CONVERSATIONS:
        cust = DEMO_CUSTOMERS.get(customer_id, DEMO_CUSTOMERS["cust_imran"])
        _CONVERSATIONS[conversation_id] = {
            "conversation_id": conversation_id,
            "customer_id": cust["customer_id"],
            "kyc_verified": False,
            "pan_number": None,
            "aadhaar_number": None,
            "bank_selected": False,
            "selected_bank_label": None,
            "selfie_verified": False,
            "consent_status": False,
            "active_intent": None,
            "journey_stage": "idle",
            "previous_journey_stage": None,
            "requested_loan_amount": None,
            "borrowing_purpose": None,
            "financial_profile": None,
            "assessment_status": "not_started",
            "selected_strategy": None,
            "simulation_parameters": {
                "new_loan_amount": cust["requested_loan_amount"],
                "new_tenure_months": cust["requested_tenure_months"],
                "income_drop_pct": 0.0,
                "unexpected_expense": 0.0,
            },
            "selected_offer_id": "offer_gamma_001",
            "selected_kfs_id": "kfs_gamma_001",
            "pending_question": None,
            "customer_confirmations": [],
            "history": [],
        }
    else:
        if customer_id in DEMO_CUSTOMERS and _CONVERSATIONS[conversation_id]["customer_id"] != customer_id:
            # Switch active persona cleanly if explicitly changed
            cust = DEMO_CUSTOMERS[customer_id]
            _CONVERSATIONS[conversation_id].update({
                "customer_id": customer_id,
                "consent_status": False,
                "financial_profile": None,
                "assessment_status": "not_started",
                "journey_stage": "idle",
                "previous_journey_stage": None,
                "simulation_parameters": {
                    "new_loan_amount": cust["requested_loan_amount"],
                    "new_tenure_months": cust["requested_tenure_months"],
                    "income_drop_pct": 0.0,
                    "unexpected_expense": 0.0,
                },
            })
    return _CONVERSATIONS[conversation_id]


_WORD_NUMS = {
    "zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
    "eleven": 11, "twelve": 12, "thirteen": 13, "fourteen": 14, "fifteen": 15,
    "sixteen": 16, "seventeen": 17, "eighteen": 18, "nineteen": 19,
    "twenty": 20, "thirty": 30, "forty": 40, "fifty": 50,
    "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
}
_WORD_SCALES = {
    "hundred": 100,
    "thousand": 1000,
    "k": 1000,
    "lakh": 100000,
    "lakhs": 100000,
    "lac": 100000,
    "lacs": 100000,
    "crore": 10000000,
    "crores": 10000000,
}


def _extract_spoken_amount(text: str) -> float | None:
    low = re.sub(r"[,₹]", " ", text.lower())
    low = re.sub(r"\band\s+a\s+half\b", " .5 ", low)
    low = re.sub(r"\bhalf\b", " .5 ", low)
    tokens = re.findall(r"[a-z]+|\d+(?:\.\d+)?|\.\d+", low)
    total = 0.0
    current = 0.0
    matched_scale = False
    for tok in tokens:
        if re.fullmatch(r"\d+(?:\.\d+)?|\.\d+", tok):
            current += float(tok)
        elif tok in _WORD_NUMS:
            current += _WORD_NUMS[tok]
        elif tok in _WORD_SCALES:
            scale = _WORD_SCALES[tok]
            if current == 0:
                current = 1.0
            total += current * scale
            current = 0.0
            matched_scale = True
        elif tok in ("a", "an", "and"):
            continue
        else:
            if matched_scale:
                break
            total = 0.0
            current = 0.0
    val = total + current
    return val if matched_scale and val >= 1000 else None


def _extract_amount(text: str) -> float | None:
    cleaned = re.sub(r"\b[A-Z]{5}\d{4}[A-Z]\b", " ", text, flags=re.I)
    cleaned = re.sub(r"\b(?:XXXX[\s-]?){2}\d{4}\b", " ", cleaned, flags=re.I)
    cleaned = re.sub(r"\b\d{4}[\s-]\d{4}[\s-]\d{4}\b", " ", cleaned)
    m_lakh = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac)s?\b", cleaned, re.I)
    if m_lakh:
        return float(m_lakh.group(1)) * 100000.0
    m_k = re.search(r"(\d+(?:\.\d+)?)\s*k\b", cleaned, re.I)
    if m_k:
        return float(m_k.group(1)) * 1000.0
    m_num = re.search(r"(?:rs\.?|₹|inr)?\s*\b(\d[\d,]{2,})\b", cleaned, re.I)
    if m_num:
        return float(m_num.group(1).replace(",", ""))
    return _extract_spoken_amount(cleaned)


def _extract_tenure(text: str) -> int | None:
    m_mo = re.search(r"(\d{1,3})\s*(?:month|months|mo|mahine)\b", text, re.I)
    if m_mo:
        return max(3, min(120, int(m_mo.group(1))))
    m_yr = re.search(r"(\d{1,2})\s*(?:year|years|yr|yrs|saal)\b", text, re.I)
    if m_yr:
        return max(6, min(120, int(m_yr.group(1)) * 12))
    return None


def _extract_income_drop(text: str) -> float | None:
    m = re.search(r"(?:income|salary|earning).*?(?:drop|fall|reduce|decrease|down|kam).*?(\d{1,2})\s*%", text, re.I)
    if m:
        return float(m.group(1))
    m2 = re.search(r"(\d{1,2})\s*%\s*(?:drop|fall|less|kam)", text, re.I)
    if m2:
        return float(m2.group(1))
    return None


def _classify_conversational_intent(
    msg: str,
    state: dict[str, Any],
    action_id: str | None = None,
) -> str:
    q = msg.strip().lower()
    stage = state["journey_stage"]

    if action_id:
        if action_id.startswith("select_lender:"):
            state["selected_offer_id"] = action_id.split(":", 1)[1]
            return "proceed_with_plan"
        if action_id.startswith("select_bank:"):
            state["selected_bank_label"] = action_id.split(":", 1)[1]
            return "select_bank"
        action_map = {
            "submit_kyc": "submit_kyc",
            "select_bank": "select_bank",
            "submit_selfie": "submit_selfie",
            "grant_consent": "grant_consent",
            "estimate_capacity": "financial_health_assessment",
            "continue_application": "skip_assessment",
            "simulate_loan": "financial_scenario_simulation",
            "compare_offers": "compare_offers",
            "continue_plan": "proceed_with_plan",
            "proceed_plan": "proceed_with_plan",
            "proceed_customized_offer": "proceed_customized_offer",
            "modify_plan": "modify_plan",
            "explore_options": "financial_scenario_simulation",
            "cancel_journey": "cancel_or_pause",
            "audit_offer": "offer_auditor_request",
        }
        if action_id in action_map:
            return action_map[action_id]
        if action_id.startswith("submit_kyc:"):
            parts = action_id.split(":")
            if len(parts) >= 3:
                state["pan_number"] = parts[1]
                state["aadhaar_number"] = parts[2]
            return "submit_kyc"

    if any(k in q for k in ("cancel", "stop here", "not now", "pause", "never mind")):
        return "cancel_or_pause"

    if any(k in q for k in ("resume", "continue with my previous", "okay, continue", "ok continue", "back to my")):
        return "resume_journey"

    if any(k in q for k in ("proceed with this plan", "proceed with plan", "go ahead with this plan", "confirm this plan")):
        return "proceed_with_plan"

    # Offer auditor / catch questions & "compare all 3" audit requests
    if any(k in q for k in ("catch", "hidden charge", "isme koi catch", "isme kuch catch", "audit", "why am i receiving less", "net disbursement", "compare all", "audit all", "all 3", "all three", "the 3 offers")):
        return "offer_auditor_request"

    # KFS / RBI / Paytm / Lender policy questions (RAG — ONLY when user actually asks a question!)
    is_question = q.endswith("?") or any(
        q.startswith(w)
        for w in (
            "what ", "why ", "how ", "can ", "who ", "does ", "do ", "is ", "are ",
            "when ", "where ", "which ", "explain ", "summarise ", "summarize ",
            "tell me about ", "meaning of ", "define ", "difference between ",
        )
    )
    if is_question and not any(k in q for k in ("what if", "afford", "my borrowing capacity", "need a personal loan", "apply for")):
        if any(k in q for k in ("rbi", "foreclosure", "prepayment", "cooling-off", "cooling off", "penal")):
            return "rbi_regulatory_question"
        if any(k in q for k in ("hero fincorp", "tata capital", "aditya birla")):
            return "lender_policy_question"
        if any(k in q for k in ("paytm", "privacy", "data", "bureau")):
            return "paytm_policy_question"
        return "general_financial_question"

    # Farewell / thank-you → end session (word-boundary safe so "ty" doesn't match "capacity")
    if (
        q in ("ty", "thx", "bye", "goodbye")
        or any(k in q for k in ("thank you", "thanks", "thank u", "that's all", "all done"))
        or re.search(r"\b(?:bye|goodbye|thx)\b", q)
    ):
        return "farewell"

    # Greetings / acknowledgements (NEVER trigger RAG)
    if q in ("hi", "hello", "hey", "hii", "hlo", "good morning", "good afternoon", "good evening"):
        return "greeting_or_ack"

    # Natural-language "no / skip" inside assessment choice
    if q in ("no", "nope", "nah", "skip") and stage in ("existing_loan_detected", "assessment", "awaiting_purpose"):
        return "skip_assessment"

    # PAN / Aadhaar input during kyc_pending — ANY message during this stage advances KYC
    if stage == "kyc_pending":
        return "submit_kyc"

    # Bank account selection during bank_pending — ANY message advances (VA/chat)
    if stage == "bank_pending":
        return "select_bank"

    # Selfie / final submit during selfie_pending — ANY message advances (VA/chat)
    if stage == "selfie_pending":
        return "submit_selfie"

    # Natural-language affirmations ("yes", "ok", "sure", "go ahead") advance the active stage instead of hitting RAG
    if q in ("yes", "yeah", "yep", "ok", "okay", "sure", "alright", "fine", "go ahead", "next", "continue", "proceed"):
        if stage == "kyc_pending":
            return "submit_kyc"
        if stage == "consent_pending":
            return "grant_consent"
        if stage == "existing_loan_detected":
            return "financial_health_assessment"
        if stage in ("assessment", "awaiting_purpose"):
            return "compare_offers"
        if stage == "bank_pending":
            return "select_bank"
        if stage in ("simulation", "plan_confirmation"):
            return "proceed_customized_offer"
        if stage == "offer_comparison":
            return "proceed_with_plan"
        if stage == "paused":
            return "resume_journey"
        return "greeting_or_ack"

    # Natural-language simulation parameter changes
    if any(k in q for k in ("what if", "income drops", "medical expense", "unexpected expense", "repay over", "only rs")) or (
        stage in ("assessment", "simulation", "plan_confirmation") and (_extract_income_drop(q) is not None or _extract_tenure(q) is not None)
    ):
        return "financial_scenario_simulation"

    if any(k in q for k in ("estimate my borrowing", "borrowing capacity", "financial health", "check my health", "afford")):
        return "financial_health_assessment"

    if any(k in q for k in ("compare offers", "show offers", "show me options", "show options", "lender offers", "which offer", "choose lender", "available lenders")):
        return "compare_offers"

    if any(k in q for k in ("skip assessment", "continue with loan application", "continue application")):
        return "skip_assessment"

    # Follow-up memory for pending amount / purpose
    if stage == "awaiting_amount" and _extract_amount(msg) is not None and not is_question:
        return "provide_loan_amount"
    if stage == "awaiting_purpose_before_consent" and not is_question and len(q) >= 3:
        return "provide_borrowing_purpose_initial"

    # Explicit loan application / borrowing request (opt for, want, need, take, get, apply for personal/business loan)
    if (
        not is_question
        and any(k in q for k in ("personal loan", "business loan", "loan", "borrow"))
        and any(v in q for v in ("need", "want", "opt", "apply", "take", "get", "looking", "require", "borrow", "rs", "₹", "lakh"))
    ) or any(k in q for k in ("need a personal loan", "need a loan", "want a loan", "apply for a loan", "opt for personal loan", "opt for a personal loan")):
        return "start_loan_application"

    # Answering pending purpose question inside journey (accept any non-question phrase >= 3 chars)
    if stage == "awaiting_purpose" and not is_question and len(q) >= 3:
        return "provide_borrowing_purpose"

    return "unclear_intent"


def _build_scaled_offers(amount: float, tenure: int) -> list[dict[str, Any]]:
    """Scale synthetic offers consistently to the customer's requested amount and tenure."""
    raw_offers = list(load_synthetic_offers().values())
    scaled = []
    for o in raw_offers:
        rate = float(o["interest_rate"])
        proc_pct = float(o["processing_fee_pct"])
        other = float(o.get("other_upfront_charges", 0.0))
        emi = calculate_monthly_emi(amount, rate, tenure)
        proc_fee = round(amount * (proc_pct / 100.0), 2)
        tax = round((proc_fee + other) * GST_RATE, 2)
        upfront = round(proc_fee + other + tax, 2)
        net = round(amount - upfront, 2)
        apr = calculate_apr_pct(net, emi, tenure)
        total_rep = round(emi * tenure, 2)
        scaled.append({
            "offer_id": o["offer_id"],
            "document_id": o["document_id"],
            "lender_name": o["lender_name"],
            "sanctioned_amount": amount,
            "net_disbursement": net,
            "EMI": emi,
            "tenure_months": tenure,
            "interest_rate": rate,
            "interest_rate_type": o["interest_rate_type"],
            "APR": apr,
            "upfront_charges": upfront,
            "total_repayment": total_rep,
            "foreclosure_charge_pct": o["foreclosure_charge_pct"],
            "pdf_url": f"/rag/documents/{o['document_id']}/pdf#page=1",
            "is_illustrative_kfs_amount_different": abs(amount - float(o["sanctioned_amount"])) > 1.0,
            "illustrative_kfs_amount": float(o["sanctioned_amount"]),
        })
    return scaled


def _validate_components(components: list[dict[str, Any]]) -> list[dict[str, Any]]:
    return [c for c in components if c.get("type") in ALLOWED_COMPONENT_TYPES]


def handle_loanmitra_chat(
    conversation_id: str,
    customer_id: str,
    message: str,
    action_id: str | None = None,
    selected_offer_id: str | None = None,
    sim_overrides: dict[str, Any] | None = None,
    consent_granted_state_fn=None,
    use_llm: bool = True,
) -> dict[str, Any]:
    state = _get_conv(conversation_id, customer_id)
    cust = DEMO_CUSTOMERS[state["customer_id"]]
    if selected_offer_id:
        state["selected_offer_id"] = selected_offer_id

    state["history"].append({"role": "user", "content": message})

    # Sync with backend consent state if already granted via /loanmitra/consent
    if consent_granted_state_fn and consent_granted_state_fn(state["customer_id"]):
        state["consent_status"] = True

    intent = _classify_conversational_intent(message, state, action_id=action_id)
    state["active_intent"] = intent
    tools_invoked: list[str] = []
    components: list[dict[str, Any]] = []
    citations: list[dict[str, Any]] = []
    rag_debug: dict[str, Any] = {}
    used_llm = False
    used_fallback = False

    # 1. Cancel / Pause
    if intent == "cancel_or_pause":
        state["previous_journey_stage"] = state["journey_stage"]
        state["journey_stage"] = "paused"
        reply = (
            "No problem—I’ve paused the loan journey and kept your conversation history intact. "
            "Feel free to ask any financial, RBI, or KFS question anytime, or say 'Continue' to resume."
        )
        return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 1a. Farewell → end session gracefully
    if intent == "farewell":
        state["journey_stage"] = "idle"
        reply = f"You're welcome, {cust['name']}! Best of luck with your loan journey. Take care! 🙏"
        return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 1b. Greetings / acknowledgements (never call RAG)
    if intent == "greeting_or_ack":
        return _finalize(
            state,
            intent,
            f"Hi {cust['name']}! Ask me any loan, APR, KFS, or RBI question, or tell me if you'd like to explore a personal loan.",
            components,
            citations,
            tools_invoked,
            rag_debug,
            used_llm,
            used_fallback,
        )

    # 2. Resume previous journey
    if intent == "resume_journey":
        resumed = state.get("previous_journey_stage") or state.get("journey_stage") or "idle"
        if resumed in ("idle", "paused"):
            resumed = "assessment" if state["consent_status"] else "consent_pending"
        state["journey_stage"] = resumed
        intent = (
            "compare_offers"
            if resumed == "offer_comparison"
            else "financial_scenario_simulation"
            if resumed in ("simulation", "plan_confirmation")
            else "financial_health_assessment"
            if resumed == "assessment"
            else "start_loan_application"
        )

    # 3. RAG-answered questions (General, Paytm, RBI, Lender Policy) — NEVER resets journey_stage!
    if intent in ("general_financial_question", "paytm_policy_question", "rbi_regulatory_question", "lender_policy_question"):
        if state["journey_stage"] not in ("idle", "paused"):
            state["previous_journey_stage"] = state["journey_stage"]
        orch = FinPathAgentOrchestrator()
        tools_invoked.append("search_knowledge_base")
        rag_res = orch.handle_query(
            query=message,
            history=state["history"][-4:],
            customer_session_id="demo_session_rahul",
            use_llm=use_llm,
        )
        used_llm = rag_res.get("provider") not in (None, "deterministic_fallback")
        used_fallback = not used_llm
        citations = rag_res.get("citations", [])
        if rag_res.get("source_cards"):
            components.append({"type": "layered_sources", "data": {"cards": rag_res["source_cards"], "evidence_status": rag_res["evidence_status"]}})
        rag_debug = {
            "retrieved_doc_ids": [c["metadata"]["document_id"] for c in rag_res.get("retrieved_chunks", [])],
            "chunk_count": len(rag_res.get("retrieved_chunks", [])),
        }
        reply = rag_res["answer"]
        if state["previous_journey_stage"] and state["previous_journey_stage"] not in ("idle", "paused"):
            btn = (
                {"id": "compare_offers", "label": "Show lender options"}
                if state["previous_journey_stage"] == "offer_comparison"
                else {"id": "continue_plan", "label": "Okay, continue with my previous plan"}
            )
            components.append({"type": "action_buttons", "data": {"actions": [btn]}})
        return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 4. Offer Auditor / KFS questions (supports single offer OR "compare all 3")
    if intent == "offer_auditor_request":
        q_low = message.lower()
        wants_all = any(k in q_low for k in ("all 3", "all three", "compare all", "audit all", "every offer", "the 3"))
        if wants_all:
            tools_invoked.append("audit_loan_offer")
            all_offers = list(load_synthetic_offers().values())
            summaries = []
            for off in all_offers:
                res = audit_offer(off["offer_id"])
                components.append({"type": "offer_audit", "data": res})
                flagged = [c for c in res.get("checks", []) if c.get("severity") != "information"]
                summaries.append(f"• {res['lender_name']}: {res['overall_status'].replace('_', ' ')} ({len(flagged)} item(s) flagged)")
            if state["previous_journey_stage"] == "offer_comparison" or state["journey_stage"] == "offer_comparison":
                components.append({
                    "type": "action_buttons",
                    "data": {"actions": [{"id": "compare_offers", "label": "Show lender options"}]},
                })
            reply = "I audited all 3 lender offers against their Key Fact Statements (KFS):\n" + "\n".join(summaries)
            return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

        oid = state["selected_offer_id"] or "offer_gamma_001"
        orch = FinPathAgentOrchestrator()
        tools_invoked.extend(["audit_loan_offer", "search_selected_offer_kfs", "search_knowledge_base"])
        rag_res = orch.handle_query(
            query=message,
            history=state["history"][-4:],
            selected_offer_id=oid,
            customer_session_id="demo_session_rahul",
            use_llm=use_llm,
        )
        used_llm = rag_res.get("provider") not in (None, "deterministic_fallback")
        used_fallback = not used_llm
        citations = rag_res.get("citations", [])
        if rag_res.get("audit_findings"):
            components.append({"type": "offer_audit", "data": rag_res["audit_findings"]})
        if rag_res.get("source_cards"):
            components.append({"type": "layered_sources", "data": {"cards": rag_res["source_cards"], "evidence_status": rag_res["evidence_status"]}})
        rag_debug = {
            "retrieved_doc_ids": [c["metadata"]["document_id"] for c in rag_res.get("retrieved_chunks", [])],
            "chunk_count": len(rag_res.get("retrieved_chunks", [])),
        }
        return _finalize(state, intent, rag_res["answer"], components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 5. Start loan application / follow-up amount & purpose / PAN & Aadhaar KYC -> ask missing info naturally
    if intent in ("start_loan_application", "provide_loan_amount", "provide_borrowing_purpose_initial", "submit_kyc"):
        amt = None if intent == "submit_kyc" else _extract_amount(message)
        ten = None if intent == "submit_kyc" else _extract_tenure(message)
        if intent == "submit_kyc":
            pan_m = re.search(r"\b([A-Z]{5}\d{4}[A-Z])\b", message, re.I)
            aad_m = re.search(r"\b(\d{4}[\s-]?\d{4}[\s-]?\d{4})\b", message)
            if pan_m:
                state["pan_number"] = pan_m.group(1).upper()
            if aad_m:
                state["aadhaar_number"] = aad_m.group(1).replace(" ", "").replace("-", "")
            if not state.get("pan_number"):
                state["pan_number"] = "ABCDE1234F"
            if not state.get("aadhaar_number"):
                state["aadhaar_number"] = "XXXX-XXXX-4821"
            state["kyc_verified"] = True
        elif intent == "provide_borrowing_purpose_initial":
            state["borrowing_purpose"] = message.strip(" .?!")
        else:
            msg_no_loan_for = re.sub(r"\bfor\s+(?:a\s+)?(?:personal\s+|business\s+)?loans?\b", "", message, flags=re.I)
            for cand in re.findall(r"\bfor\s+(?:my\s+)?([a-z0-9'’\s-]{3,50})", msg_no_loan_for, re.I):
                cleaned_p = cand.strip(" .?!")
                if cleaned_p:
                    state["borrowing_purpose"] = cleaned_p
                    break
        if amt:
            state["requested_loan_amount"] = amt
            state["simulation_parameters"]["new_loan_amount"] = amt
        if ten:
            state["simulation_parameters"]["new_tenure_months"] = ten

        if not state["requested_loan_amount"]:
            state["journey_stage"] = "awaiting_amount"
            return _finalize(
                state,
                intent,
                f"I can help with your personal loan request, {cust['name']}. How much loan amount are you looking for?",
                components,
                citations,
                tools_invoked,
                rag_debug,
                used_llm,
                used_fallback,
            )

        if not state["borrowing_purpose"]:
            state["journey_stage"] = "awaiting_purpose_before_consent"
            return _finalize(
                state,
                intent,
                f"Got it—Rs. {state['requested_loan_amount']:,.0f}. What do you need this loan for (e.g., medical emergency, wedding, business, or managing existing EMIs)?",
                components,
                citations,
                tools_invoked,
                rag_debug,
                used_llm,
                used_fallback,
            )

        if not state.get("kyc_verified"):
            state["journey_stage"] = "kyc_pending"
            components.append({
                "type": "kyc_pan_aadhaar_card",
                "data": {
                    "customer_name": cust["name"],
                    "default_pan": state.get("pan_number") or "ABCDE1234F",
                    "default_aadhaar": state.get("aadhaar_number") or "4821 9012 3456",
                    "disclaimer": SIMULATED_PROVIDER_LABEL,
                },
            })
            reply = (
                f"Great—Rs. {state['requested_loan_amount']:,.0f} for {state['borrowing_purpose']}. "
                f"Before proceeding with your loan process, please enter and verify your PAN and Aadhaar details below."
            )
            return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

        if not state["consent_status"]:
            state["journey_stage"] = "consent_pending"
            req_amt = state["requested_loan_amount"]
            components.append({
                "type": "consent_card",
                "data": {
                    "customer_id": cust["customer_id"],
                    "customer_name": cust["name"],
                    "sources": [
                        "Simulated Credit Bureau records",
                        "Simulated 6-month Bank Transaction history (AA)",
                        "Simulated Existing Lender statements",
                    ],
                    "disclaimer": SIMULATED_PROVIDER_LABEL,
                },
            })
            components.append({
                "type": "action_buttons",
                "data": {"actions": [{"id": "grant_consent", "label": "Grant Simulated Consent"}]},
            })
            reply = (
                f"PAN & Aadhaar verified! Now please grant simulated consent so I can review your credit report, "
                f"bank transactions, and existing loan statements for your Rs. {req_amt:,.0f} request."
            )
            return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 6. Grant Consent -> Reconstruct profile & detect existing loans (optional assessment!)
    if intent == "grant_consent" or (
        intent in ("start_loan_application", "provide_loan_amount", "provide_borrowing_purpose_initial", "submit_kyc")
        and state["consent_status"]
    ):
        state["consent_status"] = True
        tools_invoked.append("reconstruct_financial_profile")
        profile = reconstruct_financial_profile(cust)
        state["financial_profile"] = profile
        state["journey_stage"] = "existing_loan_detected" if profile["active_loans_count"] > 0 else "assessment"

        if profile["active_loans_count"] > 0:
            emi = profile["total_monthly_emi"]
            components.append({
                "type": "action_buttons",
                "data": {
                    "actions": [
                        {"id": "estimate_capacity", "label": "Estimate my borrowing capacity"},
                        {"id": "continue_application", "label": "Continue with loan application"},
                    ]
                },
            })
            reply = (
                f"I noticed that you already have {profile['active_loans_count']} active loan(s) with a "
                f"monthly EMI of Rs. {emi:,.0f}. Before applying for another loan, would you like me to "
                f"estimate how much additional repayment your finances could comfortably support, or would you "
                f"prefer to continue with your loan application?"
            )
        else:
            reply = "Simulated consent verified. Would you like me to run a financial capacity estimate or show demo lender offers?"
        return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 7. Financial Health Assessment (Dynamic inside chat)
    if intent == "financial_health_assessment":
        if not state["consent_status"]:
            state["journey_stage"] = "consent_pending"
            components.append({"type": "consent_card", "data": {"customer_id": cust["customer_id"], "customer_name": cust["name"], "sources": ["Credit bureau records", "Bank transaction history", "Existing loan statements"], "disclaimer": SIMULATED_PROVIDER_LABEL}})
            components.append({"type": "action_buttons", "data": {"actions": [{"id": "grant_consent", "label": "Grant Simulated Consent"}]}})
            return _finalize(state, intent, "Please grant simulated consent first so I can reconstruct your financial profile.", components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

        tools_invoked.extend(["reconstruct_financial_profile", "detect_debt_pressure"])
        profile = reconstruct_financial_profile(cust)
        state["financial_profile"] = profile
        state["assessment_status"] = "completed"
        state["journey_stage"] = "awaiting_purpose"
        sim = simulate_strategies(cust, profile, **state["simulation_parameters"])
        findings = detect_debt_pressure(cust, profile, sim)

        components.append({"type": "financial_health", "data": {"profile": profile}})
        components.append({"type": "debt_pressure_findings", "data": {"findings": findings}})
        components.append({
            "type": "action_buttons",
            "data": {
                "actions": [
                    {"id": "continue_application", "label": "Continue application"},
                    {"id": "cancel_journey", "label": "Cancel"},
                ]
            },
        })
        purpose_note = (
            f"Since you mentioned this is for {state['borrowing_purpose']}, tap Continue application to compare lender offers."
            if state.get("borrowing_purpose")
            else "Is the new loan for an emergency, a planned expense, or repayment of existing debt?"
        )
        reply = (
            f"Your average monthly income is Rs. {profile['average_monthly_income']:,.0f}. "
            f"However, your lowest observed month was Rs. {profile['lowest_observed_monthly_income']:,.0f}, "
            f"compared to Rs. {profile['essential_monthly_expenses']:,.0f} essential expenses and Rs. {profile['total_monthly_emi']:,.0f} existing EMI. "
            f"{purpose_note}"
        )
        return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 8. Purpose provided OR Financial Scenario Simulation (including natural-language param changes!)
    if intent in ("provide_borrowing_purpose", "financial_scenario_simulation", "modify_plan"):
        if intent == "provide_borrowing_purpose":
            state["borrowing_purpose"] = message.strip()
        if not state["consent_status"]:
            state["consent_status"] = True
        profile = state["financial_profile"] or reconstruct_financial_profile(cust)
        state["financial_profile"] = profile

        sp = state["simulation_parameters"]
        if sim_overrides:
            sp.update({k: v for k, v in sim_overrides.items() if v is not None})
        amt = _extract_amount(message)
        ten = _extract_tenure(message)
        drop = _extract_income_drop(message)
        if "medical" in message.lower() or "unexpected" in message.lower() or "expense" in message.lower():
            if amt and amt <= 50000:
                sp["unexpected_expense"] = amt
                amt = None
        if amt:
            sp["new_loan_amount"] = amt
            state["requested_loan_amount"] = amt
        if ten:
            sp["new_tenure_months"] = ten
        if drop is not None:
            sp["income_drop_pct"] = drop

        tools_invoked.append("simulate_strategies")
        sim = simulate_strategies(cust, profile, **sp)
        state["journey_stage"] = "plan_confirmation"

        sb = sim["strategies"]["additional_loan"]
        custom_offer = _build_scaled_offers(float(sp["new_loan_amount"]), int(sp["new_tenure_months"]))[0]
        components.append({"type": "strategy_comparison", "data": {"strategies": sim["strategies"]}})
        components.append({
            "type": "action_buttons",
            "data": {
                "actions": [
                    {"id": "proceed_customized_offer", "label": f"Go with customized offer (₹{custom_offer['EMI']:,.0f}/mo)"},
                    {"id": "compare_offers", "label": "Choose from available lenders"},
                    {"id": "cancel_journey", "label": "Not now"},
                ]
            },
        })
        reply = (
            f"Your customized plan for Rs. {sp['new_loan_amount']:,.0f} over {sp['new_tenure_months']} months "
            f"has an estimated EMI of Rs. {sb['additional_emi']:,.0f}/mo (combined EMI Rs. {sb['monthly_emi']:,.0f}/mo) "
            f"and {sb['historical_deficit_months']} historical deficit month(s). "
            f"Would you like to go with this customized offer, or choose from available lenders?"
        )
        return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 9. Skip assessment or Compare Offers -> Dynamic Neutral Offer Presentation with clear comparison
    if intent in ("skip_assessment", "compare_offers"):
        state["journey_stage"] = "offer_comparison"
        state["previous_journey_stage"] = "offer_comparison"
        req_amt = float(state["requested_loan_amount"] or state["simulation_parameters"]["new_loan_amount"])
        req_ten = int(state["simulation_parameters"]["new_tenure_months"])
        tools_invoked.append("build_scaled_offers")
        offers = _build_scaled_offers(req_amt, req_ten)
        best_apr = min(offers, key=lambda o: o["APR"])
        low_fee = min(offers, key=lambda o: o["upfront_charges"])
        components.append({
            "type": "loan_offer_comparison",
            "data": {
                "disclaimer": SIMULATED_KFS_LABEL,
                "requested_amount": req_amt,
                "tenure_months": req_ten,
                "offers": offers,
            },
        })
        components.append({
            "type": "action_buttons",
            "data": {
                "actions": [
                    {"id": "cancel_journey", "label": "Cancel"},
                ]
            },
        })
        reply = (
            f"Here are your lender options for Rs. {req_amt:,.0f} over {req_ten} months:\n"
            f"• Best overall cost: {best_apr['lender_name']} has the lowest APR ({best_apr['APR']}%) and lowest EMI (Rs. {best_apr['EMI']:,.0f}/mo).\n"
            f"• Lowest upfront fee: {low_fee['lender_name']} has Rs. {low_fee['upfront_charges']:,.0f} upfront charges.\n"
            f"Feel free to ask any questions about any lender or KFS—when ready, tap 'Select & Start' or say 'show me options'!"
        )
        return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # 10. Final Proceed Flow -> Bank Account -> Live Selfie -> Loading & Done!
    if intent in ("proceed_with_plan", "proceed_customized_offer", "select_bank", "submit_selfie"):
        req_amt = float(state["requested_loan_amount"] or state["simulation_parameters"]["new_loan_amount"])
        req_ten = int(state["simulation_parameters"]["new_tenure_months"])
        offers = _build_scaled_offers(req_amt, req_ten)
        chosen = next((o for o in offers if o["offer_id"] == state["selected_offer_id"]), offers[0])

        if intent == "select_bank":
            state["bank_selected"] = True
            # If bank label wasn't set by action_id prefix, default to primary HDFC account
            if not state.get("selected_bank_label"):
                state["selected_bank_label"] = "bank_hdfc_4821"

        if not state.get("bank_selected") and intent != "submit_selfie":
            state["journey_stage"] = "bank_pending"
            components.append({
                "type": "bank_account_selector",
                "data": {
                    "accounts": [
                        {
                            "id": "bank_hdfc_4821",
                            "bank_name": "HDFC Bank",
                            "account_type": "Savings",
                            "masked_number": "•••• 4821",
                            "ifsc": "HDFC0000123",
                            "is_primary": True,
                        },
                        {
                            "id": "bank_icici_9104",
                            "bank_name": "ICICI Bank",
                            "account_type": "Savings",
                            "masked_number": "•••• 9104",
                            "ifsc": "ICIC0000456",
                            "is_primary": False,
                        },
                    ],
                },
            })
            reply = (
                f"Great choice—{chosen['lender_name']} (Rs. {chosen['sanctioned_amount']:,.0f} at Rs. {chosen['EMI']:,.0f}/mo). "
                f"Please select or add the bank account where you'd like to receive disbursement."
            )
            return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

        if intent != "submit_selfie" and not state.get("selfie_verified"):
            state["journey_stage"] = "selfie_pending"
            components.append({
                "type": "selfie_kyc_card",
                "data": {
                    "customer_name": cust["name"],
                    "selected_offer": chosen,
                    "disclaimer": SIMULATED_PROVIDER_LABEL,
                },
            })
            reply = (
                f"Bank account selected! Now please capture a quick live selfie to submit your "
                f"{chosen['lender_name']} loan application."
            )
            return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

        state["selfie_verified"] = True
        state["journey_stage"] = "handoff"
        state["customer_confirmations"].append("confirmed_simulated_handoff")
        ref_id = f"LM-{cust['customer_id'][-4:].upper()}-2026"
        raw_bank = state.get("selected_bank_label") or "bank_hdfc_4821"
        if "icici" in raw_bank.lower():
            bank_name, bank_masked = "ICICI Bank", "•••• 9104"
        elif "hdfc" in raw_bank.lower():
            bank_name, bank_masked = "HDFC Bank", "•••• 4821"
        else:
            bank_name, bank_masked = raw_bank, "•••• 4821"
        components.append({
            "type": "disbursement_success",
            "data": {
                "status": "submitted",
                "reference_id": ref_id,
                "lender_name": chosen["lender_name"],
                "disbursed_amount": chosen["net_disbursement"],
                "sanctioned_amount": chosen["sanctioned_amount"],
                "emi": chosen["EMI"],
                "tenure_months": chosen["tenure_months"],
                "apr": chosen["APR"],
                "bank_name": bank_name,
                "bank_account_masked": bank_masked,
                "bank_label": f"{bank_name} {bank_masked}",
                "customer_name": cust["name"],
                "selected_offer": chosen,
                "disclaimer": "SIMULATED APPLICATION SUBMITTED — NO REAL LOAN SANCTION OR DISBURSEMENT",
            },
        })
        reply = (
            f"Success! Your simulated loan application ({ref_id}) with {chosen['lender_name']} is complete: "
            f"Rs. {chosen['sanctioned_amount']:,.0f} over {chosen['tenure_months']} months "
            f"(EMI Rs. {chosen['EMI']:,.0f}/mo, Net Disbursement Rs. {chosen['net_disbursement']:,.0f})."
        )
        return _finalize(state, intent, reply, components, citations, tools_invoked, rag_debug, used_llm, used_fallback)

    # Unclear intent fallback
    return _finalize(
        state,
        "unclear_intent",
        "Could you clarify what you need help with? You can ask any financial/RBI/KFS question (e.g., 'What is APR?') or say 'I need a personal loan of Rs. 50,000'.",
        components,
        citations,
        tools_invoked,
        rag_debug,
        used_llm,
        used_fallback,
    )


def _finalize(
    state: dict[str, Any],
    intent: str,
    message: str,
    components: list[dict[str, Any]],
    citations: list[dict[str, Any]],
    tools_invoked: list[str],
    rag_debug: dict[str, Any],
    used_llm: bool,
    used_fallback: bool,
) -> dict[str, Any]:
    validated = _validate_components(components)
    state["history"].append({"role": "assistant", "content": message})
    _save_persisted_convs()
    logger.info(
        "loanmitra_chat conv=%s intent=%s stage=%s tools=%s docs=%s chunks=%s llm=%s fallback=%s",
        state["conversation_id"],
        intent,
        state["journey_stage"],
        tools_invoked,
        rag_debug.get("retrieved_doc_ids", []),
        rag_debug.get("chunk_count", 0),
        used_llm,
        used_fallback,
    )
    return {
        "conversation_id": state["conversation_id"],
        "customer_id": state["customer_id"],
        "intent": intent,
        "journey_stage": state["journey_stage"],
        "message": message,
        "components": validated,
        "citations": citations,
        "available_actions": [
            a
            for c in validated
            if c["type"] == "action_buttons"
            for a in c["data"].get("actions", [])
        ],
        "debug": {
            "routed_intent": intent,
            "tools_invoked": tools_invoked,
            "retrieved_doc_ids": rag_debug.get("retrieved_doc_ids", []),
            "chunk_count": rag_debug.get("chunk_count", 0),
            "citation_count": len(citations),
            "used_llm": used_llm,
            "used_fallback": used_fallback,
        },
    }
