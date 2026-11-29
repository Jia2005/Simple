import re
from typing import Any
from sqlalchemy.orm import Session
from app.models import (
    ApplicationEvent,
    LinkedBankAccount,
    PersonalLoanApplication,
    User,
    UserProfile,
    new_id,
)
from app.services.llm_provider import get_llm_provider
from app.services.loan_calculator import (
    calculate_offers_comparison,
    validate_and_calculate_for_product,
)
from app.services.seed import DEMO_USER_ID

PAN_REGEX = re.compile(r"^[A-Z]{5}[0-9]{4}[A-Z]$")
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PIN_REGEX = re.compile(r"^\d{6}$")
IFSC_REGEX = re.compile(r"^[A-Z]{4}0[A-Z0-9]{6}$")

WORKFLOW_STEPS = [
    "DOCUMENT_COLLECTION",
    "APPLICANT_INFO",
    "LOAN_CONFIGURATION",
    "KYC_VERIFICATION",
    "BANK_ACCOUNT",
    "SUMMARY_REVIEW",
    "COMPLETED",
]

LOAN_PURPOSES = [
    "Medical expenses",
    "Education",
    "Travel",
    "Debt consolidation",
    "Personal expenses",
    "Home-related expenses",
    "Other",
]


def mask_pan(pan: str) -> str:
    clean = re.sub(r"[^A-Za-z0-9]", "", pan).upper()
    if len(clean) == 10:
        return f"{clean[:2]}***{clean[5:]}"
    return clean


def mask_account(account_no: str) -> str:
    digits = re.sub(r"\D", "", account_no)
    if len(digits) >= 4:
        return f"•••• {digits[-4:]}"
    return "••••"


def record_event(
    db: Session,
    application_id: str,
    event_type: str,
    from_state: str | None,
    to_state: str | None,
    metadata: dict[str, Any] | None = None,
) -> None:
    db.add(
        ApplicationEvent(
            id=new_id("EVT"),
            application_id=application_id,
            event_type=event_type,
            from_state=from_state,
            to_state=to_state,
            metadata_json=metadata or {},
        )
    )


def create_personal_loan_application(
    db: Session,
    conversation_id: str | None = None,
    user_id: str = DEMO_USER_ID,
) -> PersonalLoanApplication:
    user = db.get(User, user_id)
    profile = db.query(UserProfile).filter_by(user_id=user_id).first()
    app = PersonalLoanApplication(
        id=new_id("PL"),
        user_id=user_id,
        conversation_id=conversation_id,
        workflow_step="DOCUMENT_COLLECTION",
        status="DRAFT",
        applicant_name=user.full_name if user else None,
        email=user.email if user else None,
        residential_address=profile.residential_address if profile else None,
        pin_code=profile.pin_code if profile else None,
        requested_amount=150000.0,
        tenure_months=24,
        product_id="pl-abfl",
        lender_name="Aditya Birla Capital",
    )
    db.add(app)
    db.flush()
    record_event(db, app.id, "APPLICATION_CREATED", None, "DOCUMENT_COLLECTION")
    db.commit()
    db.refresh(app)
    return app


def has_valid_employment_details(app: PersonalLoanApplication) -> bool:
    if app.employment_type == "SALARIED":
        return bool(app.employer_name and app.annual_income and app.annual_income > 0)
    if app.employment_type == "SELF_EMPLOYED":
        return bool(app.business_name and app.business_type and app.annual_income and app.annual_income > 0)
    return False


def recompute_financials_if_configured(db: Session, app: PersonalLoanApplication) -> None:
    amount = app.requested_amount or 150000.0
    tenure = app.tenure_months or 24
    calc = validate_and_calculate_for_product(db, amount, tenure, app.product_id)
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


