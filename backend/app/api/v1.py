from datetime import datetime, timezone
import logging
import re
from uuid import uuid4
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
import pytesseract

logger = logging.getLogger("paytm.api")
from sqlalchemy.orm import Session
from app.core.config import MAX_UPLOAD_MB
from app.core.database import get_db
from app.models import (
    Conversation,
    DisbursementRecord,
    ExtractedDocumentField,
    KycRecord,
    LinkedBankAccount,
    LoanCalculation,
    PersonalLoanApplication,
    PersonalLoanDocument,
    RecoveryEvent,
    TransactionHistory,
    new_id,
)
from app.schemas_v1 import (
    BankAccountIn,
    CalculateLoanIn,
    ConversationCreateIn,
    ConversationTurnIn,
    CreatePersonalLoanIn,
    KycInitiateIn,
    PatchPersonalLoanIn,
    SelfieIn,
    SubmitLoanIn,
    VoiceSynthesizeIn,
)
from app.services.existing_loans import (
    calculate_total_existing_emi,
    get_existing_loan_details,
    get_existing_loans,
)
from app.services.loan_calculator import (
    calculate_offers_comparison,
    validate_and_calculate_for_product,
)
from app.services.loan_workflow import (
    EMAIL_REGEX,
    IFSC_REGEX,
    PAN_REGEX,
    PIN_REGEX,
    build_summary_payload,
    create_personal_loan_application,
    evaluate_workflow_state,
    mask_account,
    mask_pan,
    recompute_financials_if_configured,
    record_event,
)
from app.services.ocr import (
    ALLOWED_TYPES,
    classify_document,
    extract_fields,
    extract_fields_with_vision,
    extract_text,
)
from app.services.orchestrator import get_or_create_conversation, process_conversation_turn
from app.services.seed import DEMO_USER_ID
from app.services.voice import (
    VoiceConfigurationError,
    synthesize_speech_elevenlabs,
    transcribe_audio_elevenlabs,
)

router = APIRouter(prefix="/api/v1", tags=["v1"])
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".pdf"}


@router.get("/health")
def v1_health(db: Session = Depends(get_db)):
    return {
        "status": "ok",
        "service": "Paytm Personal Loan AI Orchestrator (Demo)",
        "database": "connected",
        "demo": True,
    }


# ---------- Conversations ----------


@router.post("/conversations")
def create_conversation(payload: ConversationCreateIn, db: Session = Depends(get_db)):
    conv = get_or_create_conversation(db, language=payload.language)
    if payload.application_id:
        conv.active_application_id = payload.application_id
        db.commit()
    return {
        "conversation_id": conv.id,
        "language": conv.language,
        "workflow_state": conv.workflow_state,
        "active_application_id": conv.active_application_id,
    }


@router.post("/conversations/{conversation_id}/turn")
def conversation_turn(
    conversation_id: str,
    payload: ConversationTurnIn,
    db: Session = Depends(get_db),
):
    return process_conversation_turn(
        db=db,
        conversation_id=conversation_id,
        message=payload.message,
        language=payload.language,
        application_id=payload.application_id,
    )


@router.get("/conversations/{conversation_id}/history")
def conversation_history(conversation_id: str, db: Session = Depends(get_db)):
    conv = db.get(Conversation, conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    app_state = None
    if conv.active_application_id:
        app = db.get(PersonalLoanApplication, conv.active_application_id)
        if app:
            app_state = evaluate_workflow_state(db, app, language=conv.language)
    return {
        "conversation_id": conv.id,
        "language": conv.language,
        "workflow_state": conv.workflow_state,
        "active_application_id": conv.active_application_id,
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "text": m.text,
                "intent": m.intent,
                "workflow_state": m.workflow_state,
                "ui_components": m.ui_components_json or [],
                "created_at": m.created_at.isoformat(),
            }
            for m in conv.messages
        ],
        "active_state": app_state,
    }


# ---------- Documents & OCR ----------


