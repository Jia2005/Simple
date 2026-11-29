from __future__ import annotations

import hashlib
import json
import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pymupdf
try:
    from bs4 import BeautifulSoup
except ImportError:
    BeautifulSoup = None
from html.parser import HTMLParser

from app.rag.config import (
    FAQS_DIR,
    MANIFEST_PATH,
    PROCESSED_DOCS_DIR,
    REPO_ROOT,
)

SUPPORTED_EXTS = {".pdf", ".html", ".htm", ".txt", ".md"}


def compute_sha256(file_path: Path) -> str:
    h = hashlib.sha256()
    with open(file_path, "rb") as f:
        for block in iter(lambda: f.read(65536), b""):
            h.update(block)
    return h.hexdigest()


def _detect_repeated_headers_footers(pages_lines: list[list[str]]) -> set[str]:
    """Identify lines that repeat identically across >= 50% of pages (when >= 3 pages)."""
    n_pages = len(pages_lines)
    if n_pages < 3:
        return set()
    edge_counts: Counter[str] = Counter()
    for lines in pages_lines:
        non_empty = [ln.strip() for ln in lines if ln.strip()]
        if not non_empty:
            continue
        candidates = set(non_empty[:3] + non_empty[-3:])
        for c in candidates:
            if len(c) <= 120:
                edge_counts[c] += 1
    threshold = max(3, int(n_pages * 0.5))
    return {line for line, cnt in edge_counts.items() if cnt >= threshold}


def _is_broken_text(text: str) -> bool:
    if not text.strip():
        return False
    bad = text.count("\ufffd") + text.count("â€")
    return (bad / max(len(text), 1)) > 0.02


def _extract_pdf_pages(file_path: Path) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    doc = pymupdf.open(str(file_path))
    raw_pages: list[dict[str, Any]] = []
    pages_lines: list[list[str]] = []

    for i, page in enumerate(doc, 1):
        text = page.get_text("text") or ""
        images = page.get_images()
        lines = text.splitlines()
        pages_lines.append(lines)

        tables_md: list[str] = []
        try:
            tf = page.find_tables()
            for tbl in tf.tables:
                rows = tbl.extract()
                if rows:
                    table_lines = [
                        " | ".join((c or "").replace("\n", " ").strip() for c in row)
                        for row in rows
                    ]
                    tables_md.append("\n".join(table_lines))
        except Exception:
            pass

        raw_pages.append(
            {
                "page_number": i,
                "raw_text": text,
                "lines": lines,
                "image_count": len(images),
                "tables": tables_md,
            }
        )

    repeated_edges = _detect_repeated_headers_footers(pages_lines)
    seen_hashes: dict[str, int] = {}
    empty_pages: list[int] = []
    ocr_required_pages: list[int] = []
    broken_pages: list[int] = []
    duplicate_pages: list[dict[str, int]] = []

    processed_pages: list[dict[str, Any]] = []
    for p in raw_pages:
        pno = p["page_number"]
        cleaned_lines = [
            ln for ln in p["lines"] if ln.strip() not in repeated_edges
        ]
        # Collapse excessive blank lines while preserving paragraph structure
        cleaned_text = re.sub(r"\n{3,}", "\n\n", "\n".join(cleaned_lines)).strip()

        is_empty = len(cleaned_text) == 0
        needs_ocr = is_empty and p["image_count"] > 0
        is_broken = _is_broken_text(cleaned_text)

        if is_empty:
            empty_pages.append(pno)
        if needs_ocr:
            ocr_required_pages.append(pno)
        if is_broken:
            broken_pages.append(pno)

        if cleaned_text:
            h = hashlib.sha256(cleaned_text.encode("utf-8")).hexdigest()
            if h in seen_hashes:
                duplicate_pages.append({"page": pno, "duplicate_of": seen_hashes[h]})
            else:
                seen_hashes[h] = pno

        processed_pages.append(
            {
                "page_number": pno,
                "text": cleaned_text,
                "tables": p["tables"],
                "char_count": len(cleaned_text),
                "is_empty": is_empty,
                "needs_ocr": needs_ocr,
                "is_broken": is_broken,
            }
        )

    diagnostics = {
        "total_pages": len(doc),
        "empty_pages": empty_pages,
        "ocr_required_pages": ocr_required_pages,
        "broken_pages": broken_pages,
        "duplicate_pages": duplicate_pages,
        "stripped_repeated_lines": sorted(repeated_edges),
        "total_chars": sum(p["char_count"] for p in processed_pages),
    }
    return processed_pages, diagnostics


