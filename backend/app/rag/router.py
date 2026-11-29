from __future__ import annotations

import re
from typing import Any


def resolve_conversational_context(
    query: str,
    history: list[dict[str, str]] | None = None,
) -> str:
    """Resolve follow-up queries using prior user turns."""
    q = query.strip()
    if not history:
        return q

    # Check if query is a short follow-up or contains anaphoric references
    word_count = len(q.split())
    has_followup_cue = bool(
        re.search(
            r"\b(what if|and what|how about|what about|that|this|those|them|it|two months|three months|next month|same)\b",
            q.lower(),
        )
    )
    if word_count <= 10 or has_followup_cue:
        last_user_turns = [
            m.get("content", "").strip()
            for m in history
            if m.get("role") == "user" and m.get("content", "").strip()
        ]
        if last_user_turns:
            prev = last_user_turns[-1]
            if prev.lower() != q.lower():
                return f"{prev} Follow-up: {q}"
    return q


def classify_intent(
    query: str,
    selected_offer_id: str | None = None,
) -> dict[str, Any]:
    """Deterministic + pattern-based query intent classifier."""
    q = query.strip().lower()

    if len(q) < 4 or q in {"hi", "hello", "help", "loan", "ok", "yes", "no"}:
        return {
            "intent": "ambiguous",
            "confidence": "high",
            "reason": "Query is too brief or underspecified; ask for clarification.",
        }

    # KFS explanation with a selected offer
    if selected_offer_id and any(
        kw in q for kw in ("kfs", "offer", "apr", "processing fee", "net disbursement", "emi", "repay", "interest")
    ):
        return {
            "intent": "kfs_explanation",
            "confidence": "high",
            "reason": "Selected offer context combined with KFS/offer terms.",
        }

    # Financial calculation intent (explicit numbers + calculation verbs)
    has_numbers = bool(re.search(r"\d", q))
    calc_kws = ("calculate", "emi for", "monthly payment for", "total interest on", "apr for", "how much emi")
    if has_numbers and any(kw in q for kw in calc_kws):
        return {
            "intent": "financial_calculation",
            "confidence": "high",
            "reason": "Explicit numeric loan calculation request.",
        }

    # Application status
    if any(kw in q for kw in ("application status", "my application", "track my loan", "status of my loan")):
        return {
            "intent": "application_status",
            "confidence": "high",
            "reason": "User is asking about their active loan application status.",
        }

    # Application action
    if any(kw in q for kw in ("apply now", "submit my application", "accept offer", "confirm loan", "withdraw my application")):
        return {
            "intent": "application_action",
            "confidence": "high",
            "reason": "User is requesting a workflow state action.",
        }

    return {
        "intent": "knowledge_question",
        "confidence": "high",
        "reason": "General financial, platform, lender, or regulatory knowledge question.",
    }
