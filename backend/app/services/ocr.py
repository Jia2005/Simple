import base64
import io
import json
import logging
import os
import re
import shutil
import time
from typing import Any
from PIL import Image, ImageFilter, ImageOps
import pytesseract
from app.core.config import (
    GEMINI_API_KEYS,
    GEMINI_MODEL,
    OPENROUTER_API_KEYS,
    OPENROUTER_VISION_MODEL,
    TESSERACT_CMD,
)

logger = logging.getLogger("paytm.ocr")


def _resolve_tesseract_cmd() -> str | None:
    if TESSERACT_CMD and os.path.exists(TESSERACT_CMD):
        return TESSERACT_CMD
    found = shutil.which("tesseract")
    if found:
        return found
    for candidate in (
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ):
        if os.path.exists(candidate):
            return candidate
    return None


_resolved_cmd = _resolve_tesseract_cmd()
if _resolved_cmd:
    pytesseract.pytesseract.tesseract_cmd = _resolved_cmd

ALLOWED_TYPES = {
    "passbook", "aadhaar", "pan", "bank_statement",
    "electricity_bill", "rc", "insurance_policy", "auto"
}

def _preprocess_for_ocr(image: Image.Image) -> Image.Image:
    img = ImageOps.exif_transpose(image).convert("L")
    w, h = img.size
    if w < 1400:
        scale = 2
        img = img.resize((w * scale, h * scale), Image.Resampling.LANCZOS)
    img = ImageOps.autocontrast(img, cutoff=1)
    img = img.filter(ImageFilter.SHARPEN)
    return img


def _ocr_image(image: Image.Image) -> str:
    processed = _preprocess_for_ocr(image)
    logger.info("Running Tesseract OCR on image size=%s cmd=%s", processed.size, pytesseract.pytesseract.tesseract_cmd)
    text_psm6 = pytesseract.image_to_string(processed, config="--oem 3 --psm 6")
    text_psm11 = pytesseract.image_to_string(processed, config="--oem 3 --psm 11")
    combined = f"{text_psm6}\n{text_psm11}".strip()
    safe_preview = re.sub(r"\b(\d{4})\s*(\d{4})\s*(\d{4})\b", r"XXXX XXXX \3", combined)
    logger.info("Raw OCR text (%d chars):\n%s", len(combined), safe_preview[:1200])
    return combined