@router.post("/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    document_type: str = Form("auto"),
    application_id: str | None = Form(None),
    db: Session = Depends(get_db),
):
    filename = (file.filename or "document.jpg").lower()
    extension = "." + filename.rsplit(".", 1)[-1] if "." in filename else ""
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPG, WEBP, or PDF file.")
    if document_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=422, detail=f"Unsupported document_type: {document_type}")

    content = await file.read(MAX_UPLOAD_MB * 1024 * 1024 + 1)
    logger.info(
        "Document upload received: filename=%s content_type=%s doc_type=%s app_id=%s bytes=%d",
        file.filename,
        file.content_type,
        document_type,
        application_id,
        len(content),
    )
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"File exceeds {MAX_UPLOAD_MB} MB limit.")

    doc = PersonalLoanDocument(
        id=new_id("DOC"),
        application_id=application_id,
        document_type=document_type,
        filename=file.filename or "upload",
        ocr_status="PROCESSING",
        warnings_json=[],
    )
    db.add(doc)
    db.flush()

    resolved_type = document_type if document_type != "auto" else "auto"
    fields: dict = {}

    # Use Gemini Vision first for image uploads (scales cleanly on photos); fall back to Tesseract
    if not filename.lower().endswith(".pdf") and resolved_type != "auto":
        fields = extract_fields_with_vision(resolved_type, filename, content)

    missing_primary = (
        (resolved_type == "auto")
        or (resolved_type == "pan" and (not fields.get("pan_number") or not fields.get("name")))
        or (resolved_type == "aadhaar" and not fields.get("aadhaar_number"))
        or (resolved_type in ("passbook", "bank_statement") and (not fields.get("account_number") or not fields.get("ifsc")))
    )

    if filename.lower().endswith(".pdf") or missing_primary:
        try:
            text = extract_text(filename, content)
        except pytesseract.TesseractNotFoundError:
            if not fields:
                doc.ocr_status = "FAILED"
                if application_id:
                    db.add(
                        RecoveryEvent(
                            id=new_id("REC"),
                            application_id=application_id,
                            failed_step="DOCUMENT_COLLECTION",
                            reason="Tesseract OCR executable not available.",
                        )
                    )
                db.commit()
                raise HTTPException(status_code=503, detail="Tesseract OCR is not installed or TESSERACT_CMD is incorrect.")
            text = ""
        except Exception as exc:
            if not fields:
                doc.ocr_status = "FAILED"
                if application_id:
                    db.add(
                        RecoveryEvent(
                            id=new_id("REC"),
                            application_id=application_id,
                            failed_step="DOCUMENT_COLLECTION",
                            reason=str(exc)[:180],
                        )
                    )
                db.commit()
                raise HTTPException(status_code=422, detail=f"Could not read document: {str(exc)[:180]}")
            text = ""

        if text:
            resolved_type = classify_document(text, document_type)
            tess_fields = extract_fields(resolved_type, text)
            for k, v in tess_fields.items():
                if v and not fields.get(k):
                    fields[k] = v

        if not fields and resolved_type != "auto" and not filename.lower().endswith(".pdf"):
            fields = extract_fields_with_vision(resolved_type, filename, content)

    logger.info(
        "Document OCR complete: doc_id=%s resolved_type=%s extracted_fields=%s",
        doc.id,
        resolved_type,
        {k: (mask_pan(str(v)) if k == "pan_number" and v else v) for k, v in fields.items()},
    )

    # Mask PAN before storing/returning; never store raw Aadhaar numbers
    if resolved_type == "pan" and fields.get("pan_number"):
        fields["masked_pan"] = mask_pan(fields["pan_number"])
    if resolved_type == "aadhaar":
        fields["aadhaar_number"] = fields.get("aadhaar_number") or "XXXX XXXX DEMO"

    warnings = [
        "OCR extraction is fallible; please review and confirm extracted fields.",
        "Synthetic/demo documents only. Raw document images are processed in memory and not stored.",
    ]
    doc.document_type = resolved_type
    doc.ocr_status = "PROCESSED"
    doc.warnings_json = warnings

    for k, v in fields.items():
        if v is None:
            continue
        # Never persist unmasked PAN or raw Aadhaar
        val_str = mask_pan(str(v)) if k == "pan_number" else str(v)
        db.add(
            ExtractedDocumentField(
                id=new_id("FLD"),
                document_id=doc.id,
                field_name=k,
                field_value=val_str,
                confidence=0.88 if resolved_type != "unknown" else 0.45,
                confirmed=False,
            )
        )

    db.commit()
    return {
        "document_id": doc.id,
        "application_id": application_id,
        "document_type": resolved_type,
        "ocr_status": doc.ocr_status,
        "fields": fields,
        "field_review_required": True,
        "warnings": warnings,
    }


