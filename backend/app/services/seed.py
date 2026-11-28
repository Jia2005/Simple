from sqlalchemy.orm import Session
from app.models import (
    ExistingLoan,
    ExistingLoanRepayment,
    LinkedBankAccount,
    LoanProduct,
    User,
    UserPreference,
    UserProfile,
)

DEMO_USER_ID = "user-demo-001"


def seed_demo_data(db: Session) -> None:
    user = db.get(User, DEMO_USER_ID)
    if not user:
        user = User(
            id=DEMO_USER_ID,
            full_name="Srushti Kadam",
            phone="+91 98204 56129",
            email="srushti.kadam@paytm.demo",
            paytm_handle="srushtikadam@paytm",
        )
        db.add(user)
        db.flush()

    if not db.query(UserProfile).filter_by(user_id=DEMO_USER_ID).first():
        db.add(
            UserProfile(
                id="prof-demo-001",
                user_id=DEMO_USER_ID,
                residential_address="402 Sea Breeze, Bandra West, Mumbai",
                city="Mumbai",
                pin_code="400050",
                employment_type="SALARIED",
                employer_or_business="Acme FinTech Pvt Ltd",
                annual_income=900000.0,
                kyc_verified=True,
            )
        )

    if not db.query(UserPreference).filter_by(user_id=DEMO_USER_ID).first():
        db.add(
            UserPreference(
                id="pref-demo-001",
                user_id=DEMO_USER_ID,
                preferred_language="en",
                voice_enabled=True,
            )
        )

    if db.query(LinkedBankAccount).filter_by(user_id=DEMO_USER_ID).count() == 0:
        db.add_all(
            [
                LinkedBankAccount(
                    id="bank-hdfc",
                    user_id=DEMO_USER_ID,
                    bank_name="HDFC Bank",
                    account_type="Savings Account",
                    masked_number="•••• 4821",
                    ifsc="HDFC0000240",
                    account_holder="Srushti Kadam",
                    balance=84650.75,
                    is_primary=True,
                    eligible_for_disbursement=True,
                ),
                LinkedBankAccount(
                    id="bank-icici",
                    user_id=DEMO_USER_ID,
                    bank_name="ICICI Bank",
                    account_type="Savings Account",
                    masked_number="•••• 9104",
                    ifsc="ICIC0000018",
                    account_holder="Srushti Kadam",
                    balance=31240.0,
                    is_primary=False,
                    eligible_for_disbursement=True,
                ),
                LinkedBankAccount(
                    id="bank-sbi",
                    user_id=DEMO_USER_ID,
                    bank_name="State Bank of India",
                    account_type="Salary Account",
                    masked_number="•••• 3376",
                    ifsc="SBIN0001428",
                    account_holder="Srushti Kadam",
                    balance=19480.5,
                    is_primary=False,
                    eligible_for_disbursement=True,
                ),
            ]
        )

    if db.query(LoanProduct).count() == 0:
        db.add_all(
            [
                LoanProduct(
                    id="pl-abfl",
                    lender_name="Aditya Birla Capital",
                    tag="Lowest Rate",
                    min_amount=25000.0,
                    max_amount=1000000.0,
                    allowed_tenures_json=[6, 12, 18, 24, 36],
                    annual_interest_rate=11.49,
                    interest_methodology="REDUCING_BALANCE",
                    processing_fee_pct=2.0,
                    gst_pct=18.0,
                    additional_charges=0.0,
                    broken_period_interest_enabled=False,
                    disbursal_eta="Estimated 2–4 hrs (Demo)",
                ),
                LoanProduct(
                    id="pl-hero",
                    lender_name="Hero FinCorp",
                    tag="Fastest Digital KYC",
                    min_amount=25000.0,
                    max_amount=750000.0,
                    allowed_tenures_json=[6, 12, 18, 24, 36],
                    annual_interest_rate=12.25,
                    interest_methodology="REDUCING_BALANCE",
                    processing_fee_pct=1.75,
                    gst_pct=18.0,
                    additional_charges=0.0,
                    broken_period_interest_enabled=False,
                    disbursal_eta="Estimated 1–2 hrs (Demo)",
                ),
                LoanProduct(
                    id="pl-clix",
                    lender_name="Clix Capital",
                    tag="Zero Pre-closure Fee",
                    min_amount=25000.0,
                    max_amount=600000.0,
                    allowed_tenures_json=[6, 12, 18, 24, 36],
                    annual_interest_rate=12.95,
                    interest_methodology="REDUCING_BALANCE",
                    processing_fee_pct=1.5,
                    gst_pct=18.0,
                    additional_charges=0.0,
                    broken_period_interest_enabled=False,
                    disbursal_eta="Estimated 4–6 hrs (Demo)",
                ),
                LoanProduct(
                    id="pl-cs",
                    lender_name="Credit Saison India",
                    tag="Flexible Tenure",
                    min_amount=25000.0,
                    max_amount=800000.0,
                    allowed_tenures_json=[6, 12, 18, 24, 36],
                    annual_interest_rate=13.40,
                    interest_methodology="REDUCING_BALANCE",
                    processing_fee_pct=1.5,
                    gst_pct=18.0,
                    additional_charges=0.0,
                    broken_period_interest_enabled=False,
                    disbursal_eta="Estimated Same Day (Demo)",
                ),
            ]
        )

    if db.query(ExistingLoan).filter_by(user_id=DEMO_USER_ID).count() == 0:
        loan1 = ExistingLoan(
            id="loan-act-1",
            user_id=DEMO_USER_ID,
            lender_name="Aditya Birla Capital",
            loan_type="Personal Loan",
            loan_account_no="PTM-PL-884210",
            original_amount=200000.0,
            outstanding_principal=142500.0,
            monthly_emi=9415.0,
            interest_rate=11.49,
            original_tenure_months=24,
            remaining_tenure_months=16,
            next_emi_date="05 Dec 2026",
            status="ACTIVE",
        )
        loan2 = ExistingLoan(
            id="loan-act-2",
            user_id=DEMO_USER_ID,
            lender_name="Hero FinCorp",
            loan_type="Consumer Durable Loan",
            loan_account_no="PTM-CD-719044",
            original_amount=100000.0,
            outstanding_principal=36400.0,
            monthly_emi=4820.0,
            interest_rate=12.25,
            original_tenure_months=24,
            remaining_tenure_months=8,
            next_emi_date="10 Dec 2026",
            status="ACTIVE",
        )
        db.add_all([loan1, loan2])
        db.flush()
        db.add_all(
            [
                ExistingLoanRepayment(
                    id="rep-1",
                    loan_id="loan-act-1",
                    paid_date="05 Nov 2026",
                    amount=9415.0,
                    status="Paid",
                    reference_id="PTM-REP-991201",
                ),
                ExistingLoanRepayment(
                    id="rep-2",
                    loan_id="loan-act-1",
                    paid_date="05 Oct 2026",
                    amount=9415.0,
                    status="Paid",
                    reference_id="PTM-REP-981140",
                ),
                ExistingLoanRepayment(
                    id="rep-3",
                    loan_id="loan-act-1",
                    paid_date="05 Sep 2026",
                    amount=9415.0,
                    status="Paid",
                    reference_id="PTM-REP-970312",
                ),
                ExistingLoanRepayment(
                    id="rep-4",
                    loan_id="loan-act-2",
                    paid_date="10 Nov 2026",
                    amount=4820.0,
                    status="Paid",
                    reference_id="PTM-REP-992804",
                ),
                ExistingLoanRepayment(
                    id="rep-5",
                    loan_id="loan-act-2",
                    paid_date="10 Oct 2026",
                    amount=4820.0,
                    status="Paid",
                    reference_id="PTM-REP-982651",
                ),
            ]
        )

    db.commit()
