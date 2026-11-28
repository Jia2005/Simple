import io
import re
from typing import Any
from PIL import Image, ImageOps
import fitz
import pytesseract
from app.core.config import TESSERACT_CMD

if TESSERACT_CMD:
    pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD

ALLOWED_TYPES = {
    "passbook", "aadhaar", "pan", "bank_statement",
    "electricity_bill", "rc", "insurance_policy", "auto"
}

def _ocr_image(image: Image.Image) -> str:
    image = ImageOps.exif_transpose(image).convert("RGB")
    return pytesseract.image_to_string(image, config="--psm 6")

def extract_text(filename: str, content: bytes) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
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
