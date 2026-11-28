from fastapi import APIRouter, File, Form, HTTPException, UploadFile
import pytesseract
from app.core.config import MAX_UPLOAD_MB
from app.services.ocr import ALLOWED_TYPES, classify_document, extract_fields, extract_text

router = APIRouter(prefix="/api/documents", tags=["documents"])
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".pdf"}

@router.post("/extract")
async def extract_document(
    file: UploadFile = File(...),
    document_type: str = Form("auto"),
):
    filename = (file.filename or "").lower()
    extension = "." + filename.rsplit(".", 1)[-1] if "." in filename else ""
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPG, WEBP or PDF file.")
    if document_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=422, detail=f"document_type must be one of {sorted(ALLOWED_TYPES)}")

    content = await file.read(MAX_UPLOAD_MB * 1024 * 1024 + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(content) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File exceeds {MAX_UPLOAD_MB} MB limit.")

    try:
        text = extract_text(filename, content)
    except pytesseract.TesseractNotFoundError:
        raise HTTPException(status_code=503, detail="Tesseract OCR is not installed or TESSERACT_CMD is incorrect.")
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Could not read this document: {str(exc)[:180]}")

    resolved_type = classify_document(text, document_type)
    fields = extract_fields(resolved_type, text)
    warnings = [
        "OCR output can be wrong. Review every extracted field before using it.",
        "This demo does not authenticate documents, verify identity, or validate ownership.",
        "Sensitive document images are processed in memory and are not saved by this endpoint.",
    ]
    if resolved_type == "unknown":
        warnings.append("Document type could not be identified. Choose the document type and upload again.")
    if resolved_type == "aadhaar":
        warnings.append("Aadhaar is returned masked where detected; do not collect or store the full number unnecessarily.")
    return {
        "document_type": resolved_type,
        "fields": fields,
        "field_review_required": True,
        "warnings": warnings,
    }
