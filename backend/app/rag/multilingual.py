from __future__ import annotations

import re
from typing import Any

_HINGLISH_MARKERS = {
    "kya", "kyun", "kyu", "kaise", "kitna", "kitni", "kitne", "isme", "koi",
    "hai", "hain", "hoga", "hogi", "honge", "kar", "karna", "karne", "diya",
    "mila", "milega", "paisa", "paise", "kam", "jyada", "zyada", "extra",
    "lagega", "lagegi", "chahiye", "chahie", "sakta", "sakti", "nahi", "nhi",
    "toh", "agar", "mera", "meri", "mere", "apna", "batao", "bataiye",
    "samjhao", "catch", "lena", "dukan", "vyapar", "byaj", "khata", "band",
    "jaldi", "pehle", "baad", "mahine", "saal", "maaf", "jurmana", "charge",
}

_PHRASE_REWRITES: list[tuple[re.Pattern[str], str]] = [
    (
        re.compile(r"\b(isme\s+kuch\s+catch\s+hai\s+kya|kuch\s+catch|hidden\s+catch|koi\s+catch)\b", re.I),
        "Identify potential disadvantages, hidden or additional charges, repayment risks, penal charges and foreclosure conditions in this selected loan offer.",
    ),
    (
        re.compile(r"\b(kyun\s+kam\s+paisa\s+mila|kam\s+paisa\s+kyun|net\s+amount\s+kam)\b", re.I),
        "Why is my net disbursement amount lower than the sanctioned loan amount due to processing fees, upfront charges and GST deductions?",
    ),
    (
        re.compile(r"\b(emi\s+miss|kist\s+miss|emi\s+nahi\s+bhari|emi\s+bounce)\b", re.I),
        "What happens if I miss an EMI payment, penal charges, bounce charges and credit score impact?",
    ),
    (
        re.compile(r"\b(hidden\s+charges|extra\s+paisa|chupa\s+hua\s+charge|faltu\s+charge)\b", re.I),
        "Are there any hidden charges, processing fees, penal charges or contingent fees disclosed in the KFS?",
    ),
    (
        re.compile(r"\b(foreclosure|jaldi\s+band|pehle\s+band|jaldi\s+loan\s+close|close\s+karne\s+pe)\b", re.I),
        "What are the foreclosure and prepayment charges or conditions for closing the loan early?",
    ),
    (
        re.compile(r"\b(prepayment\s+karne\s+pe|prepayment)\b", re.I),
        "What are the Pre-payment Charges on Loans Directions and prepayment rules?",
    ),
    (
        re.compile(r"\b(cooling[\s-]?off|cancel\s+karna|wapas\s+karna|exit\s+karna)\b", re.I),
        "What is the digital lending cooling-off period and how can I cancel or exit the loan after disbursement?",
    ),
    (
        re.compile(r"\b(apr\s+kya\s+hai|apr\s+zyada\s+kyun|interest\s+rate\s+aur\s+apr)\b", re.I),
        "What is Annual Percentage Rate APR and why is APR different from the nominal interest rate?",
    ),
    (
        re.compile(r"\b(kyc\s+kyun|aadhaar|pan\s+kyun|documents?\s+kya\s+chahiye)\b", re.I),
        "What documents are required for loan application and why is KYC verification, PAN and Aadhaar needed?",
    ),
    (
        re.compile(r"\b(data\s+share|privacy|personal\s+info|cibil|credit\s+score)\b", re.I),
        "How does Paytm share personal data with lending partners and access credit bureau information?",
    ),
    (
        re.compile(r"\b(complaint|shikayat|grievance|nodal\s+officer)\b", re.I),
        "How do I raise a complaint or escalate a grievance under the grievance redressal policy?",
    ),
]

_WORD_GLOSSARY: dict[str, str] = {
    "kyun": "why",
    "kyu": "why",
    "kya": "what",
    "kaise": "how",
    "kitna": "how much",
    "paisa": "amount money",
    "paise": "amount money",
    "kam": "lower less",
    "zyada": "higher more",
    "jyada": "higher more",
    "byaj": "interest rate",
    "jurmana": "penal charge penalty",
    "mahine": "months",
    "saal": "years",
    "band": "close foreclose",
    "jaldi": "early",
    "pehle": "early before",
    "nahi": "not",
    "nhi": "not",
    "dukan": "shop business",
    "vyapar": "business",
}


def detect_language(query: str) -> str:
    if re.search(r"[\u0900-\u097F]", query):
        return "hi"
    tokens = set(re.findall(r"[a-zA-Z]+", query.lower()))
    if len(tokens & _HINGLISH_MARKERS) >= 1:
        return "hinglish"
    return "en"


def normalize_query_for_retrieval(query: str) -> dict[str, Any]:
    """Detect language and rewrite Hindi/Hinglish queries into clean English for retrieval."""
    orig = query.strip()
    lang = detect_language(orig)

    if lang == "en":
        return {
            "original_query": orig,
            "detected_language": "en",
            "retrieval_query": orig,
            "was_rewritten": False,
        }

    # Preserve entities (lender names, numbers, Rs./₹ amounts)
    preserved = re.findall(
        r"(?:Hero\s+FinCorp|Tata\s+Capital|Aditya\s+Birla|Demo\s+NBFC\s+\w+|Paytm|RBI|₹\s*[\d,]+|Rs\.?\s*[\d,]+|\b\d+(?:\.\d+)?%?)",
        orig,
        re.I,
    )

    for pat, english_q in _PHRASE_REWRITES:
        if pat.search(orig):
            extra = " ".join(preserved)
            rq = f"{english_q} {extra}".strip() if extra else english_q
            return {
                "original_query": orig,
                "detected_language": lang,
                "retrieval_query": rq,
                "was_rewritten": True,
            }

    # Word-level glossary fallback for arbitrary Hinglish questions
    words = re.findall(r"[A-Za-z0-9₹.%'-]+", orig)
    mapped = [_WORD_GLOSSARY.get(w.lower(), w) for w in words]
    rq = " ".join(mapped)
    return {
        "original_query": orig,
        "detected_language": lang,
        "retrieval_query": rq,
        "was_rewritten": rq.lower() != orig.lower(),
    }
