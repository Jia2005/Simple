from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from app.rag.agent_tools import FinPathAgentOrchestrator
from app.rag.chunker import chunk_all
from app.rag.config import (
    ALL_COLLECTIONS,
    DEMO_KFS_DIR,
    EMBEDDING_MODEL_NAME,
    EMBEDDING_MODEL_VERSION,
    FINAL_TOP_K,
    MANIFEST_PATH,
    RAG_ADMIN_KEY,
    REPO_ROOT,
)
from app.rag.ingestion import ingest_all
from app.rag.kfs_generator import generate_and_ingest_synthetic_kfs
from app.rag.offer_auditor import load_synthetic_offers
from app.rag.vectorstore import VectorStoreManager

router = APIRouter(prefix="/rag", tags=["rag"])


def require_admin_key(x_admin_key: str | None = Header(default=None, alias="X-Admin-Key")) -> None:
    if not x_admin_key or x_admin_key != RAG_ADMIN_KEY:
        raise HTTPException(status_code=403, detail="Invalid or missing X-Admin-Key header.")


class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str


class RagQueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default_factory=list)
    mode: str = Field(default="hybrid", pattern="^(hybrid|dense|bm25)$")
    top_k: int = Field(default=FINAL_TOP_K, ge=1, le=20)
    collections: list[str] | None = None
    include_reference: bool = False
    selected_offer_id: str | None = None
    compare_offer_ids: list[str] | None = None
    customer_session_id: str | None = None
    principal: float | None = Field(default=None, gt=0)
    tenure_months: int | None = Field(default=None, gt=0, le=120)
    use_llm: bool = True


class IngestRequest(BaseModel):
    force: bool = False
    include_reference: bool = True
    reindex: bool = False


@router.post("/query")
def rag_query(req: RagQueryRequest) -> dict[str, Any]:
    orch = FinPathAgentOrchestrator()
    return orch.handle_query(
        query=req.query,
        history=[m.model_dump() for m in req.history],
        selected_offer_id=req.selected_offer_id,
        compare_offer_ids=req.compare_offer_ids,
        customer_session_id=req.customer_session_id,
        mode=req.mode,
        top_k=req.top_k,
        collections=req.collections,
        include_reference=req.include_reference,
        use_llm=req.use_llm,
    )


@router.post("/ingest", dependencies=[Depends(require_admin_key)])
def rag_ingest(req: IngestRequest) -> dict[str, Any]:
    ing = ingest_all(force=req.force, include_reference=req.include_reference)
    chk = chunk_all()
    vs = VectorStoreManager()
    idx = vs.index_all(reindex=req.reindex)
    kfs = generate_and_ingest_synthetic_kfs(vector_store=vs)
    return {"ingestion": ing, "chunking": chk, "indexing": idx, "synthetic_kfs": kfs}


@router.post("/reindex", dependencies=[Depends(require_admin_key)])
def rag_reindex() -> dict[str, Any]:
    chk = chunk_all()
    vs = VectorStoreManager()
    idx = vs.index_all(reindex=True)
    kfs = generate_and_ingest_synthetic_kfs(vector_store=vs)
    return {"chunking": chk, "indexing": idx, "synthetic_kfs": kfs}


@router.get("/sources")
def rag_sources() -> dict[str, Any]:
    if not MANIFEST_PATH.exists():
        raise HTTPException(status_code=404, detail="sources_manifest.json not found.")
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


@router.get("/documents/{document_id}/pdf")
def get_source_pdf(document_id: str):
    """Serve the original indexed PDF or generated synthetic KFS PDF for clickable citations."""
    # Check synthetic KFS offers first
    for offer in load_synthetic_offers().values():
        if offer.get("document_id") == document_id or offer.get("offer_id") == document_id:
            pdf_path = REPO_ROOT / offer["pdf_path"]
            if pdf_path.exists():
                return FileResponse(path=str(pdf_path), media_type="application/pdf", filename=pdf_path.name)

    # Check manifest documents
    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        for src in manifest.get("sources", []):
            if src.get("document_id") == document_id:
                pdf_path = REPO_ROOT / src["path"]
                if pdf_path.exists():
                    return FileResponse(path=str(pdf_path), media_type="application/pdf", filename=pdf_path.name)

    raise HTTPException(status_code=404, detail=f"Document '{document_id}' PDF not found.")


@router.get("/health")
def rag_health() -> dict[str, Any]:
    vs = VectorStoreManager()
    cols = {}
    total = 0
    for cname in ALL_COLLECTIONS:
        try:
            cnt = vs.client.get_collection(cname).count()
        except Exception:
            cnt = 0
        cols[cname] = cnt
        total += cnt
    return {
        "status": "ok" if total > 0 else "empty_index",
        "embedding_model": EMBEDDING_MODEL_NAME,
        "embedding_version": EMBEDDING_MODEL_VERSION,
        "collections": cols,
        "total_indexed_chunks": total,
    }
