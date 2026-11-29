from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from app.rag.config import (
    CHUNK_OVERLAP_TOKENS,
    CHUNK_TARGET_TOKENS,
    PROCESSED_CHUNKS_DIR,
    PROCESSED_DOCS_DIR,
)

try:
    import tiktoken
    _ENC = tiktoken.get_encoding("cl100k_base")
except Exception:
    _ENC = None


def count_tokens(text: str) -> int:
    if _ENC is not None:
        return len(_ENC.encode(text))
    return max(1, int(len(text.split()) * 1.3))


def _split_with_overlap(
    text: str,
    target_tokens: int,
    overlap_tokens: int,
) -> list[str]:
    """Split a long block into token-bounded segments with overlap."""
    if count_tokens(text) <= target_tokens:
        return [text.strip()]

    sentences = re.split(r"(?<=[.!?])\s+|\n+", text.strip())
    chunks: list[str] = []
    cur: list[str] = []
    cur_toks = 0

    for sent in sentences:
        sent = sent.strip()
        if not sent:
            continue
        stoks = count_tokens(sent)
        if cur and cur_toks + stoks > target_tokens:
            chunks.append(" ".join(cur).strip())
            # Build overlap tail
            tail: list[str] = []
            tail_toks = 0
            for s in reversed(cur):
                t = count_tokens(s)
                if tail_toks + t > overlap_tokens and tail:
                    break
                tail.insert(0, s)
                tail_toks += t
            cur = tail
            cur_toks = tail_toks
        cur.append(sent)
        cur_toks += stoks

    if cur:
        chunks.append(" ".join(cur).strip())
    return [c for c in chunks if c]


def _make_chunk(
    doc: dict[str, Any],
    idx: int,
    text: str,
    page_number: int,
    section: str,
) -> dict[str, Any]:
    doc_id = doc["document_id"]
    return {
        "chunk_id": f"{doc_id}_c{idx:04d}",
        "document_id": doc_id,
        "source_name": doc["filename"],
        "source_url": doc.get("source_url") or "",
        "source_category": doc.get("source_category") or "",
        "page_number": int(page_number),
        "section": section[:160],
        "organisation": doc.get("organisation") or "",
        "lender_id": doc.get("lender_id") or "",
        "offer_id": doc.get("offer_id") or "",
        "product_type": doc.get("product_type") or "",
        "document_type": doc.get("document_type") or "",
        "authority_level": doc.get("authority_level") or "",
        "document_version": doc.get("document_version") or "",
        "effective_date": doc.get("effective_date") or "",
        "retrieval_date": doc.get("retrieval_date") or "",
        "verification_status": doc.get("verification_status") or "verified",
        "relevance_status": doc.get("relevance_status") or "",
        "target_collection": doc.get("target_collection") or "",
        "token_count": count_tokens(text),
        "text": text.strip(),
    }


def _chunk_faq_doc(
    doc: dict[str, Any],
    target_tokens: int,
    overlap_tokens: int,
) -> list[dict[str, Any]]:
    qa_pairs = doc.get("qa_pairs") or []
    chunks: list[dict[str, Any]] = []
    idx = 1

    if qa_pairs:
        for qa in qa_pairs:
            q_num = qa["qa_index"]
            q_txt = qa["question"]
            a_txt = qa["answer"]
            pno = qa["page_number"]
            full = f"Q{q_num}. {q_txt}\n{a_txt}".strip()
            section = f"Q{q_num}: {q_txt}"
            if count_tokens(full) <= target_tokens:
                chunks.append(_make_chunk(doc, idx, full, pno, section))
                idx += 1
            else:
                # Never drop the question if an answer exceeds target_tokens
                sub_parts = _split_with_overlap(a_txt, max(200, target_tokens - 60), overlap_tokens)
                for part in sub_parts:
                    combined = f"Q{q_num}. {q_txt}\n{part}".strip()
                    chunks.append(_make_chunk(doc, idx, combined, pno, section))
                    idx += 1
        return chunks

    return _chunk_generic_pages(doc, target_tokens, overlap_tokens)


def _detect_heading(line: str) -> str | None:
    s = line.strip()
    if not s or len(s) > 110:
        return None
    # Numbered clauses like "1. INTRODUCTION", "2.3 Penal Charges", "Article 4", "Part 1"
    if re.match(r"^(?:[A-Z]\.|[IVXLC]+\.|\d+(?:\.\d+)*[.)]?)\s+[A-Z][A-Za-z0-9\s,&/\-()]{2,}$", s):
        return s
    # Short Title-Case or ALL-CAPS headings without trailing period
    if not s.endswith(".") and len(s.split()) <= 10 and (s.isupper() or s.istitle()):
        return s
    return None