def build_summary_payload(db: Session, app: PersonalLoanApplication) -> dict[str, Any]:
    if not app.monthly_emi:
        recompute_financials_if_configured(db, app)
    return {
        "application_id": app.id,
        "status": app.status,
        "workflow_step": app.workflow_step,
        "applicant": {
            "full_name": app.applicant_name or "Not provided",
            "email": app.email or "Not provided",
            "employment_type": app.employment_type or "Not provided",
            "employer_or_business": (
                app.employer_name
                if app.employment_type == "SALARIED"
                else app.business_name
            ) or "Not provided",
            "business_type": app.business_type,
            "annual_income": app.annual_income or 0,
            "address": app.residential_address or "Not provided",
            "pin_code": app.pin_code or "Not provided",
            "loan_purpose": (
                f"Other ({app.loan_purpose_other})"
                if app.loan_purpose == "Other" and app.loan_purpose_other
                else (app.loan_purpose or "Not provided")
            ),
        },
        "verification": {
            "pan_status": f"Verified ({app.masked_pan})" if app.pan_verified else "Pending",
            "aadhaar_digilocker_status": app.kyc_status,
            "selfie_status": app.selfie_status,
            "bank_account_status": (
                f"Verified ({app.bank_name} {app.bank_account_masked})"
                if app.bank_verified and app.bank_name
                else "Pending"
            ),
        },
        "loan_details": {
            "lender_name": app.lender_name or "Aditya Birla Capital",
            "loan_amount": app.requested_amount or 150000,
            "tenure_months": app.tenure_months or 24,
            "interest_rate": app.annual_interest_rate or 11.49,
            "processing_fee": app.processing_fee_amount or 0,
            "gst": app.processing_fee_gst or 0,
            "net_disbursal": app.net_disbursal_amount or 0,
            "monthly_emi": app.monthly_emi or 0,
            "total_interest": app.total_interest or 0,
            "total_repayment": app.total_repayment or 0,
            "first_emi_date": app.first_emi_date or "",
        },
        "consent_accepted": app.consent_accepted,
    }


def evaluate_workflow_state(
    db: Session,
    app: PersonalLoanApplication,
    language: str = "en",
    use_ai: bool = False,
) -> dict[str, Any]:
    """Determines the exact next unfinished step and optionally personalizes the message via Groq AI."""
    res = _evaluate_workflow_state_core(db, app, language=language)
    if not use_ai:
        return res

    provider = get_llm_provider()
    first_name = (app.applicant_name or "").strip().split(" ")[0]
    context_parts = [f"Step: {res['workflow_state']}"]
    if first_name:
        context_parts.append(f"Applicant first name: {first_name}")
    if app.requested_amount:
        context_parts.append(f"Requested amount: ₹{int(app.requested_amount):,}")
    if app.loan_purpose:
        context_parts.append(f"Purpose: {app.loan_purpose}")

    collected_fields = [
        label
        for label, value in (
            ("applicant name", app.applicant_name),
            ("email", app.email),
            ("employment type", app.employment_type),
            ("employer or business name", app.employer_name or app.business_name),
            ("business type", app.business_type),
            ("annual income", app.annual_income),
            ("residential address", app.residential_address),
            ("PIN code", app.pin_code),
            ("loan purpose", app.loan_purpose),
        )
        if value
    ]
    context_parts.append(
        "Already collected: " + (", ".join(collected_fields) if collected_fields else "no applicant details")
    )
    language_name = {"en": "English", "hi": "Hindi", "mr": "Marathi"}.get(language, "English")
    ai_msg = provider.generate_text(
        system_prompt=(
            f"You are LoanSaathi, Paytm's friendly AI loan assistant. Reply only in {language_name}. "
            "Keep this language fixed; do not switch or mix languages. "
            "Rewrite the required default guidance into one short, warm sentence. "
            "Ask only for the information named in that guidance; do not add unrelated or optional questions. "
            "Never ask for information already collected. Never invent or change rupee amounts, percentages, dates, or technical codes."
        ),
        user_prompt=(
            f"Context: {', '.join(context_parts)}\n"
            f"Default guidance: {res['assistant_message']}"
        ),
    )
    if ai_msg:
        res["assistant_message"] = ai_msg
    return res