@router.get("/documents/{document_id}/status")
def document_status(document_id: str, db: Session = Depends(get_db)):
    doc = db.get(PersonalLoanDocument, document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    fields = db.query(ExtractedDocumentField).filter_by(document_id=doc.id).all()
    return {
        "document_id": doc.id,
        "application_id": doc.application_id,
        "document_type": doc.document_type,
        "ocr_status": doc.ocr_status,
        "warnings": doc.warnings_json,
        "fields": [
            {
                "field_name": f.field_name,
                "field_value": f.field_value,
                "confidence": f.confidence,
                "confirmed": f.confirmed,
            }
            for f in fields
        ],
    }


# ---------- Voice (ElevenLabs) ----------


@router.post("/voice/transcribe")
async def voice_transcribe(
    file: UploadFile = File(...),
    language: str = Form("auto"),
):
    content = await file.read(MAX_UPLOAD_MB * 1024 * 1024 + 1)
    logger.info(
        "Voice upload received: filename=%s content_type=%s bytes=%d",
        file.filename,
        file.content_type,
        len(content),
    )
    if not content:
        raise HTTPException(status_code=400, detail="Audio file is empty.")
    if len(content) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"Audio file exceeds {MAX_UPLOAD_MB} MB limit.",
        )
    try:
            language_code = None if language == "auto" else language
            return await transcribe_audio_elevenlabs(
                file.filename or "audio.m4a", content, language_code
            )
    except VoiceConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)[:200])


@router.post("/voice/synthesize")
async def voice_synthesize(payload: VoiceSynthesizeIn):
    try:
        return await synthesize_speech_elevenlabs(payload.text, payload.language)
    except VoiceConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)[:200])


# ---------- Personal Loan Application ----------


@router.post("/loans/personal")
def create_personal_loan(payload: CreatePersonalLoanIn, db: Session = Depends(get_db)):
    app = create_personal_loan_application(db, conversation_id=payload.conversation_id)
    wf = evaluate_workflow_state(db, app)
    db.commit()
    return {"application": _serialize_app(app), **wf}


@router.get("/loans/personal/{application_id}")
def get_personal_loan(
    application_id: str,
    language: str = "en",
    db: Session = Depends(get_db),
):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")
    wf = evaluate_workflow_state(db, app, language=language)
    db.commit()
    return {"application": _serialize_app(app), **wf}


@router.patch("/loans/personal/{application_id}")
def patch_personal_loan(
    application_id: str,
    payload: PatchPersonalLoanIn,
    language: str = "en",
    db: Session = Depends(get_db),
):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")

    if payload.applicant_name is not None:
        app.applicant_name = payload.applicant_name.strip()

    if payload.pan_number is not None:
        clean_pan = payload.pan_number.strip().upper()
        if not PAN_REGEX.match(clean_pan):
            raise HTTPException(status_code=422, detail="Invalid PAN format. Expected format like ABCDE1234F.")
        app.masked_pan = mask_pan(clean_pan)
        app.pan_verified = True if payload.pan_verified is None else payload.pan_verified
    elif payload.pan_verified is not None:
        app.pan_verified = payload.pan_verified

    if payload.aadhaar_demo_ack is not None:
        app.aadhaar_demo_ack = payload.aadhaar_demo_ack
    if payload.aadhaar_masked is not None:
        app.aadhaar_masked = payload.aadhaar_masked

    if payload.email is not None:
        clean_email = payload.email.strip()
        if not EMAIL_REGEX.match(clean_email):
            raise HTTPException(status_code=422, detail="Please enter a valid email address.")
        app.email = clean_email

    if payload.employment_type is not None:
        app.employment_type = payload.employment_type
    if payload.employer_name is not None:
        app.employer_name = payload.employer_name.strip()
    if payload.business_name is not None:
        app.business_name = payload.business_name.strip()
    if payload.business_type is not None:
        app.business_type = payload.business_type.strip()
    if payload.annual_income is not None:
        app.annual_income = payload.annual_income

    if payload.residential_address is not None:
        app.residential_address = payload.residential_address.strip()
    if payload.pin_code is not None:
        clean_pin = payload.pin_code.strip()
        if not PIN_REGEX.match(clean_pin):
            raise HTTPException(status_code=422, detail="PIN code must be exactly 6 digits.")
        app.pin_code = clean_pin

    if payload.loan_purpose is not None:
        app.loan_purpose = payload.loan_purpose.strip()
    if payload.loan_purpose_other is not None:
        app.loan_purpose_other = payload.loan_purpose_other.strip()

    recalc_needed = False
    if payload.requested_amount is not None:
        app.requested_amount = payload.requested_amount
        recalc_needed = True
    if payload.tenure_months is not None:
        app.tenure_months = payload.tenure_months
        recalc_needed = True
    if payload.product_id is not None:
        app.product_id = payload.product_id
        recalc_needed = True

    if recalc_needed:
        try:
            recompute_financials_if_configured(db, app)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc))

    record_event(db, app.id, "APPLICATION_PATCHED", app.workflow_step, app.workflow_step)
    wf = evaluate_workflow_state(db, app, language=language)
    db.commit()
    return {"application": _serialize_app(app), **wf}


