from __future__ import annotations

import logging
import time
from typing import Any

from app.rag.config import (
    ACTIVE_COLLECTIONS,
    CUSTOMER_OFFER_COLLECTION,
    DENSE_TOP_K,
    FINAL_TOP_K,
    REFERENCE_COLLECTION,
    RRF_K,
    SPARSE_TOP_K,
)
from app.rag.embeddings import EmbeddingProvider, get_embedding_provider
from app.rag.vectorstore import VectorStoreManager

logger = logging.getLogger("finpath.rag.retriever")


def detect_query_filters(query: str) -> dict[str, Any]:
    q = query.lower()
    filters: dict[str, Any] = {
        "lender_id": None,
        "unavailable_lender": None,
        "unavailable_topic": None,
        "collections": list(ACTIVE_COLLECTIONS),
        "priority_category": None,
        "product_priority": "personal_loan",
    }

    if "hero fincorp" in q or "herofincorp" in q or "hfcl" in q:
        filters["lender_id"] = "hero_fincorp"
        filters["priority_category"] = "LENDER_POLICY"
        if not any(k in q for k in ("rbi", "paytm")):
            filters["collections"] = ["lender_policies"]
    elif "tata capital" in q or "tatacapital" in q:
        filters["lender_id"] = "tata_capital"
        filters["priority_category"] = "LENDER_POLICY"
        if not any(k in q for k in ("rbi", "paytm")):
            filters["collections"] = ["lender_policies"]
    elif "aditya birla" in q and "insurance" not in q and "abhic" not in q:
        filters["unavailable_lender"] = "aditya_birla_finance"
    elif "yes bank" in q:
        filters["unavailable_lender"] = "yes_bank"
    elif "ruloans" in q:
        filters["unavailable_lender"] = "ruloans"

    if any(k in q for k in ("rbi", "reserve bank", "master direction", "circular", "penal charge", "capitalis", "cooling-off", "cooling off", "prepayment", "pre-payment")):
        filters["priority_category"] = filters["priority_category"] or "RBI_REGULATORY"
        if ("rbi" in q or "reserve bank" in q) and not filters["lender_id"] and not any(k in q for k in ("paytm", "kfs", "offer")):
            filters["collections"] = ["regulatory_knowledge"]
        elif ("rbi" in q or "reserve bank" in q) and not filters["lender_id"] and "paytm" not in q:
            filters["collections"] = ["regulatory_knowledge"]
    elif any(k in q for k in ("paytm", "one97", "privacy", "data", "consent", "bureau")):
        filters["priority_category"] = filters["priority_category"] or "PAYTM_PLATFORM"
        if ("paytm" in q or "one97" in q) and not filters["lender_id"] and "rbi" not in q:
            filters["collections"] = ["platform_knowledge", "customer_faqs"]

    if "merchant loan" in q or "ranking logic" in q:
        filters["product_priority"] = "merchant_loan"
        if "ranking" in q:
            filters["unavailable_topic"] = "paytm_merchant_loan_ranking_logic"

    return filters


def reciprocal_rank_fusion(
    dense_lists: list[list[dict[str, Any]]],
    sparse_lists: list[list[dict[str, Any]]],
    k: int = RRF_K,
    top_n: int = FINAL_TOP_K,
) -> list[dict[str, Any]]:
    """Merge ranked dense and sparse candidate lists using RRF with deduplication."""
    scores: dict[str, float] = {}
    items: dict[str, dict[str, Any]] = {}

    for lst in dense_lists:
        for rank, item in enumerate(lst, 1):
            cid = item["chunk_id"]
            scores[cid] = scores.get(cid, 0.0) + 1.0 / (k + rank)
            if cid not in items:
                items[cid] = dict(item)
            else:
                items[cid]["dense_score"] = max(
                    items[cid].get("dense_score", 0.0), item.get("dense_score", 0.0)
                )

    for lst in sparse_lists:
        for rank, item in enumerate(lst, 1):
            cid = item["chunk_id"]
            scores[cid] = scores.get(cid, 0.0) + 1.0 / (k + rank)
            if cid not in items:
                items[cid] = dict(item)
            items[cid]["bm25_score"] = max(
                items[cid].get("bm25_score", 0.0), item.get("bm25_score", 0.0)
            )

    fused = []
    for cid, rrf_score in sorted(scores.items(), key=lambda x: x[1], reverse=True):
        entry = items[cid]
        entry["rrf_score"] = round(rrf_score, 6)
        fused.append(entry)
    return fused[:top_n]


