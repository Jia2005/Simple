from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class ConversationCreateIn(BaseModel):
    language: Literal["en", "hi", "mr"] = "en"
    application_id: Optional[str] = None


class ConversationTurnIn(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    language: Literal["en", "hi", "mr"] = "en"
    application_id: Optional[str] = None


class CreatePersonalLoanIn(BaseModel):
    conversation_id: Optional[str] = None


class PatchPersonalLoanIn(BaseModel):
    applicant_name: Optional[str] = None
    pan_number: Optional[str] = None
    pan_verified: Optional[bool] = None
    aadhaar_demo_ack: Optional[bool] = None
    aadhaar_masked: Optional[str] = None
    email: Optional[str] = None
    employment_type: Optional[Literal["SALARIED", "SELF_EMPLOYED"]] = None
    employer_name: Optional[str] = None
    business_name: Optional[str] = None
    business_type: Optional[str] = None
    annual_income: Optional[float] = Field(default=None, gt=0)
    residential_address: Optional[str] = None
    pin_code: Optional[str] = None
    loan_purpose: Optional[str] = None
    loan_purpose_other: Optional[str] = None
    requested_amount: Optional[float] = Field(default=None, ge=25000, le=1000000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=60)
    product_id: Optional[str] = None


class CalculateLoanIn(BaseModel):
    principal: float = Field(ge=25000, le=1000000)
    tenure_months: int = Field(ge=6, le=60)
    product_id: Optional[str] = None


class KycInitiateIn(BaseModel):
    action: Literal["INITIATE", "VERIFY_OTP", "SIMULATE_DELAY", "SIMULATE_FAIL", "SIMULATE_EXPIRE", "RETRY"] = "INITIATE"
    otp: Optional[str] = None


class SelfieIn(BaseModel):
    captured: bool = True
    simulate_failure: bool = False
    image_base64: Optional[str] = None


class BankAccountIn(BaseModel):
    source: Literal["LINKED", "PASSBOOK_OCR", "CHEQUE_OCR", "MANUAL"]
    linked_bank_id: Optional[str] = None
    account_holder: Optional[str] = None
    bank_name: Optional[str] = None
    account_number: Optional[str] = None
    confirm_account_number: Optional[str] = None
    ifsc: Optional[str] = None


class SubmitLoanIn(BaseModel):
    consent_accepted: bool
    idempotency_key: Optional[str] = None


class VoiceSynthesizeIn(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
    language: Literal["en", "hi", "mr"] = "en"


class UiComponentSchema(BaseModel):
    id: str
    type: str
    props: dict[str, Any] = Field(default_factory=dict)