def _evaluate_workflow_state_core(
    db: Session,
    app: PersonalLoanApplication,
    language: str = "en",
) -> dict[str, Any]:
    """Determines the exact next unfinished step and returns schema-validated UI components."""
    prev_step = app.workflow_step

    if app.status in ("COMPLETED", "DISBURSED_DEMO"):
        app.workflow_step = "COMPLETED"
        return {
            "workflow_state": "COMPLETED",
            "assistant_message": _msg(language, "completed"),
            "ui_components": [
                {
                    "id": f"disb-{app.id}",
                    "type": "loan_disbursement_success",
                    "props": {
                        "application_id": app.id,
                        "amount_disbursed": app.net_disbursal_amount or 0,
                        "processing_fee": app.processing_fee_amount or 0,
                        "gst": app.processing_fee_gst or 0,
                        "bank_name": app.bank_name or "Demo Bank",
                        "bank_account_masked": app.bank_account_masked or "••••",
                        "mock_transaction_ref": app.disbursement_ref or "DEMO-REF",
                        "demo_label": "Simulated Demo Transaction — No real transfer performed",
                    },
                },
            ],
            "requires_user_input": False,
        }

    # Step 2: PAN & Aadhaar Demo Documents
    if not (app.pan_verified and app.aadhaar_demo_ack):
        app.workflow_step = "DOCUMENT_COLLECTION"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        return {
            "workflow_state": "DOCUMENT_COLLECTION",
            "assistant_message": _msg(language, "documents"),
            "ui_components": [
                {
                    "id": f"doc-{app.id}",
                    "type": "personal_document_upload",
                    "props": {
                        "application_id": app.id,
                        "pan_verified": app.pan_verified,
                        "masked_pan": app.masked_pan,
                        "applicant_name": app.applicant_name,
                        "aadhaar_demo_ack": app.aadhaar_demo_ack,
                        "aadhaar_masked": app.aadhaar_masked,
                    },
                },
            ],
            "requires_user_input": True,
        }

    # Step 3A: Email
    if not app.email or not EMAIL_REGEX.match(app.email):
        app.workflow_step = "APPLICANT_INFO"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        return {
            "workflow_state": "APPLICANT_INFO",
            "assistant_message": _msg(language, "email"),
            "ui_components": [
                {
                    "id": f"emp-email-{app.id}",
                    "type": "employment_details_form",
                    "props": {
                        "application_id": app.id,
                        "mode": "email_only",
                        "email": app.email or "",
                    },
                },
            ],
            "requires_user_input": True,
        }

    # Step 3B + 3C Combined: Employment type + Conditional Employment Details in ONE card
    if not app.employment_type or not has_valid_employment_details(app):
        app.workflow_step = "APPLICANT_INFO"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        return {
            "workflow_state": "APPLICANT_INFO",
            "assistant_message": _msg(
                language,
                "employment_details" if app.employment_type else "employment_type",
            ),
            "ui_components": [
                {
                    "id": f"empform-{app.id}",
                    "type": "employment_details_form",
                    "props": {
                        "application_id": app.id,
                        "mode": "employment_combined",
                        "employment_type": app.employment_type,
                        "email": app.email or "",
                        "employer_name": app.employer_name or "",
                        "business_name": app.business_name or "",
                        "business_type": app.business_type or "",
                        "annual_income": app.annual_income or "",
                    },
                },
            ],
            "requires_user_input": True,
        }

    # Step 3D: Address & PIN code
    if not app.residential_address or not (app.pin_code and PIN_REGEX.match(app.pin_code)):
        app.workflow_step = "APPLICANT_INFO"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        return {
            "workflow_state": "APPLICANT_INFO",
            "assistant_message": _msg(language, "address"),
            "ui_components": [
                {
                    "id": f"addr-{app.id}",
                    "type": "address_confirmation",
                    "props": {
                        "application_id": app.id,
                        "residential_address": app.residential_address or "",
                        "pin_code": app.pin_code or "",
                        "prefilled_from_profile": bool(app.residential_address),
                    },
                },
            ],
            "requires_user_input": True,
        }

    # Step 3E: Purpose of loan
    if not app.loan_purpose:
        app.workflow_step = "APPLICANT_INFO"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        return {
            "workflow_state": "APPLICANT_INFO",
            "assistant_message": _msg(language, "purpose"),
            "ui_components": [
                {
                    "id": f"purpose-{app.id}",
                    "type": "loan_purpose_selector",
                    "props": {
                        "application_id": app.id,
                        "options": LOAN_PURPOSES,
                        "selected": app.loan_purpose,
                        "other_text": app.loan_purpose_other or "",
                    },
                },
            ],
            "requires_user_input": True,
        }

    # Step 4 & 5: Loan Configuration & Cost Breakdown (BEFORE final KYC)
    if not app.monthly_emi:
        recompute_financials_if_configured(db, app)
        app.workflow_step = "LOAN_CONFIGURATION"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        calc = validate_and_calculate_for_product(
            db, app.requested_amount or 150000.0, app.tenure_months or 24, app.product_id
        )
        offers = calculate_offers_comparison(
            db, app.requested_amount or 150000.0, app.tenure_months or 24
        )
        for idx, o in enumerate(offers):
            o["recommended"] = idx == 0
        return {
            "workflow_state": "LOAN_CONFIGURATION",
            "assistant_message": _msg(language, "loan_config"),
            "ui_components": [
                {
                    "id": f"slider-{app.id}",
                    "type": "loan_amount_slider",
                    "props": {
                        "application_id": app.id,
                        "amount": calc.principal,
                        "tenure_months": calc.tenure_months,
                        "allowed_tenures": [6, 12, 18, 24, 36],
                        "min": 25000,
                        "max": 1000000,
                        "step": 5000,
                        "presets": [50000, 150000, 300000, 500000],
                        "annual_interest_rate": calc.annual_interest_rate,
                        "processing_fee_pct": calc.processing_fee_pct,
                        "gst_pct": calc.gst_pct,
                        "lender_name": calc.lender_name,
                        "first_emi_date": calc.first_emi_date,
                        "selected_product_id": calc.product_id,
                        "offers": offers,
                        "breakdown": calc.to_dict(),
                    },
                },
            ],
            "requires_user_input": True,
        }

    # Step 6A: Mock DigiLocker KYC
    if app.kyc_status != "VERIFIED":
        app.workflow_step = "KYC_VERIFICATION"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        return {
            "workflow_state": "KYC_VERIFICATION",
            "assistant_message": _msg(language, "kyc"),
            "ui_components": [
                {
                    "id": f"kyc-{app.id}",
                    "type": "digilocker_kyc",
                    "props": {
                        "application_id": app.id,
                        "kyc_status": app.kyc_status,
                        "demo_disclaimer": "Simulated DigiLocker KYC demo — no real Aadhaar OTP is collected.",
                    },
                },
            ],
            "requires_user_input": True,
        }

    # Step 6B: Selfie capture
    if app.selfie_status != "VERIFIED":
        app.workflow_step = "KYC_VERIFICATION"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        return {
            "workflow_state": "KYC_VERIFICATION",
            "assistant_message": _msg(language, "selfie"),
            "ui_components": [
                {
                    "id": f"selfie-{app.id}",
                    "type": "selfie_capture",
                    "props": {
                        "application_id": app.id,
                        "selfie_status": app.selfie_status,
                    },
                },
            ],
            "requires_user_input": True,
        }

    # Step 7: Bank Account
    if not app.bank_verified:
        app.workflow_step = "BANK_ACCOUNT"
        _log_transition(db, app.id, prev_step, app.workflow_step)
        linked_banks = (
            db.query(LinkedBankAccount)
            .filter_by(user_id=app.user_id, eligible_for_disbursement=True)
            .all()
        )
        if linked_banks:
            return {
                "workflow_state": "BANK_ACCOUNT",
                "assistant_message": _msg(language, "bank_linked"),
                "ui_components": [
                    {
                        "id": f"bank-sel-{app.id}",
                        "type": "bank_account_selector",
                        "props": {
                            "application_id": app.id,
                            "accounts": [
                                {
                                    "id": b.id,
                                    "bank_name": b.bank_name,
                                    "account_type": b.account_type,
                                    "masked_number": b.masked_number,
                                    "ifsc": b.ifsc,
                                    "is_primary": b.is_primary,
                                }
                                for b in linked_banks
                            ],
                        },
                    },
                ],
                "requires_user_input": True,
            }
        return {
            "workflow_state": "BANK_ACCOUNT",
            "assistant_message": _msg(language, "bank_missing"),
            "ui_components": [
                {
                    "id": f"bank-up-{app.id}",
                    "type": "bank_details_upload",
                    "props": {"application_id": app.id},
                },
                {
                    "id": f"bank-man-{app.id}",
                    "type": "bank_details_manual_form",
                    "props": {"application_id": app.id},
                },
            ],
            "requires_user_input": True,
        }

    # Step 8: Complete Application Summary
    app.workflow_step = "SUMMARY_REVIEW"
    _log_transition(db, app.id, prev_step, app.workflow_step)
    summary = build_summary_payload(db, app)
    return {
        "workflow_state": "SUMMARY_REVIEW",
        "assistant_message": _msg(language, "summary"),
        "ui_components": [
            {
                "id": f"summary-{app.id}",
                "type": "application_summary",
                "props": summary,
            },
        ],
        "requires_user_input": True,
    }