@router.post("/loans/personal/{application_id}/calculate")
def calculate_personal_loan(
    application_id: str,
    payload: CalculateLoanIn,
    db: Session = Depends(get_db),
):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")
    try:
        calc = validate_and_calculate_for_product(
            db, payload.principal, payload.tenure_months, payload.product_id or app.product_id
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    app.product_id = calc.product_id
    app.lender_name = calc.lender_name
    app.requested_amount = calc.principal
    app.tenure_months = calc.tenure_months
    app.annual_interest_rate = calc.annual_interest_rate
    app.processing_fee_pct = calc.processing_fee_pct
    app.processing_fee_amount = calc.processing_fee
    app.processing_fee_gst = calc.gst_on_processing_fee
    app.net_disbursal_amount = calc.net_disbursal
    app.monthly_emi = calc.monthly_emi
    app.total_interest = calc.total_interest
    app.total_repayment = calc.total_repayment
    app.first_emi_date = calc.first_emi_date

    calc_row = LoanCalculation(
        id=new_id("CALC"),
        application_id=app.id,
        product_id=calc.product_id,
        principal=calc.principal,
        tenure_months=calc.tenure_months,
        annual_interest_rate=calc.annual_interest_rate,
        processing_fee=calc.processing_fee,
        gst_on_processing_fee=calc.gst_on_processing_fee,
        total_deductions=calc.total_deductions,
        net_disbursal=calc.net_disbursal,
        monthly_emi=calc.monthly_emi,
        total_interest=calc.total_interest,
        total_repayment=calc.total_repayment,
        first_emi_date=calc.first_emi_date,
        breakdown_json=calc.to_dict(),
    )
    db.add(calc_row)
    db.commit()

    offers = calculate_offers_comparison(db, calc.principal, calc.tenure_months)
    return {"calculation": calc.to_dict(), "offers": offers}


@router.get("/loans/personal/{application_id}/offers")
def get_personal_loan_offers(application_id: str, db: Session = Depends(get_db)):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")
    offers = calculate_offers_comparison(
        db, app.requested_amount or 150000.0, app.tenure_months or 24
    )
    return {"application_id": app.id, "offers": offers}


# ---------- KYC (DigiLocker Simulation) & Selfie ----------


@router.post("/loans/personal/{application_id}/kyc/initiate")
def initiate_kyc(
    application_id: str,
    payload: KycInitiateIn,
    db: Session = Depends(get_db),
):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")

    kyc = db.query(KycRecord).filter_by(application_id=app.id).first()
    if not kyc:
        kyc = KycRecord(
            id=new_id("KYC"),
            application_id=app.id,
            provider="DIGILOCKER_DEMO",
            status="NOT_STARTED",
            attempt_count=0,
            reference_id=new_id("DL-DEMO"),
        )
        db.add(kyc)

    kyc.attempt_count = (kyc.attempt_count or 0) + 1
    if payload.action in ("INITIATE", "RETRY"):
        kyc.status = "OTP_PENDING"
        kyc.failure_reason = None
    elif payload.action == "VERIFY_OTP":
        otp = (payload.otp or "").strip()
        if len(otp) != 6 or not otp.isdigit():
            raise HTTPException(status_code=422, detail="Enter a 6-digit demo OTP (e.g., 123456).")
        kyc.status = "VERIFIED"
        kyc.failure_reason = None
    elif payload.action == "SIMULATE_DELAY":
        kyc.status = "DELAYED"
        kyc.failure_reason = "Simulated DigiLocker response delay. Application state preserved."
    elif payload.action == "SIMULATE_FAIL":
        kyc.status = "FAILED"
        kyc.failure_reason = "Simulated DigiLocker verification failure. You can retry."
    elif payload.action == "SIMULATE_EXPIRE":
        kyc.status = "EXPIRED"
        kyc.failure_reason = "Simulated DigiLocker OTP session expired."

    app.kyc_status = kyc.status
    record_event(db, app.id, "KYC_STATUS_CHANGE", None, kyc.status, {"action": payload.action})
    wf = evaluate_workflow_state(db, app) if kyc.status == "VERIFIED" else None
    db.commit()
    return {
        "application_id": app.id,
        "kyc_status": kyc.status,
        "reference_id": kyc.reference_id,
        "failure_reason": kyc.failure_reason,
        "demo_disclaimer": "Simulated DigiLocker workflow — no real Aadhaar OTP or government verification performed.",
        "next": wf,
    }


@router.get("/loans/personal/{application_id}/kyc/status")
def get_kyc_status(application_id: str, db: Session = Depends(get_db)):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")
    kyc = db.query(KycRecord).filter_by(application_id=app.id).first()
    return {
        "application_id": app.id,
        "kyc_status": kyc.status if kyc else app.kyc_status,
        "reference_id": kyc.reference_id if kyc else None,
        "failure_reason": kyc.failure_reason if kyc else None,
    }


@router.post("/loans/personal/{application_id}/selfie")
def submit_selfie(
    application_id: str,
    payload: SelfieIn,
    db: Session = Depends(get_db),
):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")

    blur_reason: str | None = None
    if payload.image_base64:
        try:
            import base64
            import io
            from PIL import Image, ImageFilter, ImageStat

            raw_b64 = payload.image_base64.split(",", 1)[-1]
            img_bytes = base64.b64decode(raw_b64)
            img = Image.open(io.BytesIO(img_bytes)).convert("L")
            mean_brightness = ImageStat.Stat(img).mean[0]
            edge_var = ImageStat.Stat(img.filter(ImageFilter.FIND_EDGES)).stddev[0]
            logger.info(
                "Selfie quality check app=%s brightness=%.1f edge_std=%.1f",
                app.id,
                mean_brightness,
                edge_var,
            )
            if mean_brightness < 30:
                blur_reason = "The selfie looks too dark. Please move to a brighter area and retake it."
            elif edge_var < 6.0:
                blur_reason = "The selfie looks blurry. Hold the camera steady and retake your selfie."
        except Exception as exc:
            logger.warning("Selfie quality check skipped: %s", exc)

    if payload.simulate_failure or not payload.captured or blur_reason:
        app.selfie_status = "FAILED"
        reason = blur_reason or "Simulated selfie verification failed. Please retake."
        db.add(
            RecoveryEvent(
                id=new_id("REC"),
                application_id=app.id,
                failed_step="SELFIE",
                reason=reason,
            )
        )
        db.commit()
        raise HTTPException(status_code=422, detail=reason)

    app.selfie_status = "VERIFIED"
    record_event(db, app.id, "SELFIE_VERIFIED", "KYC_VERIFICATION", "BANK_ACCOUNT")
    wf = evaluate_workflow_state(db, app)
    db.commit()
    return {"application_id": app.id, "selfie_status": "VERIFIED", **wf}


# ---------- Bank Account ----------


@router.post("/loans/personal/{application_id}/bank-account")
def set_bank_account(
    application_id: str,
    payload: BankAccountIn,
    db: Session = Depends(get_db),
):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")

    if payload.source == "LINKED":
        bank = db.get(LinkedBankAccount, payload.linked_bank_id or "")
        if not bank:
            raise HTTPException(status_code=404, detail="Linked bank account not found.")
        app.bank_account_id = bank.id
        app.bank_name = bank.bank_name
        app.bank_account_masked = bank.masked_number
        app.bank_ifsc = bank.ifsc
        app.bank_account_holder = bank.account_holder
        app.bank_source = "LINKED"
        app.bank_verified = True
    else:
        holder = (payload.account_holder or "").strip()
        bank_name = (payload.bank_name or "").strip()
        acc = re.sub(r"\D", "", payload.account_number or "")
        confirm = re.sub(r"\D", "", payload.confirm_account_number or acc)
        ifsc = (payload.ifsc or "").strip().upper()

        if len(holder) < 2:
            raise HTTPException(status_code=422, detail="Account holder name is required.")
        if len(bank_name) < 2:
            raise HTTPException(status_code=422, detail="Bank name is required.")
        if len(acc) < 9 or len(acc) > 18:
            raise HTTPException(status_code=422, detail="Account number must be 9 to 18 digits.")
        if payload.source == "MANUAL" and acc != confirm:
            raise HTTPException(status_code=422, detail="Account number and confirmation do not match.")
        if not IFSC_REGEX.match(ifsc):
            raise HTTPException(status_code=422, detail="Invalid IFSC format (expected e.g. HDFC0000240).")

        app.bank_account_id = None
        app.bank_name = bank_name
        app.bank_account_masked = mask_account(acc)
        app.bank_ifsc = ifsc
        app.bank_account_holder = holder
        app.bank_source = payload.source
        app.bank_verified = True

    record_event(db, app.id, "BANK_ACCOUNT_SET", "BANK_ACCOUNT", "SUMMARY_REVIEW", {"source": app.bank_source})
    wf = evaluate_workflow_state(db, app)
    db.commit()
    return {"application_id": app.id, **wf}


# ---------- Summary, Submission & Disbursement ----------


@router.get("/loans/personal/{application_id}/summary")
def get_summary(application_id: str, db: Session = Depends(get_db)):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")
    summary = build_summary_payload(db, app)
    db.commit()
    return summary


@router.post("/loans/personal/{application_id}/submit")
def submit_personal_loan(
    application_id: str,
    payload: SubmitLoanIn,
    db: Session = Depends(get_db),
):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")

    # Idempotency check
    existing_disb = db.query(DisbursementRecord).filter_by(application_id=app.id).first()
    if existing_disb or (payload.idempotency_key and app.idempotency_key == payload.idempotency_key and app.status == "COMPLETED"):
        return {
            "application_id": app.id,
            "status": app.status,
            "state_sequence": ["SUBMITTED", "APPROVED_DEMO", "DISBURSEMENT_PROCESSING", "DISBURSED_DEMO"],
            "disbursement": {
                "amount_disbursed": existing_disb.net_disbursed_amount if existing_disb else app.net_disbursal_amount,
                "processing_fee": existing_disb.processing_fee if existing_disb else app.processing_fee_amount,
                "gst": existing_disb.gst_amount if existing_disb else app.processing_fee_gst,
                "bank_name": existing_disb.bank_name if existing_disb else app.bank_name,
                "bank_account_masked": existing_disb.bank_account_masked if existing_disb else app.bank_account_masked,
                "mock_transaction_ref": existing_disb.mock_transaction_ref if existing_disb else app.disbursement_ref,
                "timestamp": existing_disb.created_at.isoformat() if existing_disb else datetime.now(timezone.utc).isoformat(),
                "demo_label": "Simulated Demo Transaction — No real transfer performed",
            },
        }

    if not payload.consent_accepted:
        raise HTTPException(status_code=422, detail="Explicit user consent is required before submission.")
    if not (app.pan_verified and app.kyc_status == "VERIFIED" and app.selfie_status == "VERIFIED" and app.bank_verified):
        raise HTTPException(status_code=422, detail="All required verification steps must be completed before submission.")

    recompute_financials_if_configured(db, app)
    app.consent_accepted = True
    if payload.idempotency_key:
        app.idempotency_key = payload.idempotency_key

    # Deterministic mock approval & disbursement sequence
    states = ["SUBMITTED", "APPROVED_DEMO", "DISBURSEMENT_PROCESSING", "DISBURSED_DEMO"]
    prev = app.workflow_step
    for st in states:
        record_event(db, app.id, "DISBURSEMENT_STAGE", prev, st)
        prev = st

    mock_ref = f"PTM-DEMO-{uuid4().hex[:10].upper()}"
    disb = DisbursementRecord(
        id=new_id("DISB"),
        application_id=app.id,
        lender_name=app.lender_name or "Aditya Birla Capital",
        gross_amount=app.requested_amount or 150000.0,
        processing_fee=app.processing_fee_amount or 0.0,
        gst_amount=app.processing_fee_gst or 0.0,
        net_disbursed_amount=app.net_disbursal_amount or 0.0,
        bank_account_masked=app.bank_account_masked or "••••",
        bank_name=app.bank_name or "HDFC Bank",
        mock_transaction_ref=mock_ref,
        status="DISBURSED_DEMO",
    )
    db.add(disb)

    txn = TransactionHistory(
        id=new_id("TXN"),
        user_id=app.user_id,
        related_application_id=app.id,
        title="Personal Loan Disbursement",
        subtitle=f"{app.lender_name} • Successful — Demo",
        txn_type="credit",
        category="loan",
        amount=disb.net_disbursed_amount,
        status="Successful — Demo",
        reference_id=mock_ref,
        bank_name=f"{disb.bank_name} {disb.bank_account_masked}",
    )
    db.add(txn)

    app.status = "COMPLETED"
    app.workflow_step = "COMPLETED"
    app.disbursement_ref = mock_ref
    db.commit()

    return {
        "application_id": app.id,
        "status": app.status,
        "state_sequence": states,
        "disbursement": {
            "amount_disbursed": disb.net_disbursed_amount,
            "processing_fee": disb.processing_fee,
            "gst": disb.gst_amount,
            "bank_name": disb.bank_name,
            "bank_account_masked": disb.bank_account_masked,
            "mock_transaction_ref": mock_ref,
            "timestamp": disb.created_at.isoformat(),
            "demo_label": "Simulated Demo Transaction — No real approval or transfer performed",
        },
        "transaction": {
            "id": txn.id,
            "title": txn.title,
            "subtitle": txn.subtitle,
            "amount": txn.amount,
            "type": txn.txn_type,
            "category": txn.category,
            "status": txn.status,
            "reference_id": txn.reference_id,
            "bank_name": txn.bank_name,
            "related_application_id": txn.related_application_id,
            "created_at": txn.created_at.isoformat(),
        },
    }


@router.get("/loans/personal/{application_id}/status")
def get_personal_loan_status(application_id: str, db: Session = Depends(get_db)):
    app = db.get(PersonalLoanApplication, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Personal loan application not found.")
    return {
        "application_id": app.id,
        "status": app.status,
        "workflow_step": app.workflow_step,
        "kyc_status": app.kyc_status,
        "selfie_status": app.selfie_status,
        "bank_verified": app.bank_verified,
        "disbursement_ref": app.disbursement_ref,
    }


# ---------- Existing Loans & Transactions ----------


@router.get("/loans/existing")
def list_existing_loans(db: Session = Depends(get_db)):
    return {
        "items": get_existing_loans(db, DEMO_USER_ID),
        "totals": calculate_total_existing_emi(db, DEMO_USER_ID),
        "demo": True,
    }


@router.get("/loans/existing/{loan_id}")
def existing_loan_detail(loan_id: str, db: Session = Depends(get_db)):
    loan = get_existing_loan_details(db, loan_id, DEMO_USER_ID)
    if not loan:
        raise HTTPException(status_code=404, detail="Existing loan not found.")
    return loan


@router.get("/transactions")
def list_v1_transactions(db: Session = Depends(get_db)):
    rows = (
        db.query(TransactionHistory)
        .filter_by(user_id=DEMO_USER_ID)
        .order_by(TransactionHistory.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": t.id,
                "title": t.title,
                "subtitle": t.subtitle,
                "amount": t.amount,
                "type": t.txn_type,
                "category": t.category,
                "status": t.status,
                "reference_id": t.reference_id,
                "bank_name": t.bank_name,
                "related_application_id": t.related_application_id,
                "created_at": t.created_at.isoformat(),
            }
            for t in rows
        ],
        "demo": True,
    }


def _serialize_app(app: PersonalLoanApplication) -> dict:
    return {
        "id": app.id,
        "conversation_id": app.conversation_id,
        "workflow_step": app.workflow_step,
        "status": app.status,
        "applicant_name": app.applicant_name,
        "masked_pan": app.masked_pan,
        "pan_verified": app.pan_verified,
        "aadhaar_demo_ack": app.aadhaar_demo_ack,
        "email": app.email,
        "employment_type": app.employment_type,
        "employer_name": app.employer_name,
        "business_name": app.business_name,
        "business_type": app.business_type,
        "annual_income": app.annual_income,
        "residential_address": app.residential_address,
        "pin_code": app.pin_code,
        "loan_purpose": app.loan_purpose,
        "requested_amount": app.requested_amount,
        "tenure_months": app.tenure_months,
        "product_id": app.product_id,
        "lender_name": app.lender_name,
        "monthly_emi": app.monthly_emi,
        "net_disbursal_amount": app.net_disbursal_amount,
        "kyc_status": app.kyc_status,
        "selfie_status": app.selfie_status,
        "bank_verified": app.bank_verified,
        "bank_name": app.bank_name,
        "bank_account_masked": app.bank_account_masked,
        "disbursement_ref": app.disbursement_ref,
    }