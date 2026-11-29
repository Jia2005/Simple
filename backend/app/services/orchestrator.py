import logging
import re
from typing import Any
from sqlalchemy.orm import Session

logger = logging.getLogger("paytm.orchestrator")
from app.models import Conversation, Message, PersonalLoanApplication, new_id
from app.services.existing_loans import answer_existing_loan_query
from app.services.llm_provider import get_llm_provider
from app.services.loan_calculator import validate_and_calculate_for_product
from app.services.loan_workflow import (
    EMAIL_REGEX,
    PIN_REGEX,
    create_personal_loan_application,
    evaluate_workflow_state,
    recompute_financials_if_configured,
    record_event,
    _msg,
)
from app.services.seed import DEMO_USER_ID

START_LOAN_KEYWORDS = (
    "personal loan",
    "want a loan",
    "need a loan",
    "apply for loan",
    "loan of",
    "loan for",
    "loan chahiye",
    "पर्सनल लोन",
    "लोन चाहिए",
    "वैयक्तिक कर्ज",
    "कर्ज हवे",
    "loan",
    "lakh",
    "lac",
    "borrow",
    "wedding",
    "shaadi",
)

EXISTING_LOAN_KEYWORDS = (
    "existing loan",
    "my loans",
    "current loan",
    "next emi",
    "owe overall",
    "finish first",
    "repay extra",
    "previous repayment",
    "मेरा लोन",
    "मौजूदा लोन",
    "माझे कर्ज",
)

LANGUAGE_NAMES = {"en": "English", "hi": "Hindi", "mr": "Marathi"}


def _language_name(language: str) -> str:
    return LANGUAGE_NAMES.get(language, "English")


def _application_memory(app: PersonalLoanApplication | None) -> str:
    if not app:
        return "There is no active loan application."

    collected = []
    for label, value in (
        ("applicant name", app.applicant_name),
        ("email address", app.email),
        ("employment type", app.employment_type),
        ("employer or business name", app.employer_name or app.business_name),
        ("business type", app.business_type),
        ("annual income", app.annual_income),
        ("residential address", app.residential_address),
        ("PIN code", app.pin_code),
        ("loan purpose", app.loan_purpose),
        ("requested loan amount", app.requested_amount),
        ("loan tenure", app.tenure_months),
    ):
        if value:
            collected.append(label)
    collected_text = ", ".join(collected) if collected else "no applicant details yet"
    return (
        f"Current workflow step: {app.workflow_step}. "
        f"Already collected: {collected_text}. "
        "Treat this application state and the conversation history as memory; do not ask for collected details again."
    )


def _edit_confirmation(language: str) -> str:
    if language == "hi":
        return "ठीक है, आपकी जानकारी अपडेट कर दी है।"
    if language == "mr":
        return "ठीक आहे, तुमची माहिती अपडेट केली आहे."
    return "Got it — I’ve updated your details."


def _edit_prompt(language: str) -> str:
    if language == "hi":
        return "आप क्या बदलना चाहते हैं? नया विवरण बताइए या फ़ॉर्म में खुद भरें।"
    if language == "mr":
        return "तुम्हाला काय बदलायचे आहे? नवीन तपशील सांगा किंवा फॉर्ममध्ये भरा."
    return "What would you like to change? Tell me the new detail or enter it in the form."


def detect_intent(message: str, active_app: PersonalLoanApplication | None) -> str:
    q = message.lower().strip()
    if any(k in q for k in EXISTING_LOAN_KEYWORDS):
        return "GET_EXISTING_LOANS"
    if any(k in q for k in ("change", "edit", "update", "incorrect", "wrong", "modify", "बदल", "सुधार", "चुकीचा")):
        if active_app is not None:
            return "EDIT_PERSONAL_LOAN"
    if any(k in q for k in ("how is this calculated", "how calculated", "explain calculation", "कैसे कैलकुलेट", "कसे मोजले")):
        return "EXPLAIN_CALCULATION"
    if any(k in q for k in START_LOAN_KEYWORDS):
        return "START_PERSONAL_LOAN"
    if active_app is not None and active_app.status not in ("COMPLETED", "DISBURSED_DEMO"):
        return "CONTINUE_PERSONAL_LOAN"
    return "GENERAL_ASSIST"