def _chunk_structured_pages(
    doc: dict[str, Any],
    target_tokens: int,
    overlap_tokens: int,
) -> list[dict[str, Any]]:
    """Structure-aware chunker for lender policies, platform T&Cs, and RBI/KFS docs."""
    pages = doc.get("pages") or []
    blocks: list[tuple[int, str, str]] = []  # (page_number, section, text)
    current_section = "General"
    buf: list[str] = []
    buf_page = 1

    def flush_buf():
        if buf:
            txt = "\n".join(buf).strip()
            if txt:
                blocks.append((buf_page, current_section, txt))
            buf.clear()

    for p in pages:
        pno = p["page_number"]
        text = p.get("text") or ""
        if not text.strip():
            continue
        for line in text.splitlines():
            heading = _detect_heading(line)
            if heading:
                flush_buf()
                current_section = heading
                buf_page = pno
                buf.append(line.strip())
            else:
                if not buf:
                    buf_page = pno
                buf.append(line)
        # Append extracted tables cleanly on the same page
        for tbl in p.get("tables") or []:
            if tbl.strip() and tbl.strip() not in text:
                buf.append(tbl.strip())

    flush_buf()

    chunks: list[dict[str, Any]] = []
    idx = 1
    acc_text: list[str] = []
    acc_page = 1
    acc_section = "General"
    acc_tokens = 0

    def flush_acc():
        nonlocal idx, acc_tokens
        if not acc_text:
            return
        combined = "\n\n".join(acc_text).strip()
        chunks.append(_make_chunk(doc, idx, combined, acc_page, acc_section))
        idx += 1
        acc_text.clear()
        acc_tokens = 0

    for pno, sec, txt in blocks:
        toks = count_tokens(txt)
        if toks > target_tokens:
            flush_acc()
            for sub in _split_with_overlap(txt, target_tokens, overlap_tokens):
                chunks.append(_make_chunk(doc, idx, sub, pno, sec))
                idx += 1
            continue

        if acc_text and (acc_tokens + toks > target_tokens or sec != acc_section and acc_tokens > target_tokens * 0.55):
            flush_acc()

        if not acc_text:
            acc_page = pno
            acc_section = sec
        acc_text.append(txt)
        acc_tokens += toks

    flush_acc()
    return chunks


def _chunk_generic_pages(
    doc: dict[str, Any],
    target_tokens: int,
    overlap_tokens: int,
) -> list[dict[str, Any]]:
    chunks: list[dict[str, Any]] = []
    idx = 1
    for p in doc.get("pages") or []:
        txt = (p.get("text") or "").strip()
        if not txt:
            continue
        for sub in _split_with_overlap(txt, target_tokens, overlap_tokens):
            chunks.append(_make_chunk(doc, idx, sub, p["page_number"], f"Page {p['page_number']}"))
            idx += 1
    return chunks


def chunk_document(
    doc: dict[str, Any],
    target_tokens: int = CHUNK_TARGET_TOKENS,
    overlap_tokens: int = CHUNK_OVERLAP_TOKENS,
) -> list[dict[str, Any]]:
    dtype = doc.get("document_type", "")
    if dtype == "faq":
        return _chunk_faq_doc(doc, target_tokens, overlap_tokens)
    return _chunk_structured_pages(doc, target_tokens, overlap_tokens)


def chunk_all(
    target_tokens: int = CHUNK_TARGET_TOKENS,
    overlap_tokens: int = CHUNK_OVERLAP_TOKENS,
) -> dict[str, Any]:
    PROCESSED_CHUNKS_DIR.mkdir(parents=True, exist_ok=True)
    summary: dict[str, Any] = {"documents": {}, "total_chunks": 0}

    for doc_file in sorted(PROCESSED_DOCS_DIR.glob("*.json")):
        doc = json.loads(doc_file.read_text(encoding="utf-8"))
        chunks = chunk_document(doc, target_tokens=target_tokens, overlap_tokens=overlap_tokens)
        out_path = PROCESSED_CHUNKS_DIR / f"{doc['document_id']}.json"
        out_path.write_text(json.dumps(chunks, indent=2, ensure_ascii=False), encoding="utf-8")
        summary["documents"][doc["document_id"]] = {
            "filename": doc["filename"],
            "collection": doc.get("target_collection"),
            "relevance_status": doc.get("relevance_status"),
            "chunk_count": len(chunks),
        }
        summary["total_chunks"] += len(chunks)

    return summary