def extract_text(filename: str, content: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        import pymupdf as fitz
        doc = fitz.open(stream=content, filetype="pdf")
        chunks = []
        for page in doc:
            text = page.get_text("text").strip()
            if text:
                chunks.append(text)
            else:
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                image = Image.open(io.BytesIO(pix.tobytes("png")))
                chunks.append(_ocr_image(image))
        return "\n".join(chunks)
    image = Image.open(io.BytesIO(content))
    return _ocr_image(image)

def classify_document(text: str, requested_type: str) -> str:
    if requested_type != "auto":
        return requested_type
    t = text.lower()
    checks = [
        ("aadhaar", ["unique identification", "government of india", "aadhaar"]),
        ("pan", ["income tax department", "permanent account number", "incometax"]),
        ("passbook", ["passbook", "account number", "ifsc"]),
        ("bank_statement", ["statement of account", "opening balance", "closing balance"]),
        ("electricity_bill", ["electricity", "consumer number", "kwh", "units consumed"]),
        ("rc", ["registration certificate", "registration no", "chassis number"]),
        ("insurance_policy", ["policy number", "sum insured", "premium", "policyholder"]),
    ]
    for kind, terms in checks:
        if sum(term in t for term in terms) >= 2:
            return kind
    return "unknown"

def _first(pattern: str, text: str, flags=re.IGNORECASE) -> str | None:
    match = re.search(pattern, text, flags)
    return match.group(1).strip() if match else None

def extract_fields(doc_type: str, text: str) -> dict[str, Any]:
    fields: dict[str, Any] = {}
    if doc_type in ("passbook", "bank_statement"):
        fields["account_number"] = _first(r"(?:account\s*(?:no|number)?|a/c\s*(?:no)?)\s*[:\-]?\s*([0-9Xx*]{6,20})", text)
        fields["ifsc"] = _first(r"\b([A-Z]{4}0[A-Z0-9]{6})\b", text)
        fields["account_holder"] = _first(r"(?:name|account holder)\s*[:\-]\s*([A-Z][A-Z .]{2,60})", text)
        if doc_type == "bank_statement":
            fields["opening_balance"] = _first(r"opening balance\s*[:\-]?\s*₹?\s*([\d,]+\.?\d*)", text)
            fields["closing_balance"] = _first(r"closing balance\s*[:\-]?\s*₹?\s*([\d,]+\.?\d*)", text)
            fields["statement_period"] = _first(r"(?:period|from)\s*[:\-]?\s*([^\n]{5,50})", text)
    elif doc_type == "aadhaar":
        digits = re.sub(r"\D", "", text)
        candidate = re.search(r"(?<!\d)(\d{12})(?!\d)", digits)
        fields["aadhaar_number"] = ("XXXX XXXX " + candidate.group(1)[-4:]) if candidate else None
        fields["name"] = _first(r"(?:name)\s*[:\-]?\s*([A-Z][A-Z ]{2,60})", text)
        fields["date_of_birth"] = _first(r"(?:DOB|date of birth)\s*[:\-]?\s*([0-9./\-]{6,12})", text)
        fields["address"] = None
    elif doc_type == "pan":
        fields["pan_number"] = _first(r"\b([A-Z]{5}[0-9]{4}[A-Z])\b", text)
        fields["name"] = _first(r"(?:name)\s*[:\-]?\s*([A-Z][A-Z ]{2,60})", text)
        fields["date_of_birth"] = _first(r"\b(\d{2}/\d{2}/\d{4})\b", text)
    elif doc_type == "electricity_bill":
        fields["consumer_number"] = _first(r"(?:consumer|account)\s*(?:no|number|id)?\s*[:\-]?\s*([A-Z0-9\-]{5,25})", text)
        fields["amount_due"] = _first(r"(?:total amount due|amount payable|bill amount)\s*[:\-]?\s*₹?\s*([\d,]+\.?\d*)", text)
        fields["due_date"] = _first(r"(?:due date|pay by)\s*[:\-]?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})", text)
    elif doc_type == "rc":
        fields["registration_number"] = _first(r"\b([A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{4})\b", text)
        fields["chassis_number"] = _first(r"(?:chassis)\s*(?:no|number)?\s*[:\-]?\s*([A-Z0-9]{8,25})", text)
        fields["fuel_type"] = _first(r"(?:fuel)\s*(?:type)?\s*[:\-]?\s*([A-Z]+)", text)
    elif doc_type == "insurance_policy":
        fields["policy_number"] = _first(r"(?:policy)\s*(?:no|number)?\s*[:\-]?\s*([A-Z0-9/\-]{5,30})", text)
        fields["sum_insured"] = _first(r"(?:sum insured|coverage)\s*[:\-]?\s*₹?\s*([\d,]+\.?\d*)", text)
        fields["premium"] = _first(r"(?:premium)\s*[:\-]?\s*₹?\s*([\d,]+\.?\d*)", text)
    return fields


def _guess_mime_type(filename: str) -> str:
    lower = filename.lower()
    if lower.endswith(".png"):
        return "image/png"
    if lower.endswith(".webp"):
        return "image/webp"
    return "image/jpeg"


def extract_fields_with_vision(doc_type: str, filename: str, content: bytes) -> dict[str, Any]:
    """Multimodal fallback when Tesseract OCR fails on noisy/photo ID images."""
    if filename.lower().endswith(".pdf"):
        return {}

    mime = _guess_mime_type(filename)
    prompt = (
        f"Extract fields from this {doc_type} document image. "
        "Return ONLY valid JSON with keys depending on type:\n"
        "- pan: {\"pan_number\": string|null, \"name\": string|null, \"date_of_birth\": string|null}\n"
        "- aadhaar: {\"aadhaar_last4\": string|null, \"name\": string|null, \"date_of_birth\": string|null}\n"
        "- passbook/bank_statement: {\"account_number\": string|null, \"ifsc\": string|null, \"account_holder\": string|null}\n"
        "Use null if a field is unreadable."
    )

    parsed: dict[str, Any] | None = None

    # 1. Try OpenRouter Vision first if configured
    if OPENROUTER_API_KEYS:
        import httpx
        b64 = base64.b64encode(content).decode("ascii")
        for key in OPENROUTER_API_KEYS:
            t0 = time.perf_counter()
            try:
                logger.info(
                    "Calling OpenRouter Vision API (model=%s, doc_type=%s, bytes=%d)",
                    OPENROUTER_VISION_MODEL,
                    doc_type,
                    len(content),
                )
                resp = httpx.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": OPENROUTER_VISION_MODEL,
                        "temperature": 0.1,
                        "messages": [
                            {
                                "role": "user",
                                "content": [
                                    {"type": "text", "text": prompt},
                                    {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}"}},
                                ],
                            }
                        ],
                    },
                    timeout=25.0,
                )
                ms = int((time.perf_counter() - t0) * 1000)
                if resp.status_code >= 400:
                    logger.warning("OpenRouter Vision HTTP %s in %dms: %s", resp.status_code, ms, resp.text[:200])
                    continue
                raw = resp.json()["choices"][0]["message"]["content"].strip()
                # Extract JSON object even if model wraps it in markdown fences or prose
                raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw, flags=re.DOTALL).strip()
                m_json = re.search(r"\{[\s\S]*\}", raw)
                if m_json:
                    parsed = json.loads(m_json.group(0))
                    logger.info("Vision OCR succeeded via OpenRouter (%s) in %dms", OPENROUTER_VISION_MODEL, ms)
                    break
            except Exception as exc:
                logger.warning("OpenRouter Vision OCR failed: %s", exc)

    # 2. Fallback to Gemini free-tier multimodal models
    if parsed is None:
        vision_models: list[str] = []
        for m in ("gemini-3.5-flash-lite", GEMINI_MODEL, "gemini-2.5-flash"):
            if m and m not in vision_models:
                vision_models.append(m)

        for key in GEMINI_API_KEYS:
            from google import genai
            from google.genai import types
            client = genai.Client(api_key=key, http_options={"api_version": "v1beta"})
            for model_name in vision_models:
                try:
                    logger.info("Calling Gemini Vision API (model=%s, doc_type=%s, bytes=%d)", model_name, doc_type, len(content))
                    resp = client.models.generate_content(
                        model=model_name,
                        contents=[
                            types.Part.from_bytes(data=content, mime_type=mime),
                            prompt,
                        ],
                        config=types.GenerateContentConfig(
                            temperature=0.1,
                            response_mime_type="application/json",
                        ),
                    )
                    raw = (resp.text or "").strip()
                    if raw:
                        parsed = json.loads(raw)
                        logger.info("Vision OCR fallback succeeded via Gemini (%s)", model_name)
                        break
                except Exception as exc:
                    logger.warning("Gemini vision OCR (%s) failed: %s", model_name, exc)
            if parsed is not None:
                break

    if not isinstance(parsed, dict):
        return {}

    out: dict[str, Any] = {}
    if doc_type == "pan":
        if parsed.get("pan_number"):
            out["pan_number"] = str(parsed["pan_number"]).strip().upper()
        if parsed.get("name"):
            out["name"] = str(parsed["name"]).strip()
        if parsed.get("date_of_birth"):
            out["date_of_birth"] = str(parsed["date_of_birth"]).strip()
    elif doc_type == "aadhaar":
        last4 = str(parsed.get("aadhaar_last4") or "").strip()[-4:]
        if last4.isdigit() and len(last4) == 4:
            out["aadhaar_number"] = f"XXXX XXXX {last4}"
        if parsed.get("name"):
            out["name"] = str(parsed["name"]).strip()
        if parsed.get("date_of_birth"):
            out["date_of_birth"] = str(parsed["date_of_birth"]).strip()
    elif doc_type in ("passbook", "bank_statement"):
        for k in ("account_number", "ifsc", "account_holder"):
            if parsed.get(k):
                out[k] = str(parsed[k]).strip()
    return out