def get_or_create_conversation(
    db: Session,
    conversation_id: str | None = None,
    language: str = "en",
    user_id: str = DEMO_USER_ID,
) -> Conversation:
    if conversation_id:
        conv = db.get(Conversation, conversation_id)
        if conv:
            if language and conv.language != language:
                conv.language = language
                db.commit()
            return conv
    conv = Conversation(
        id=conversation_id or new_id("CONV"),
        user_id=user_id,
        language=language or "en",
        workflow_state="IDLE",
        context_json={},
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


def _parse_amount_rupees(text: str) -> float | None:
    q = text.lower().replace(",", "")
    lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|लाख)", q)
    if lakh_match:
        return float(lakh_match.group(1)) * 100000.0
    k_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:k|thousand|हजार)", q)
    if k_match:
        return float(k_match.group(1)) * 1000.0
    num_match = re.search(r"₹?\s*(\d{4,7})", q)
    if num_match:
        return float(num_match.group(1))
    return None


def _parse_employment_type(text: str) -> str | None:
    normalized = text.lower()
    self_employed_patterns = (
        r"\bself[\s-]*employed\b",
        r"\bfreelanc(?:er|ing)?\b",
        r"\bentrepreneur\b",
        r"\bbusiness owner\b",
        r"\bown business\b",
        r"\b(?:in|run|manage)\s+(?:my\s+)?business\b",
        r"\bcontractor\b",
        r"स्वयंरोजगार|स्वरोजगार|अपना व्यवसाय|खुद का व्यवसाय|व्यवसाय करता|व्यवसाय करती|धंदा|स्वतःचा व्यवसाय",
    )
    salaried_patterns = (
        r"\bsalaried\b",
        r"\bsalary\b",
        r"(?<!self-)(?<!self )\bemployed\b",
        r"\bemployee\b",
        r"\bjob\b",
        r"\bwork(?:ing)? (?:for|at)\b",
        r"वेतनभोगी|नौकरी|नोकरी|पगारदार|पगारावर",
    )
    negative_prefix = re.compile(
        r"(?:\bnot\b|\bnever\b|\bdon't\b|\bdo not\b|नहीं|नाही)\s*$"
    )

    def has_positive_match(patterns: tuple[str, ...]) -> bool:
        for pattern in patterns:
            for match in re.finditer(pattern, normalized):
                prefix = normalized[max(0, match.start() - 24):match.start()]
                if not negative_prefix.search(prefix):
                    return True
        return False

    self_employed = has_positive_match(self_employed_patterns)
    salaried = has_positive_match(salaried_patterns)
    if self_employed == salaried:
        return None
    return "SELF_EMPLOYED" if self_employed else "SALARIED"


