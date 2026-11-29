from __future__ import annotations

import json
import logging
import pickle
import re
from collections import defaultdict
from pathlib import Path
from typing import Any

import chromadb
from rank_bm25 import BM25Okapi

from app.rag.config import (
    ALL_COLLECTIONS,
    BM25_DIR,
    CHROMA_DIR,
    EMBEDDING_MODEL_NAME,
    EMBEDDING_MODEL_VERSION,
    PROCESSED_CHUNKS_DIR,
)
from app.rag.embeddings import EmbeddingProvider, get_embedding_provider

logger = logging.getLogger("finpath.rag.vectorstore")


def tokenize_for_bm25(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+(?:[._-][a-z0-9]+)*", text.lower())


class VectorStoreManager:
    """Manages persistent ChromaDB collections and matching BM25 lexical indexes."""

    def __init__(
        self,
        chroma_dir: Path = CHROMA_DIR,
        bm25_dir: Path = BM25_DIR,
        embedder: EmbeddingProvider | None = None,
    ) -> None:
        self.chroma_dir = chroma_dir
        self.bm25_dir = bm25_dir
        self.chroma_dir.mkdir(parents=True, exist_ok=True)
        self.bm25_dir.mkdir(parents=True, exist_ok=True)
        self.embedder = embedder or get_embedding_provider()
        self.client = chromadb.PersistentClient(path=str(self.chroma_dir))

    def _get_or_create_collection(self, name: str):
        col = self.client.get_or_create_collection(
            name=name,
            metadata={
                "hnsw:space": "cosine",
                "embedding_model": self.embedder.model_name,
                "embedding_version": self.embedder.model_version,
            },
        )
        existing_model = (col.metadata or {}).get("embedding_model")
        if existing_model and existing_model != self.embedder.model_name:
            raise RuntimeError(
                f"Collection '{name}' was indexed with '{existing_model}', "
                f"cannot mix with '{self.embedder.model_name}'. Run reindex_all()."
            )
        return col

    def delete_document(self, document_id: str, collection_name: str | None = None) -> int:
        cols = [collection_name] if collection_name else ALL_COLLECTIONS
        deleted = 0
        for cname in cols:
            try:
                col = self.client.get_collection(cname)
                res = col.get(where={"document_id": document_id}, include=[])
                ids = res.get("ids") or []
                if ids:
                    col.delete(ids=ids)
                    deleted += len(ids)
            except Exception:
                continue
        return deleted

    def _rebuild_bm25_for_collection(self, cname: str) -> int:
        col = self._get_or_create_collection(cname)
        res = col.get(include=["documents", "metadatas"])
        ids = res.get("ids") or []
        docs = res.get("documents") or []
        metas = res.get("metadatas") or []

        bm25_path = self.bm25_dir / f"{cname}.pkl"
        if not ids:
            if bm25_path.exists():
                bm25_path.unlink()
            return 0

        tokenized = [tokenize_for_bm25(d) for d in docs]
        bm25 = BM25Okapi(tokenized)
        payload = {
            "collection": cname,
            "ids": ids,
            "documents": docs,
            "metadatas": metas,
            "bm25": bm25,
        }
        with open(bm25_path, "wb") as f:
            pickle.dump(payload, f)
        return len(ids)

    def index_all(self, reindex: bool = False) -> dict[str, Any]:
        if reindex:
            for cname in ALL_COLLECTIONS:
                try:
                    self.client.delete_collection(cname)
                except Exception:
                    pass
                bm25_path = self.bm25_dir / f"{cname}.pkl"
                if bm25_path.exists():
                    bm25_path.unlink()

        by_collection: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for chunk_file in sorted(PROCESSED_CHUNKS_DIR.glob("*.json")):
            chunks = json.loads(chunk_file.read_text(encoding="utf-8"))
            for ch in chunks:
                col_name = ch.get("target_collection")
                if not col_name or col_name not in ALL_COLLECTIONS:
                    continue
                if ch.get("relevance_status") in ("HISTORICAL_ARCHIVE", "EXCLUDED"):
                    continue
                by_collection[col_name].append(ch)

        stats: dict[str, Any] = {
            "embedding_model": self.embedder.model_name,
            "embedding_version": self.embedder.model_version,
            "collections": {},
            "total_indexed_chunks": 0,
        }

        for cname in ALL_COLLECTIONS:
            col = self._get_or_create_collection(cname)
            chunks = by_collection.get(cname, [])
            if chunks:
                # Upsert per document cleanly so updates don't leave stale trailing chunks
                doc_ids = sorted({c["document_id"] for c in chunks})
                for did in doc_ids:
                    self.delete_document(did, collection_name=cname)

                texts = [c["text"] for c in chunks]
                embeddings = self.embedder.embed_documents(texts)
                ids = [c["chunk_id"] for c in chunks]
                metadatas = [
                    {
                        "chunk_id": c["chunk_id"],
                        "document_id": c["document_id"],
                        "source_name": c["source_name"],
                        "source_url": str(c.get("source_url", "")),
                        "source_category": str(c.get("source_category", "")),
                        "page_number": int(c["page_number"]),
                        "section": str(c["section"]),
                        "organisation": str(c["organisation"]),
                        "lender_id": str(c["lender_id"]),
                        "offer_id": str(c.get("offer_id", "")),
                        "product_type": str(c["product_type"]),
                        "document_type": str(c.get("document_type", "")),
                        "authority_level": str(c["authority_level"]),
                        "document_version": str(c["document_version"]),
                        "effective_date": str(c["effective_date"]),
                        "retrieval_date": str(c.get("retrieval_date", "")),
                        "verification_status": str(c.get("verification_status", "verified")),
                        "relevance_status": str(c["relevance_status"]),
                        "token_count": int(c["token_count"]),
                    }
                    for c in chunks
                ]
                # Chroma batch upsert
                batch_size = 100
                for start in range(0, len(ids), batch_size):
                    end = start + batch_size
                    col.upsert(
                        ids=ids[start:end],
                        embeddings=embeddings[start:end],
                        documents=texts[start:end],
                        metadatas=metadatas[start:end],
                    )

            bm25_count = self._rebuild_bm25_for_collection(cname)
            col_count = col.count()
            stats["collections"][cname] = {
                "chroma_count": col_count,
                "bm25_count": bm25_count,
            }
            stats["total_indexed_chunks"] += col_count

        return stats

    def query_dense(
        self,
        collection_name: str,
        query_embedding: list[float],
        top_k: int = 10,
        where: dict[str, Any] | None = None,
    ) -> list[dict[str, Any]]:
        try:
            col = self.client.get_collection(collection_name)
        except Exception:
            return []
        count = col.count()
        if count == 0:
            return []
        kwargs: dict[str, Any] = {
            "query_embeddings": [query_embedding],
            "n_results": min(top_k, count),
            "include": ["documents", "metadatas", "distances"],
        }
        if where:
            kwargs["where"] = where
        try:
            res = col.query(**kwargs)
        except Exception:
            return []

        out: list[dict[str, Any]] = []
        ids = (res.get("ids") or [[]])[0]
        docs = (res.get("documents") or [[]])[0]
        metas = (res.get("metadatas") or [[]])[0]
        dists = (res.get("distances") or [[]])[0]
        for cid, doc, meta, dist in zip(ids, docs, metas, dists):
            sim = max(0.0, 1.0 - float(dist))
            out.append(
                {
                    "chunk_id": cid,
                    "collection": collection_name,
                    "text": doc,
                    "metadata": meta,
                    "dense_score": round(sim, 4),
                }
            )
        return out

    def query_sparse(
        self,
        collection_name: str,
        query: str,
        top_k: int = 10,
        lender_id: str | None = None,
    ) -> list[dict[str, Any]]:
        bm25_path = self.bm25_dir / f"{collection_name}.pkl"
        if not bm25_path.exists():
            return []
        with open(bm25_path, "rb") as f:
            payload = pickle.load(f)

        tokens = tokenize_for_bm25(query)
        if not tokens:
            return []
        bm25: BM25Okapi = payload["bm25"]
        scores = bm25.get_scores(tokens)

        scored = []
        for idx, sc in enumerate(scores):
            if sc <= 0:
                continue
            meta = payload["metadatas"][idx]
            if lender_id and meta.get("lender_id") != lender_id:
                continue
            scored.append((float(sc), idx))
        scored.sort(key=lambda x: x[0], reverse=True)

        out: list[dict[str, Any]] = []
        for sc, idx in scored[:top_k]:
            out.append(
                {
                    "chunk_id": payload["ids"][idx],
                    "collection": collection_name,
                    "text": payload["documents"][idx],
                    "metadata": payload["metadatas"][idx],
                    "bm25_score": round(sc, 4),
                }
            )
        return out