def _extract_text_file(file_path: Path) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    ext = file_path.suffix.lower()
    raw = file_path.read_text(encoding="utf-8", errors="replace")
    if ext in (".html", ".htm"):
        if BeautifulSoup is not None:
            soup = BeautifulSoup(raw, "html.parser")
            for tag in soup(["script", "style", "noscript"]):
                tag.decompose()
            text = soup.get_text("\n", strip=True)
        else:
            class _TextExtractor(HTMLParser):
                def __init__(self):
                    super().__init__()
                    self._skip = False
                    self.parts = []
                def handle_starttag(self, tag, attrs):
                    if tag.lower() in ("script", "style", "noscript"):
                        self._skip = True
                def handle_endtag(self, tag):
                    if tag.lower() in ("script", "style", "noscript"):
                        self._skip = False
                    elif tag.lower() in ("p", "div", "li", "br", "h1", "h2", "h3", "h4"):
                        self.parts.append("\n")
                def handle_data(self, data):
                    if not self._skip:
                        self.parts.append(data)
            parser = _TextExtractor()
            parser.feed(raw)
            text = re.sub(r"\n{2,}", "\n", "".join(parser.parts)).strip()
    else:
        text = raw.strip()

    pages = [
        {
            "page_number": 1,
            "text": text,
            "tables": [],
            "char_count": len(text),
            "is_empty": len(text) == 0,
            "needs_ocr": False,
            "is_broken": _is_broken_text(text),
        }
    ]
    diagnostics = {
        "total_pages": 1,
        "empty_pages": [1] if not text else [],
        "ocr_required_pages": [],
        "broken_pages": [1] if _is_broken_text(text) else [],
        "duplicate_pages": [],
        "stripped_repeated_lines": [],
        "total_chars": len(text),
    }
    return pages, diagnostics


