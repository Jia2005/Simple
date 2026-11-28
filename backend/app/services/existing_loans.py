from typing import Any
from sqlalchemy.orm import Session
from app.models import ExistingLoan, ExistingLoanRepayment
from app.services.loan_calculator import calculate_reducing_balance_emi
from app.services.seed import DEMO_USER_ID


def get_existing_loans(db: Session, user_id: str = DEMO_USER_ID) -> list[dict[str, Any]]:
    loans = db.query(ExistingLoan).filter_by(user_id=user_id).all()
    return [_serialize_loan(loan) for loan in loans]


def get_existing_loan_details(
    db: Session, loan_id: str, user_id: str = DEMO_USER_ID
) -> dict[str, Any] | None:
    loan = db.query(ExistingLoan).filter_by(id=loan_id, user_id=user_id).first()
    if not loan:
        return None
    return _serialize_loan(loan, include_repayments=True)


def calculate_total_existing_emi(db: Session, user_id: str = DEMO_USER_ID) -> dict[str, Any]:
    loans = db.query(ExistingLoan).filter_by(user_id=user_id, status="ACTIVE").all()
    total_emi = sum(l.monthly_emi for l in loans)
    total_outstanding = sum(l.outstanding_principal for l in loans)
    return {
        "active_loan_count": len(loans),
        "total_monthly_emi": round(total_emi, 2),
        "total_outstanding_principal": round(total_outstanding, 2),
    }


def get_repayment_history(
    db: Session, user_id: str = DEMO_USER_ID, loan_id: str | None = None
) -> list[dict[str, Any]]:
    q = db.query(ExistingLoanRepayment).join(ExistingLoan).filter(ExistingLoan.user_id == user_id)
    if loan_id:
        q = q.filter(ExistingLoanRepayment.loan_id == loan_id)
    rows = q.all()
    return [
        {
            "id": r.id,
            "loan_id": r.loan_id,
            "paid_date": r.paid_date,
            "amount": r.amount,
            "status": r.status,
            "reference_id": r.reference_id,
        }
        for r in rows
    ]


def answer_existing_loan_query(
    db: Session,
    query: str,
    language: str = "en",
    user_id: str = DEMO_USER_ID,
) -> tuple[str, list[dict[str, Any]]]:
    loans = get_existing_loans(db, user_id)
    totals = calculate_total_existing_emi(db, user_id)
    if not loans:
        return (
            "You have no active loans recorded in this connected demo profile.",
            [],
        )

    q = query.lower()
    if any(k in q for k in ("next emi", "upcoming", "due", "अगली", "पुढील")):
        soonest = loans[0]
        msg = (
            f"Your next EMI is ₹{int(soonest['monthly_emi']):,} for your {soonest['lender_name']} "
            f"({soonest['loan_type']}) due on {soonest['next_emi_date']}. Across all {totals['active_loan_count']} "
            f"demo loans, your combined monthly EMI is ₹{int(totals['total_monthly_emi']):,}."
        )
        return msg, [
            {
                "id": f"ex-det-{soonest['id']}",
                "type": "existing_loan_details",
                "props": soonest,
            }
        ]

    if any(k in q for k in ("owe", "overall", "total", "outstanding", "कुल", "एकूण", "बाकी")):
        msg = (
            f"Across {totals['active_loan_count']} active demo loans in your profile, you owe a total "
            f"outstanding principal of ₹{int(totals['total_outstanding_principal']):,}, with a combined monthly EMI "
            f"of ₹{int(totals['total_monthly_emi']):,}."
        )
        return msg, [
            {
                "id": "ex-summary-001",
                "type": "existing_loans_summary",
                "props": {"loans": loans, "totals": totals},
            }
        ]

    if any(k in q for k in ("finish first", "close first", "shortest", "पहले", "आधी")):
        shortest = min(loans, key=lambda l: l["remaining_tenure_months"])
        msg = (
            f"Your {shortest['lender_name']} {shortest['loan_type']} ({shortest['loan_account_no']}) will finish first — "
            f"it has {shortest['remaining_tenure_months']} EMIs remaining (₹{int(shortest['outstanding_principal']):,} outstanding)."
        )
        return msg, [
            {
                "id": f"ex-det-{shortest['id']}",
                "type": "existing_loan_details",
                "props": shortest,
            }
        ]

    if any(k in q for k in ("repay extra", "prepay", "extra", "अतिरिक्त", "जास्त")):
        target = loans[0]
        reduced_p = max(10000.0, target["outstanding_principal"] - 25000.0)
        new_emi = calculate_reducing_balance_emi(
            reduced_p, target["interest_rate"], target["remaining_tenure_months"]
        )
        msg = (
            f"If you make a ₹25,000 extra prepayment on your {target['lender_name']} loan (demo estimate), "
            f"your outstanding principal drops from ₹{int(target['outstanding_principal']):,} to ₹{int(reduced_p):,}, "
            f"reducing your EMI to ~₹{int(new_emi):,}/mo (or shortening your remaining tenure, subject to lender prepayment terms)."
        )
        return msg, [
            {
                "id": f"ex-det-{target['id']}",
                "type": "existing_loan_details",
                "props": target,
            }
        ]

    if any(k in q for k in ("repayment", "previous", "history", "पिछले", "मागील")):
        repayments = get_repayment_history(db, user_id)
        msg = (
            f"Here are your {len(repayments)} recent recorded repayments across your connected demo loans."
        )
        return msg, [
            {
                "id": "ex-summary-rep",
                "type": "existing_loans_summary",
                "props": {"loans": loans, "totals": totals, "highlight_repayments": True},
            }
        ]

    msg = (
        f"You have {totals['active_loan_count']} active loans in your connected demo profile, with a total "
        f"outstanding principal of ₹{int(totals['total_outstanding_principal']):,} and combined monthly EMI of "
        f"₹{int(totals['total_monthly_emi']):,}."
    )
    return msg, [
        {
            "id": "ex-summary-001",
            "type": "existing_loans_summary",
            "props": {"loans": loans, "totals": totals},
        }
    ]


def _serialize_loan(loan: ExistingLoan, include_repayments: bool = True) -> dict[str, Any]:
    data = {
        "id": loan.id,
        "lender_name": loan.lender_name,
        "loan_type": loan.loan_type,
        "loan_account_no": loan.loan_account_no,
        "original_amount": loan.original_amount,
        "outstanding_principal": loan.outstanding_principal,
        "monthly_emi": loan.monthly_emi,
        "interest_rate": loan.interest_rate,
        "original_tenure_months": loan.original_tenure_months,
        "remaining_tenure_months": loan.remaining_tenure_months,
        "next_emi_date": loan.next_emi_date,
        "status": loan.status,
    }
    if include_repayments:
        data["repayments"] = [
            {
                "id": r.id,
                "paid_date": r.paid_date,
                "amount": r.amount,
                "status": r.status,
                "reference_id": r.reference_id,
            }
            for r in loan.repayments
        ]
    return data