class HybridRetriever:
    """Dense + BM25 + RRF hybrid retriever with source-category and offer isolation."""

    def __init__(
        self,
        store: VectorStoreManager | None = None,
        embedder: EmbeddingProvider | None = None,
    ) -> None:
        self.embedder = embedder or get_embedding_provider()
        self.store = store or VectorStoreManager(embedder=self.embedder)

    def retrieve(
        self,
        query: str,
        mode: str = "hybrid",
        top_k: int = FINAL_TOP_K,
        dense_top_k: int = DENSE_TOP_K,
        sparse_top_k: int = SPARSE_TOP_K,
        rrf_k: int = RRF_K,
        collections: list[str] | None = None,
        include_reference: bool = False,
        offer_id: str | None = None,
        compare_offer_ids: list[str] | None = None,
        customer_session_id: str | None = None,
        min_dense_sim: float = 0.35,
    ) -> dict[str, Any]:
        t0 = time.perf_counter()
        filters = detect_query_filters(query)
        target_cols = list(collections or filters["collections"])
        if include_reference and REFERENCE_COLLECTION not in target_cols:
            target_cols.append(REFERENCE_COLLECTION)
        if not include_reference:
            target_cols = [c for c in target_cols if c != REFERENCE_COLLECTION]

        if filters["unavailable_lender"]:
            return {
                "chunks": [],
                "filters": filters,
                "latency_ms": round((time.perf_counter() - t0) * 1000, 2),
                "mode": mode,
            }

        query_vec = self.embedder.embed_query(query) if mode in ("dense", "hybrid") else None

        all_dense: list[dict[str, Any]] = []
        all_sparse: list[dict[str, Any]] = []

        # 1. Retrieve from active knowledge collections
        for cname in target_cols:
            if cname == CUSTOMER_OFFER_COLLECTION:
                continue
            where = None
            lender_filter = None
            if cname == "lender_policies" and filters["lender_id"]:
                where = {"lender_id": filters["lender_id"]}
                lender_filter = filters["lender_id"]

            if mode in ("dense", "hybrid") and query_vec is not None:
                d_res = self.store.query_dense(cname, query_vec, top_k=dense_top_k, where=where)
                all_dense.extend(x for x in d_res if x.get("dense_score", 0.0) >= min_dense_sim)

            if mode in ("bm25", "hybrid"):
                s_res = self.store.query_sparse(cname, query, top_k=sparse_top_k, lender_id=lender_filter)
                all_sparse.extend(s_res)

        all_dense.sort(key=lambda x: x["dense_score"], reverse=True)
        all_sparse.sort(key=lambda x: x["bm25_score"], reverse=True)
        dense_lists = [all_dense[:dense_top_k]] if all_dense else []
        sparse_lists = [all_sparse[:sparse_top_k]] if all_sparse else []

        if mode == "dense":
            chunks = all_dense[:top_k]
        elif mode == "bm25":
            chunks = all_sparse[:top_k]
        else:
            chunks = reciprocal_rank_fusion(dense_lists, sparse_lists, k=rrf_k, top_n=top_k)

        # 2. Retrieve from isolated customer_offer_kfs when offer_id(s) provided (strict session + offer isolation)
        allowed_offers = list(compare_offer_ids or ([offer_id] if offer_id else []))
        offer_chunks: list[dict[str, Any]] = []
        if allowed_offers:
            kfs_where: dict[str, Any] = (
                {"offer_id": allowed_offers[0]}
                if len(allowed_offers) == 1
                else {"offer_id": {"$in": allowed_offers}}
            )
            if customer_session_id:
                kfs_where = {"$and": [kfs_where, {"customer_session_id": customer_session_id}]}

            if query_vec is not None:
                kfs_dense = self.store.query_dense(
                    CUSTOMER_OFFER_COLLECTION,
                    query_vec,
                    top_k=4,
                    where=kfs_where,
                )
                offer_chunks.extend(kfs_dense)
            # Filter sparse strictly by allowed_offers and session
            kfs_sparse = self.store.query_sparse(CUSTOMER_OFFER_COLLECTION, query, top_k=6)
            for sc in kfs_sparse:
                m = sc.get("metadata", {})
                if m.get("offer_id") in allowed_offers and (
                    not customer_session_id or m.get("customer_session_id") == customer_session_id
                ):
                    offer_chunks.append(sc)

            # Deduplicate offer_chunks and keep top 2
            seen_o = set()
            dedup_offer = []
            for oc in offer_chunks:
                if oc["chunk_id"] not in seen_o:
                    seen_o.add(oc["chunk_id"])
                    dedup_offer.append(oc)
            offer_chunks = dedup_offer[:2]

        # Prioritize lender_policies or priority_category
        if filters["lender_id"]:
            lid = filters["lender_id"]
            chunks.sort(key=lambda c: (0 if c.get("metadata", {}).get("lender_id") == lid else 1))
        elif filters["priority_category"] == "RBI_REGULATORY":
            chunks.sort(key=lambda c: (0 if c.get("collection") == "regulatory_knowledge" else 1))
        elif filters["priority_category"] == "PAYTM_PLATFORM":
            chunks.sort(key=lambda c: (0 if c.get("collection") in ("platform_knowledge", "customer_faqs") else 1))

        # Merge offer_chunks at the front when offer is selected
        if offer_chunks:
            combined = offer_chunks + [c for c in chunks if c["chunk_id"] not in {o["chunk_id"] for o in offer_chunks}]
            chunks = combined[: max(top_k, len(offer_chunks) + 3)]

        latency_ms = round((time.perf_counter() - t0) * 1000, 2)
        return {
            "chunks": chunks,
            "filters": filters,
            "latency_ms": latency_ms,
            "mode": mode,
        }
