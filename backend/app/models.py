from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:10].upper()}"


class User(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True)
    full_name = Column(String(160), nullable=False)
    phone = Column(String(32), nullable=False)
    email = Column(String(160), nullable=False)
    paytm_handle = Column(String(120), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    preferences = relationship("UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan")
    bank_accounts = relationship("LinkedBankAccount", back_populates="user", cascade="all, delete-orphan")


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False, unique=True)
    residential_address = Column(Text, nullable=True)
    city = Column(String(80), nullable=True)
    pin_code = Column(String(12), nullable=True)
    employment_type = Column(String(32), nullable=True)
    employer_or_business = Column(String(160), nullable=True)
    annual_income = Column(Float, nullable=True)
    kyc_verified = Column(Boolean, default=False, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="profile")


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False, unique=True)
    preferred_language = Column(String(16), default="en", nullable=False)
    voice_enabled = Column(Boolean, default=True, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="preferences")


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False)
    active_application_id = Column(String(64), nullable=True)
    language = Column(String(16), default="en", nullable=False)
    workflow_state = Column(String(64), default="IDLE", nullable=False)
    context_json = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    messages = relationship("Message", back_populates="conversation", order_by="Message.created_at", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"

    id = Column(String(64), primary_key=True)
    conversation_id = Column(String(64), ForeignKey("conversations.id"), nullable=False, index=True)
    role = Column(String(24), nullable=False)  # user | assistant
    text = Column(Text, nullable=False)
    intent = Column(String(64), nullable=True)
    workflow_state = Column(String(64), nullable=True)
    ui_components_json = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    conversation = relationship("Conversation", back_populates="messages")


class PersonalLoanApplication(Base):
    __tablename__ = "personal_loan_applications"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    conversation_id = Column(String(64), nullable=True, index=True)
    workflow_step = Column(String(64), default="INTENT_CAPTURED", nullable=False)
    status = Column(String(64), default="DRAFT", nullable=False)

    # Applicant info
    applicant_name = Column(String(160), nullable=True)
    masked_pan = Column(String(20), nullable=True)
    pan_verified = Column(Boolean, default=False, nullable=False)
    aadhaar_demo_ack = Column(Boolean, default=False, nullable=False)
    aadhaar_masked = Column(String(32), nullable=True)

    email = Column(String(160), nullable=True)
    employment_type = Column(String(32), nullable=True)  # SALARIED | SELF_EMPLOYED
    employer_name = Column(String(160), nullable=True)
    business_name = Column(String(160), nullable=True)
    business_type = Column(String(120), nullable=True)
    annual_income = Column(Float, nullable=True)

    residential_address = Column(Text, nullable=True)
    pin_code = Column(String(12), nullable=True)
    loan_purpose = Column(String(120), nullable=True)
    loan_purpose_other = Column(String(240), nullable=True)

    # Loan configuration
    product_id = Column(String(64), nullable=True)
    lender_name = Column(String(160), nullable=True)
    requested_amount = Column(Float, nullable=True)
    tenure_months = Column(Integer, nullable=True)
    annual_interest_rate = Column(Float, nullable=True)
    processing_fee_pct = Column(Float, nullable=True)
    processing_fee_amount = Column(Float, nullable=True)
    processing_fee_gst = Column(Float, nullable=True)
    net_disbursal_amount = Column(Float, nullable=True)
    monthly_emi = Column(Float, nullable=True)
    total_interest = Column(Float, nullable=True)
    total_repayment = Column(Float, nullable=True)
    first_emi_date = Column(String(32), nullable=True)

    # KYC & Selfie
    kyc_status = Column(String(32), default="NOT_STARTED", nullable=False)
    selfie_status = Column(String(32), default="NOT_STARTED", nullable=False)

    # Bank account
    bank_account_id = Column(String(64), nullable=True)
    bank_name = Column(String(120), nullable=True)
    bank_account_masked = Column(String(32), nullable=True)
    bank_ifsc = Column(String(16), nullable=True)
    bank_account_holder = Column(String(160), nullable=True)
    bank_source = Column(String(32), nullable=True)  # LINKED | PASSBOOK_OCR | CHEQUE_OCR | MANUAL
    bank_verified = Column(Boolean, default=False, nullable=False)

    # Consent & Idempotency
    consent_accepted = Column(Boolean, default=False, nullable=False)
    idempotency_key = Column(String(128), nullable=True, unique=True)
    disbursement_ref = Column(String(64), nullable=True)
    last_error = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class PersonalLoanDocument(Base):
    __tablename__ = "personal_loan_documents"

    id = Column(String(64), primary_key=True)
    application_id = Column(String(64), ForeignKey("personal_loan_applications.id"), nullable=True, index=True)
    document_type = Column(String(48), nullable=False)
    filename = Column(String(255), nullable=False)
    ocr_status = Column(String(32), default="PROCESSED", nullable=False)
    warnings_json = Column(JSON, default=list, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ExtractedDocumentField(Base):
    __tablename__ = "extracted_document_fields"

    id = Column(String(64), primary_key=True)
    document_id = Column(String(64), ForeignKey("personal_loan_documents.id"), nullable=False, index=True)
    field_name = Column(String(64), nullable=False)
    field_value = Column(String(255), nullable=True)
    confidence = Column(Float, default=0.85, nullable=False)
    confirmed = Column(Boolean, default=False, nullable=False)


class KycRecord(Base):
    __tablename__ = "kyc_records"

    id = Column(String(64), primary_key=True)
    application_id = Column(String(64), ForeignKey("personal_loan_applications.id"), nullable=False, index=True)
    provider = Column(String(48), default="DIGILOCKER_DEMO", nullable=False)
    status = Column(String(32), default="NOT_STARTED", nullable=False)
    reference_id = Column(String(64), nullable=True)
    attempt_count = Column(Integer, default=0, nullable=False)
    failure_reason = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class LinkedBankAccount(Base):
    __tablename__ = "linked_bank_accounts"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    bank_name = Column(String(120), nullable=False)
    account_type = Column(String(64), nullable=False)
    masked_number = Column(String(32), nullable=False)
    ifsc = Column(String(16), nullable=False)
    account_holder = Column(String(160), nullable=False)
    balance = Column(Float, default=0.0, nullable=False)
    is_primary = Column(Boolean, default=False, nullable=False)
    eligible_for_disbursement = Column(Boolean, default=True, nullable=False)

    user = relationship("User", back_populates="bank_accounts")


class LoanProduct(Base):
    __tablename__ = "loan_products"

    id = Column(String(64), primary_key=True)
    lender_name = Column(String(160), nullable=False)
    tag = Column(String(80), nullable=False)
    min_amount = Column(Float, nullable=False)
    max_amount = Column(Float, nullable=False)
    allowed_tenures_json = Column(JSON, nullable=False)
    annual_interest_rate = Column(Float, nullable=False)
    interest_methodology = Column(String(32), default="REDUCING_BALANCE", nullable=False)
    processing_fee_pct = Column(Float, nullable=False)
    gst_pct = Column(Float, default=18.0, nullable=False)
    additional_charges = Column(Float, default=0.0, nullable=False)
    broken_period_interest_enabled = Column(Boolean, default=False, nullable=False)
    disbursal_eta = Column(String(80), nullable=False)


class LoanOffer(Base):
    __tablename__ = "loan_offers"

    id = Column(String(64), primary_key=True)
    application_id = Column(String(64), ForeignKey("personal_loan_applications.id"), nullable=False, index=True)
    product_id = Column(String(64), ForeignKey("loan_products.id"), nullable=False)
    lender_name = Column(String(160), nullable=False)
    annual_interest_rate = Column(Float, nullable=False)
    processing_fee_pct = Column(Float, nullable=False)
    monthly_emi = Column(Float, nullable=False)
    net_disbursal = Column(Float, nullable=False)
    total_repayment = Column(Float, nullable=False)
    selected = Column(Boolean, default=False, nullable=False)


class LoanCalculation(Base):
    __tablename__ = "loan_calculations"

    id = Column(String(64), primary_key=True)
    application_id = Column(String(64), ForeignKey("personal_loan_applications.id"), nullable=True, index=True)
    product_id = Column(String(64), nullable=True)
    principal = Column(Float, nullable=False)
    tenure_months = Column(Integer, nullable=False)
    annual_interest_rate = Column(Float, nullable=False)
    processing_fee = Column(Float, nullable=False)
    gst_on_processing_fee = Column(Float, nullable=False)
    total_deductions = Column(Float, nullable=False)
    net_disbursal = Column(Float, nullable=False)
    monthly_emi = Column(Float, nullable=False)
    total_interest = Column(Float, nullable=False)
    total_repayment = Column(Float, nullable=False)
    first_emi_date = Column(String(32), nullable=False)
    breakdown_json = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ApplicationEvent(Base):
    __tablename__ = "application_events"

    id = Column(String(64), primary_key=True)
    application_id = Column(String(64), ForeignKey("personal_loan_applications.id"), nullable=False, index=True)
    event_type = Column(String(64), nullable=False)
    from_state = Column(String(64), nullable=True)
    to_state = Column(String(64), nullable=True)
    metadata_json = Column(JSON, default=dict, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class DisbursementRecord(Base):
    __tablename__ = "disbursement_records"

    id = Column(String(64), primary_key=True)
    application_id = Column(String(64), ForeignKey("personal_loan_applications.id"), nullable=False, unique=True)
    lender_name = Column(String(160), nullable=False)
    gross_amount = Column(Float, nullable=False)
    processing_fee = Column(Float, nullable=False)
    gst_amount = Column(Float, nullable=False)
    net_disbursed_amount = Column(Float, nullable=False)
    bank_account_masked = Column(String(32), nullable=False)
    bank_name = Column(String(120), nullable=False)
    mock_transaction_ref = Column(String(64), nullable=False)
    status = Column(String(48), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class TransactionHistory(Base):
    __tablename__ = "transaction_history"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    related_application_id = Column(String(64), nullable=True)
    title = Column(String(160), nullable=False)
    subtitle = Column(String(240), nullable=False)
    txn_type = Column(String(24), default="credit", nullable=False)
    category = Column(String(32), default="loan", nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(String(48), nullable=False)
    reference_id = Column(String(64), nullable=False)
    bank_name = Column(String(120), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class RecoveryEvent(Base):
    __tablename__ = "recovery_events"

    id = Column(String(64), primary_key=True)
    application_id = Column(String(64), ForeignKey("personal_loan_applications.id"), nullable=False, index=True)
    failed_step = Column(String(64), nullable=False)
    reason = Column(Text, nullable=False)
    resolved = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class ExistingLoan(Base):
    __tablename__ = "existing_loans"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=False, index=True)
    lender_name = Column(String(160), nullable=False)
    loan_type = Column(String(64), nullable=False)
    loan_account_no = Column(String(64), nullable=False)
    original_amount = Column(Float, nullable=False)
    outstanding_principal = Column(Float, nullable=False)
    monthly_emi = Column(Float, nullable=False)
    interest_rate = Column(Float, nullable=False)
    original_tenure_months = Column(Integer, nullable=False)
    remaining_tenure_months = Column(Integer, nullable=False)
    next_emi_date = Column(String(32), nullable=False)
    status = Column(String(32), default="ACTIVE", nullable=False)

    repayments = relationship("ExistingLoanRepayment", back_populates="loan", cascade="all, delete-orphan")


class ExistingLoanRepayment(Base):
    __tablename__ = "existing_loan_repayments"

    id = Column(String(64), primary_key=True)
    loan_id = Column(String(64), ForeignKey("existing_loans.id"), nullable=False, index=True)
    paid_date = Column(String(32), nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(String(32), nullable=False)
    reference_id = Column(String(64), nullable=False)

    loan = relationship("ExistingLoan", back_populates="repayments")