def _log_transition(db: Session, app_id: str, prev_step: str | None, next_step: str) -> None:
    if prev_step != next_step:
        record_event(db, app_id, "STEP_TRANSITION", prev_step, next_step)


def _msg(language: str, key: str) -> str:
    messages = {
        "en": {
            "documents": "Sure! I can help you prepare your personal loan application. Please upload your PAN card and an Aadhaar-related demo document to get started.",
            "email": "Your documents look good! Please enter your email address for loan updates.",
            "employment_type": "Got it. Are you Salaried or Self-employed?",
            "employment_details": "Please share your employment and annual income details.",
            "address": "Please confirm or edit your residential address and 6-digit PIN code.",
            "purpose": "What is the purpose of this personal loan?",
            "loan_config": "Now choose your loan amount, tenure, and lender offer. The cost breakdown updates live.",
            "kyc": "Now let's complete your simulated DigiLocker KYC verification.",
            "selfie": "DigiLocker KYC is verified! Please capture a quick demo selfie to continue.",
            "bank_linked": "Select your linked Paytm bank account for loan disbursement, or provide another account.",
            "bank_missing": "How would you like to provide your bank details? Upload a passbook/cancelled cheque or enter them manually.",
            "summary": "Here is your complete personal loan application summary. Please review the details and confirm to submit.",
            "completed": "Your demo loan amount has been successfully disbursed!",
        },
        "hi": {
            "documents": "ज़रूर! मैं आपका पर्सनल लोन आवेदन तैयार करने में मदद करूँगा। कृपया शुरू करने के लिए अपना PAN कार्ड और एक डेमो आधार दस्तावेज़ अपलोड करें।",
            "email": "दस्तावेज़ सहेजे गए! कृपया अपडेट के लिए अपना ईमेल पता दर्ज करें।",
            "employment_type": "धन्यवाद। क्या आप वेतनभोगी (Salaried) हैं या स्व-रोज़गार (Self-employed)?",
            "employment_details": "कृपया अपने रोजगार और वार्षिक आय का विवरण दर्ज करें।",
            "address": "कृपया अपना पता और 6 अंकों का PIN कोड कन्फर्म या संपादित करें।",
            "purpose": "इस पर्सनल लोन का उद्देश्य क्या है?",
            "loan_config": "अब अपनी लोन राशि, अवधि और ऑफर चुनें। पूरा खर्च विवरण तुरंत अपडेट होगा।",
            "kyc": "अब चलिए आपका सिमुलेटेड DigiLocker KYC पूरा करते हैं।",
            "selfie": "DigiLocker KYC सत्यापित हो गया है! कृपया आगे बढ़ने के लिए एक डेमो सेल्फी लें।",
            "bank_linked": "लोन राशि प्राप्त करने के लिए अपना लिंक किया हुआ बैंक खाता चुनें, या नया खाता जोड़ें।",
            "bank_missing": "आप अपने बैंक विवरण कैसे देना चाहेंगे? पासबुक/कैंसल चेक अपलोड करें या मैन्युअल रूप से दर्ज करें।",
            "summary": "यहाँ आपके पर्सनल लोन आवेदन का पूरा सारांश है। कृपया समीक्षा करें और सबमिट करने की पुष्टि करें।",
            "completed": "आपकी डेमो लोन राशि सफलतापूर्वक ट्रांसफर हो गई है!",
        },
        "mr": {
            "documents": "नक्कीच! मी तुमचा वैयक्तिक कर्ज अर्ज तयार करण्यात मदत करेन. सुरुवात करण्यासाठी कृपया तुमचे PAN कार्ड आणि डेमो आधार दस्तऐवज अपलोड करा.",
            "email": "दस्तऐवज जतन झाले! कृपया अपडेटसाठी तुमचा ईमेल पत्ता प्रविष्ट करा.",
            "employment_type": "धन्यवाद. तुम्ही पगारदार (Salaried) आहात की स्वयंरोजगार (Self-employed)?",
            "employment_details": "कृपया तुमचा रोजगार आणि वार्षिक उत्पन्नाचा तपशील भरा.",
            "address": "कृपया तुमचा पत्ता आणि ६-अंकी PIN कोड तपासा किंवा संपादित करा.",
            "purpose": "या वैयक्तिक कर्जाचा उद्देश काय आहे?",
            "loan_config": "आता कर्जाची रक्कम, कालावधी आणि ऑफर निवडा. खर्चाचा तपशील लगेच अपडेट होईल.",
            "kyc": "आता तुमची सिम्युलेटेड DigiLocker KYC पूर्ण करूया.",
            "selfie": "DigiLocker KYC पूर्ण झाली आहे! पुढे जाण्यासाठी कृपया एक डेमो सेल्फी घ्या.",
            "bank_linked": "कर्जाची रक्कम मिळवण्यासाठी तुमचे लिंक केलेले बँक खाते निवडा किंवा नवीन खाते जोडा.",
            "bank_missing": "तुम्हाला बँक तपशील कसा द्यायचा आहे? पासबुक/रद्द चेक अपलोड करा किंवा स्वतः भरा.",
            "summary": "तुमच्या वैयक्तिक कर्ज अर्जाचा संपूर्ण सारांश खालीलप्रमाणे आहे. कृपया तपासा आणि सबमिट करा.",
            "completed": "तुमची डेमो कर्जाची रक्कम यशस्वीरित्या जमा झाली आहे!",
        },
    }
    lang_map = messages.get(language, messages["en"])
    return lang_map.get(key, messages["en"][key])
