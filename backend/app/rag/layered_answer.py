from __future__ import annotations

from typing import Any

CARD_META = {
    "CUSTOMER_OFFER": ("YOUR OFFER SAYS", "Contract / Selected Offer KFS"),
    "RBI_REGULATORY": ("RBI SAYS", "Official RBI Regulatory Provision"),
    "PAYTM_PLATFORM": ("PAYTM SAYS", "Paytm Platform Documentation"),
    "LENDER_POLICY": ("LENDER POLICY SAYS", "Verified Lender Fair Practices Code"),
}


def _infer_category(chunk: dict[str, Any]) -> str | None:
    m = chunk.get("metadata", {})
    cat = m.get("source_category")
    if cat in CARD_META:
        return cat
    col = chunk.get("collection", "")
    if col == "customer_offer_kfs":
        return "CUSTOMER_OFFER"
    if col == "regulatory_knowledge":
        return "RBI_REGULATORY"
    if col in ("platform_knowledge", "customer_faqs"):
        return "PAYTM_PLATFORM"
    if col == "lender_policies":
        return "LENDER_POLICY"
    return None


def build_layered_source_cards(chunks: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Build up to 4 non-empty source cards (YOUR OFFER, RBI, PAYTM, LENDER POLICY)."""
    grouped: dict[str, list[dict[str, Any]]] = {}
    for ch in chunks:
        cat = _infer_category(ch)
        if not cat:
            continue
        grouped.setdefault(cat, []).append(ch)

    cards: list[dict[str, Any]] = []
    for cat in ("CUSTOMER_OFFER", "RBI_REGULATORY", "PAYTM_PLATFORM", "LENDER_POLICY"):
        items = grouped.get(cat)
        if not items:
            continue
        top = items[0]
        m = top.get("metadata", {})
        title, subtitle = CARD_META[cat]
        doc_id = m.get("document_id", "")
        page_num = int(m.get("page_number", 1))
        excerpt = top.get("text", "").strip()
        if len(excerpt) > 420:
            excerpt = excerpt[:420].rsplit(" ", 1)[0] + "..."

        cards.append(
            {
                "category": cat,
                "card_title": title,
                "subtitle": subtitle,
                "source_name": m.get("source_name", ""),
                "document_id": doc_id,
                "page_number": page_num,
                "section": m.get("section", ""),
                "organisation": m.get("organisation", ""),
                "effective_date": m.get("effective_date", ""),
                "document_version": m.get("document_version", ""),
                "is_synthetic": bool(m.get("is_synthetic", False)),
                "pdf_url": f"/rag/documents/{doc_id}/pdf#page={page_num}",
                "excerpt": excerpt,
            }
        )
    return cards