def extract_qa_pairs(pages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Extract complete Question-Answer pairs across pages without splitting Q from A."""
    q_pattern = re.compile(r"(?m)^Q(\d+)\.\s+(.+)$")
    # Build line-level stream with page tracking
    stream: list[tuple[int, str]] = []
    for p in pages:
        for line in p["text"].splitlines():
            stream.append((p["page_number"], line))

    qa_items: list[dict[str, Any]] = []
    current_q_num: str | None = None
    current_q_lines: list[str] = []
    current_a_lines: list[str] = []
    current_page: int = 1
    in_question = False

    def flush():
        if current_q_num is not None:
            q_text = " ".join(ln.strip() for ln in current_q_lines if ln.strip())
            a_text = "\n".join(current_a_lines).strip()
            qa_items.append(
                {
                    "qa_index": int(current_q_num),
                    "question": q_text,
                    "answer": a_text,
                    "page_number": current_page,
                }
            )

    for pno, line in stream:
        m = q_pattern.match(line.strip())
        if m:
            flush()
            current_q_num = m.group(1)
            current_q_lines = [m.group(2).strip()]
            current_a_lines = []
            current_page = pno
            in_question = True
        elif current_q_num is not None:
            # Handle wrapped question lines ending with '?' before answer starts
            if in_question and not current_a_lines and not current_q_lines[-1].endswith("?"):
                current_q_lines.append(line.strip())
            else:
                in_question = False
                current_a_lines.append(line)

    flush()
    return qa_items


def _discover_new_faq_files(manifest: dict[str, Any]) -> int:
    """Auto-register any new FAQ files dropped into knowledge_base/raw/faqs/."""
    FAQS_DIR.mkdir(parents=True, exist_ok=True)
    known_paths = {s["path"].replace("\\", "/") for s in manifest.get("sources", [])}
    added = 0
    for fpath in sorted(FAQS_DIR.iterdir()):
        if not fpath.is_file() or fpath.suffix.lower() not in SUPPORTED_EXTS:
            continue
        rel = fpath.relative_to(REPO_ROOT).as_posix()
        if rel in known_paths:
            continue
        slug = re.sub(r"[^a-z0-9]+", "_", fpath.stem.lower()).strip("_")
        manifest["sources"].append(
            {
                "document_id": f"doc_faq_{slug}",
                "filename": fpath.name,
                "path": rel,
                "source_url": f"local://{rel}",
                "organisation": "Paytm",
                "lender_id": "paytm",
                "document_type": "faq",
                "product_type": "personal_loan",
                "document_version": "local-auto-discovered",
                "effective_date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                "retrieval_date": datetime.now(timezone.utc).isoformat(),
                "authority_level": "official_platform",
                "relevance_status": "ACTIVE_RAG",
                "target_collection": "customer_faqs",
                "ingestion_status": "pending",
                "verification_status": "verified",
                "error": None,
                "size_bytes": fpath.stat().st_size,
                "content_hash": compute_sha256(fpath),
            }
        )
        known_paths.add(rel)
        added += 1
    return added


def ingest_all(force: bool = False, include_reference: bool = True) -> dict[str, Any]:
    """Ingest all eligible documents incrementally and generate ingestion_report.md."""
    PROCESSED_DOCS_DIR.mkdir(parents=True, exist_ok=True)
    with open(MANIFEST_PATH, encoding="utf-8") as f:
        manifest = json.load(f)

    discovered = _discover_new_faq_files(manifest)
    allowed_statuses = {"ACTIVE_RAG"}
    if include_reference:
        allowed_statuses.add("REFERENCE_ONLY")

    results: list[dict[str, Any]] = []
    ingested_count = 0
    skipped_unchanged = 0
    skipped_policy = 0
    failed_count = 0

    for src in manifest["sources"]:
        doc_id = src["document_id"]
        rel_path = src["path"]
        fpath = REPO_ROOT / rel_path
        status = src.get("relevance_status", "EXCLUDED")

        if status not in allowed_statuses or not fpath.exists():
            skipped_policy += 1
            results.append(
                {
                    "document_id": doc_id,
                    "filename": src["filename"],
                    "relevance_status": status,
                    "action": "skipped_unavailable" if not fpath.exists() else f"skipped_{status.lower()}",
                }
            )
            continue

        file_hash = compute_sha256(fpath)
        src["content_hash"] = file_hash
        src["size_bytes"] = fpath.stat().st_size
        out_json = PROCESSED_DOCS_DIR / f"{doc_id}.json"

        if not force and out_json.exists():
            try:
                existing = json.loads(out_json.read_text(encoding="utf-8"))
                if existing.get("content_hash") == file_hash:
                    src["ingestion_status"] = "ingested"
                    skipped_unchanged += 1
                    results.append(
                        {
                            "document_id": doc_id,
                            "filename": src["filename"],
                            "relevance_status": status,
                            "action": "skipped_unchanged",
                            "diagnostics": existing.get("diagnostics", {}),
                        }
                    )
                    continue
            except Exception:
                pass

        ext = fpath.suffix.lower()
        try:
            if ext == ".pdf":
                pages, diagnostics = _extract_pdf_pages(fpath)
            elif ext in SUPPORTED_EXTS:
                pages, diagnostics = _extract_text_file(fpath)
            else:
                raise ValueError(f"Unsupported extension: {ext}")

            qa_pairs = extract_qa_pairs(pages) if src.get("document_type") == "faq" else []
            if qa_pairs:
                diagnostics["qa_pairs_extracted"] = len(qa_pairs)

            payload = {
                "document_id": doc_id,
                "filename": src["filename"],
                "source_url": src.get("source_url"),
                "source_category": src.get("source_category"),
                "organisation": src.get("organisation"),
                "lender_id": src.get("lender_id"),
                "offer_id": src.get("offer_id", ""),
                "document_type": src.get("document_type"),
                "product_type": src.get("product_type"),
                "document_version": src.get("document_version"),
                "effective_date": src.get("effective_date"),
                "retrieval_date": src.get("retrieval_date"),
                "authority_level": src.get("authority_level"),
                "verification_status": src.get("verification_status", "verified"),
                "relevance_status": status,
                "target_collection": src.get("target_collection"),
                "content_hash": file_hash,
                "ingested_at": datetime.now(timezone.utc).isoformat(),
                "diagnostics": diagnostics,
                "qa_pairs": qa_pairs,
                "pages": pages,
            }
            out_json.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
            src["ingestion_status"] = "ingested"
            ingested_count += 1
            results.append(
                {
                    "document_id": doc_id,
                    "filename": src["filename"],
                    "relevance_status": status,
                    "action": "ingested",
                    "diagnostics": diagnostics,
                }
            )
        except Exception as exc:
            src["ingestion_status"] = "failed"
            src["error"] = f"{type(exc).__name__}: {exc}"
            failed_count += 1
            results.append(
                {
                    "document_id": doc_id,
                    "filename": src["filename"],
                    "relevance_status": status,
                    "action": "failed",
                    "error": src["error"],
                }
            )

    manifest["generated_at"] = datetime.now(timezone.utc).isoformat()
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    summary = {
        "discovered_new_faqs": discovered,
        "ingested": ingested_count,
        "skipped_unchanged": skipped_unchanged,
        "skipped_policy_or_unavailable": skipped_policy,
        "failed": failed_count,
        "results": results,
    }
    _write_ingestion_report(summary)
    return summary


def _write_ingestion_report(summary: dict[str, Any]) -> None:
    lines = [
        "# FinPath AI — Ingestion Report",
        "",
        f"**Generated:** {datetime.now(timezone.utc).isoformat()}",
        f"**New Auto-Discovered FAQs:** {summary['discovered_new_faqs']}",
        f"**Ingested:** {summary['ingested']} | **Unchanged (Skipped):** {summary['skipped_unchanged']} | "
        f"**Policy/Unavailable Skipped:** {summary['skipped_policy_or_unavailable']} | **Failed:** {summary['failed']}",
        "",
        "| Document ID | File | Status | Action | Pages | Chars | Empty Pages | OCR Needed | Notes |",
        "|---|---|---|---|---:|---:|---|---|---|",
    ]
    for r in summary["results"]:
        d = r.get("diagnostics", {})
        notes = []
        if d.get("qa_pairs_extracted"):
            notes.append(f"{d['qa_pairs_extracted']} QA pairs")
        if d.get("stripped_repeated_lines"):
            notes.append(f"stripped {len(d['stripped_repeated_lines'])} repeated header/footer lines")
        if d.get("duplicate_pages"):
            notes.append(f"dup pages: {d['duplicate_pages']}")
        if r.get("error"):
            notes.append(f"ERROR: {r['error']}")
        lines.append(
            f"| `{r['document_id']}` | {r['filename']} | {r['relevance_status']} | {r['action']} | "
            f"{d.get('total_pages', '-')} | {d.get('total_chars', '-')} | "
            f"{d.get('empty_pages', '-')} | {d.get('ocr_required_pages', '-')} | {'; '.join(notes) or '-'} |"
        )
    (REPO_ROOT / "ingestion_report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