def _apply_natural_language_edit(
    db: Session,
    app: PersonalLoanApplication,
    message: str,
    language: str,
) -> tuple[bool, str]:
    """Uses Groq JSON extraction first (with regex fallback) to update targeted field(s) directly."""
    q = message.lower()
    updated_fields: list[str] = []

    # 1. AI-powered structured JSON edit extraction (Groq)
    provider = get_llm_provider()
    parsed = provider.generate_json(
        system_prompt=(
            "You update fields on a personal loan application from the user's message. "
            "Return ONLY JSON with keys:\n"
            '{"updates": {"requested_amount": number|null, "tenure_months": number|null, '
            '"email": string|null, "residential_address": string|null, "pin_code": string|null, '
            '"loan_purpose": string|null, "employment_type": "SALARIED"|"SELF_EMPLOYED"|null, '
            '"employer_name": string|null, "business_name": string|null, "business_type": string|null, '
            '"annual_income": number|null}, '
            '"missing_value_field": "email"|"address"|"purpose"|null}\n'
            "Rules:\n"
            "- Convert lakhs (e.g. 1.5 lakh -> 150000).\n"
            "- Understand English, Hindi, or Marathi. Employment type must be exactly SALARIED or SELF_EMPLOYED.\n"
            "- Only populate fields explicitly changed by the user; leave others null.\n"
            "- If the user asks to change email/address/purpose WITHOUT giving the new value, set missing_value_field."
        ),
        user_prompt=message,
    )
    if isinstance(parsed, dict):
        updates = parsed.get("updates") or {}
        if isinstance(updates, dict):
            amt = updates.get("requested_amount")
            ten = updates.get("tenure_months")
            if isinstance(amt, (int, float)) or isinstance(ten, (int, float)):
                new_amt = float(amt) if isinstance(amt, (int, float)) else (app.requested_amount or 150000.0)
                new_ten = int(ten) if isinstance(ten, (int, float)) else (app.tenure_months or 24)
                try:
                    validate_and_calculate_for_product(db, new_amt, new_ten, app.product_id)
                except ValueError as exc:
                    return False, str(exc)
                if isinstance(amt, (int, float)):
                    app.requested_amount = new_amt
                    updated_fields.append(f"loan amount to ₹{int(new_amt):,}")
                if isinstance(ten, (int, float)):
                    app.tenure_months = new_ten
                    updated_fields.append(f"tenure to {new_ten} months")
                recompute_financials_if_configured(db, app)

            if isinstance(updates.get("email"), str) and EMAIL_REGEX.match(updates["email"].strip()):
                app.email = updates["email"].strip()
                updated_fields.append(f"email to {app.email}")

            if isinstance(updates.get("residential_address"), str) and len(updates["residential_address"].strip()) >= 5:
                app.residential_address = updates["residential_address"].strip()
                updated_fields.append("residential address")

            if isinstance(updates.get("pin_code"), str) and PIN_REGEX.match(updates["pin_code"].strip()):
                app.pin_code = updates["pin_code"].strip()
                updated_fields.append(f"PIN code to {app.pin_code}")

            if isinstance(updates.get("loan_purpose"), str) and updates["loan_purpose"].strip():
                app.loan_purpose = updates["loan_purpose"].strip()
                updated_fields.append(f"loan purpose to {app.loan_purpose}")

            employment_type = _parse_employment_type(message)
            if employment_type and employment_type != app.employment_type:
                app.employment_type = employment_type
                updated_fields.append("employment type")

            if isinstance(updates.get("employer_name"), str) and updates["employer_name"].strip():
                app.employer_name = updates["employer_name"].strip()
                updated_fields.append("employer name")

            if isinstance(updates.get("business_name"), str) and updates["business_name"].strip():
                app.business_name = updates["business_name"].strip()
                updated_fields.append("business name")

            if isinstance(updates.get("business_type"), str) and updates["business_type"].strip():
                app.business_type = updates["business_type"].strip()
                updated_fields.append("business type")

            if isinstance(updates.get("annual_income"), (int, float)) and float(updates["annual_income"]) > 0:
                app.annual_income = float(updates["annual_income"])
                updated_fields.append(f"annual income to ₹{int(app.annual_income):,}")

        missing = parsed.get("missing_value_field")
        if not updated_fields and missing in ("email", "address", "purpose"):
            if missing == "email":
                app.email = None
                db.commit()
                return True, _edit_prompt(language)
            if missing == "address":
                app.residential_address = None
                db.commit()
                return True, _edit_prompt(language)
            if missing == "purpose":
                app.loan_purpose = None
                db.commit()
                return True, _edit_prompt(language)

    income_context = any(
        word in q
        for word in (
            "income",
            "salary",
            "earn",
            "make",
            "making",
            "annual",
            "उत्पन्न",
            "आय",
            "कमाता",
            "कमाती",
            "कमावतो",
            "कमावते",
            "पगार",
        )
    )
    if income_context and not any(field.startswith("annual income") for field in updated_fields):
        income = _parse_amount_rupees(message)
        if income and income > 0:
            app.annual_income = income
            updated_fields.append(f"annual income to ₹{int(income):,}")

    # 2. Deterministic regex fallback if AI returned nothing
    if not updated_fields:
        if (
            any(w in q for w in ("amount", "loan", "₹", "राशि", "रक्कम"))
            or ("lakh" in q or "lac" in q or "लाख" in q) and not income_context
        ) and not ("tenure" in q or "month" in q):
            amt = _parse_amount_rupees(message)
            if amt is not None:
                try:
                    validate_and_calculate_for_product(db, amt, app.tenure_months or 24, app.product_id)
                except ValueError as exc:
                    return False, str(exc)
                app.requested_amount = amt
                recompute_financials_if_configured(db, app)
                updated_fields.append(f"loan amount to ₹{int(amt):,}")

        employment_type = _parse_employment_type(message)
        if employment_type and employment_type != app.employment_type:
            app.employment_type = employment_type
            updated_fields.append("employment type")

        tenure_match = re.search(r"\b(6|12|18|24|36)\s*(?:month|months|mo|महीने|महिने)?\b", q)
        if tenure_match and any(w in q for w in ("month", "tenure", "instead", "महीने", "महिने", "अवधि")):
            tenure = int(tenure_match.group(1))
            try:
                validate_and_calculate_for_product(db, app.requested_amount or 150000.0, tenure, app.product_id)
            except ValueError as exc:
                return False, str(exc)
            app.tenure_months = tenure
            recompute_financials_if_configured(db, app)
            updated_fields.append(f"tenure to {tenure} months")

        email_match = re.search(r"([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})", message)
        if email_match:
            app.email = email_match.group(1).strip()
            updated_fields.append(f"email to {app.email}")
        elif "email" in q or "ईमेल" in q:
            app.email = None
            db.commit()
            return True, _edit_prompt(language)

        pin_match = re.search(r"\b(\d{6})\b", message)
        if pin_match and any(w in q for w in ("pin", "pincode", "address", "पता", "पत्ता")):
            app.pin_code = pin_match.group(1)
            updated_fields.append(f"PIN code to {app.pin_code}")

        addr_val_match = re.search(r"(?:address|पता|पत्ता)\s*(?:to|as|is|:)\s*(.+)$", message, re.IGNORECASE)
        if addr_val_match and len(addr_val_match.group(1).strip()) >= 5:
            app.residential_address = addr_val_match.group(1).strip().rstrip(".")
            updated_fields.append("residential address")
        elif ("address" in q or "पता" in q or "पत्ता" in q) and not pin_match:
            app.residential_address = None
            db.commit()
            return True, _edit_prompt(language)

    if updated_fields:
        record_event(db, app.id, "FIELD_UPDATED_NL", app.workflow_step, app.workflow_step, {"fields": updated_fields})
        db.commit()
        return True, _edit_confirmation(language)

    return False, _edit_prompt(language)


def explain_calculation_text(app: PersonalLoanApplication | None, language: str) -> str:
    p = int(app.requested_amount or 150000) if app else 150000
    n = int(app.tenure_months or 24) if app else 24
    r = app.annual_interest_rate or 11.49 if app else 11.49
    emi = int(round(app.monthly_emi or 7025)) if app else 7025
    fee = int(round(app.processing_fee_amount or 3000)) if app else 3000
    gst = int(round(app.processing_fee_gst or 540)) if app else 540
    net = int(round(app.net_disbursal_amount or (p - fee - gst))) if app else (p - fee - gst)

    provider = get_llm_provider()
    llm_reply = provider.generate_text(
        system_prompt=(
            f"Explain this reducing-balance loan calculation simply in {_language_name(language)} only. "
            "Do not switch or mix languages. Use ONLY the exact numbers given. "
            "Do not invent or change any figure. Keep it under 4 short sentences."
        ),
        user_prompt=(
            f"Principal: ₹{p:,}, Tenure: {n} months, Annual rate: {r}% p.a., "
            f"Monthly EMI: ₹{emi:,}, Processing fee: ₹{fee:,}, GST (18%): ₹{gst:,}, Net disbursal: ₹{net:,}."
        ),
    )
    if llm_reply:
        return llm_reply

    if language == "hi":
        return (
            f"आपकी ₹{p:,} की राशि पर {r}% वार्षिक (reducing balance) ब्याज दर से {n} महीनों की मासिक EMI ₹{emi:,} बनती है। "
            f"₹{fee:,} प्रोसेसिंग फीस और ₹{gst:,} GST कटने के बाद आपके खाते में ₹{net:,} जमा होंगे।"
        )
    if language == "mr":
        return (
            f"तुमच्या ₹{p:,} रकमेवर {r}% वार्षिक (reducing balance) दराने {n} महिन्यांसाठी मासिक EMI ₹{emi:,} येतो. "
            f"₹{fee:,} प्रोसेसिंग फी आणि ₹{gst:,} GST वजा केल्यानंतर तुमच्या खात्यात ₹{net:,} जमा होतील."
        )
    return (
        f"Your monthly EMI of ₹{emi:,} is computed using the reducing-balance formula on ₹{p:,} at {r}% p.a. over {n} months. "
        f"Processing fee (₹{fee:,}) plus 18% GST (₹{gst:,}) are deducted upfront, giving a net disbursal of ₹{net:,}."
    )


def process_conversation_turn(
    db: Session,
    conversation_id: str | None,
    message: str,
    language: str = "en",
    application_id: str | None = None,
) -> dict[str, Any]:
    conv = get_or_create_conversation(db, conversation_id, language=language)
    app_id = application_id or conv.active_application_id
    active_app = db.get(PersonalLoanApplication, app_id) if app_id else None

    # Save user message
    user_msg = Message(
        id=new_id("MSG"),
        conversation_id=conv.id,
        role="user",
        text=message,
    )
    db.add(user_msg)
    db.commit()

    # Load recent conversation history for memory (excluding the message just inserted)
    recent_messages = (
        db.query(Message)
        .filter(
            Message.conversation_id == conv.id,
            Message.id != user_msg.id,
            Message.text != "",
        )
        .order_by(Message.created_at.desc(), Message.id.desc())
        .limit(24)
        .all()
    )
    history_rows = [
        {"role": m.role, "text": m.text}
        for m in reversed(recent_messages)
        if (m.text or "").strip()
    ]

    intent = detect_intent(message, active_app)
    logger.info(
        "Turn received: conv=%s app=%s lang=%s intent=%s msg=%r",
        conv.id,
        active_app.id if active_app else None,
        language,
        intent,
        message[:120],
    )

    if intent == "GET_EXISTING_LOANS":
        reply_text, components = answer_existing_loan_query(db, message, language=language)
        result = {
            "conversation_id": conv.id,
            "application_id": active_app.id if active_app else None,
            "intent": "GET_EXISTING_LOANS",
            "workflow_state": conv.workflow_state,
            "assistant_message": reply_text,
            "ui_components": components,
            "requires_user_input": False,
        }
    elif intent == "EXPLAIN_CALCULATION":
        reply_text = explain_calculation_text(active_app, language)
        result = {
            "conversation_id": conv.id,
            "application_id": active_app.id if active_app else None,
            "intent": "EXPLAIN_CALCULATION",
            "workflow_state": active_app.workflow_step if active_app else conv.workflow_state,
            "assistant_message": reply_text,
            "ui_components": [],
            "requires_user_input": True,
        }
    elif intent == "START_PERSONAL_LOAN":
        if not active_app or active_app.status in ("COMPLETED", "DISBURSED_DEMO"):
            active_app = create_personal_loan_application(db, conversation_id=conv.id)
        parsed_amt = _parse_amount_rupees(message)
        if parsed_amt and 10000 <= parsed_amt <= 2000000:
            active_app.requested_amount = parsed_amt
        q_lower = message.lower()
        purpose_map = (
            (("wedding", "shaadi", "marriage"), "Wedding/Personal expenses"),
            (("medical", "hospital", "health"), "Medical expenses"),
            (("education", "study", "college", "tuition"), "Education"),
            (("travel", "trip", "vacation"), "Travel"),
            (("home", "house", "renovation"), "Home-related expenses"),
            (("debt", "consolidat"), "Debt consolidation"),
        )
        for kws, label in purpose_map:
            if any(kw in q_lower for kw in kws):
                active_app.loan_purpose = label
                break
        conv.active_application_id = active_app.id
        wf = evaluate_workflow_state(db, active_app, language=language, use_ai=False)
        conv.workflow_state = wf["workflow_state"]
        db.commit()

        result = {
            "conversation_id": conv.id,
            "application_id": active_app.id,
            "intent": "START_PERSONAL_LOAN",
            **wf,
        }
    elif intent == "EDIT_PERSONAL_LOAN" and active_app:
        ok, edit_msg = _apply_natural_language_edit(db, active_app, message, language)
        if ok:
            wf = evaluate_workflow_state(db, active_app, language=language, use_ai=False)
            conv.workflow_state = wf["workflow_state"]
            db.commit()
            result = {
                "conversation_id": conv.id,
                "application_id": active_app.id,
                "intent": "EDIT_PERSONAL_LOAN",
                "workflow_state": wf["workflow_state"],
                "assistant_message": edit_msg,
                "ui_components": wf["ui_components"],
                "requires_user_input": True,
            }
        else:
            result = {
                "conversation_id": conv.id,
                "application_id": active_app.id,
                "intent": "EDIT_PERSONAL_LOAN",
                "workflow_state": active_app.workflow_step,
                "assistant_message": _edit_prompt(language),
                "ui_components": [],
                "requires_user_input": True,
            }
    elif intent == "CONTINUE_PERSONAL_LOAN" and active_app:
        if active_app.workflow_step == "APPLICANT_INFO":
            if active_app.email and not active_app.employment_type:
                employment_type = _parse_employment_type(message)
                if employment_type:
                    active_app.employment_type = employment_type
                    record_event(
                        db,
                        active_app.id,
                        "FIELD_UPDATED_VOICE",
                        active_app.workflow_step,
                        active_app.workflow_step,
                        {"fields": ["employment type"]},
                    )
                    db.commit()
                    if re.search(
                        r"\d|lakh|lac|income|earn|company|business|employer|"
                        r"work(?:ing)? (?:for|at)|\b(?:at|for)\s+[A-Za-z]|"
                        r"उत्पन्न|आय|कमाता|कमाती|कमावतो|कमावते|कंपनी|व्यवसाय",
                        message,
                        re.IGNORECASE,
                    ):
                        _apply_natural_language_edit(db, active_app, message, language)
            else:
                _apply_natural_language_edit(db, active_app, message, language)

        wf = evaluate_workflow_state(db, active_app, language=language, use_ai=False)
        if active_app.email and not active_app.employment_type:
            wf["assistant_message"] = _msg(language, "employment_type")
        conv.workflow_state = wf["workflow_state"]
        db.commit()
        result = {
            "conversation_id": conv.id,
            "application_id": active_app.id,
            "intent": "CONTINUE_PERSONAL_LOAN",
            **wf,
        }
    else:
        from app.services.assistant import reply_to_message
        legacy = reply_to_message(message)
        provider = get_llm_provider()
        llm_reply = provider.generate_text(
            system_prompt=(
                f"You are LoanSaathi, Paytm's warm, human-like AI financial assistant. Reply only in {_language_name(language)}. "
                "Keep this language fixed; do not switch or mix languages. "
                "Use the conversation history and application memory; never ask for details already provided. "
                "Answer only what the user asked, in 1-3 concise sentences. "
                "Do not add unrelated or optional questions. Never invent personal account numbers, balances, or fake loan offers."
            ),
            user_prompt=f"Application memory: {_application_memory(active_app)}\nUser said: {message}",
            history=history_rows,
        )
        result = {
            "conversation_id": conv.id,
            "application_id": active_app.id if active_app else None,
            "intent": "GENERAL_ASSIST",
            "workflow_state": conv.workflow_state,
            "assistant_message": llm_reply or legacy.text,
            "ui_components": [],
            "actions": [],
            "requires_user_input": False,
        }

    # Persist assistant message
    bot_msg = Message(
        id=new_id("MSG"),
        conversation_id=conv.id,
        role="assistant",
        text=result["assistant_message"],
        intent=result["intent"],
        workflow_state=result["workflow_state"],
        ui_components_json=result.get("ui_components", []),
    )
    db.add(bot_msg)
    db.commit()
    logger.info(
        "Turn complete: conv=%s intent=%s workflow_state=%s reply=%r",
        conv.id,
        result["intent"],
        result["workflow_state"],
        result["assistant_message"][:140],
    )
    return result
