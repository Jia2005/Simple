from dataclasses import dataclass, asdict
from datetime import date, timedelta
from typing import Any
from sqlalchemy.orm import Session
from app.models import LoanProduct


@dataclass(frozen=True)
class LoanCalculationResult:
    product_id: str
    lender_name: str
    principal: float
    tenure_months: int
    annual_interest_rate: float
    monthly_interest_rate_pct: float
    methodology: str
    processing_fee_pct: float
    processing_fee: float
    gst_pct: float
    gst_on_processing_fee: float
    total_deductions: float
    net_disbursal: float
    monthly_emi: float
    total_interest: float
    additional_charges: float
    broken_period_interest: float
    total_repayment: float
    first_emi_date: str
    assumptions: dict[str, Any]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def compute_first_emi_date(reference_date: date | None = None, due_day: int = 5) -> str:
    today = reference_date or date.today()
    # If today is on or before the 15th, first EMI is 5th of next month; otherwise 5th of month+2
    months_ahead = 1 if today.day <= 15 else 2
    year = today.year + (today.month - 1 + months_ahead) // 12
    month = (today.month - 1 + months_ahead) % 12 + 1
    first_date = date(year, month, due_day)
    return first_date.strftime("%d %b %Y")


def calculate_reducing_balance_emi(principal: float, annual_rate_pct: float, tenure_months: int) -> float:
    if principal <= 0:
        raise ValueError("Principal must be positive.")
    if tenure_months <= 0:
        raise ValueError("Tenure must be positive.")
    if annual_rate_pct < 0:
        raise ValueError("Interest rate cannot be negative.")

    monthly_rate = (annual_rate_pct / 12.0) / 100.0
    if monthly_rate == 0:
        return round(principal / tenure_months, 2)

    factor = (1.0 + monthly_rate) ** tenure_months
    emi = (principal * monthly_rate * factor) / (factor - 1.0)
    return round(emi, 2)


def calculate_loan_breakdown(
    principal: float,
    tenure_months: int,
    annual_interest_rate: float,
    processing_fee_pct: float,
    gst_pct: float = 18.0,
    additional_charges: float = 0.0,
    broken_period_interest_enabled: bool = False,
    product_id: str = "pl-abfl",
    lender_name: str = "Aditya Birla Capital",
    methodology: str = "REDUCING_BALANCE",
    reference_date: date | None = None,
) -> LoanCalculationResult:
    if methodology != "REDUCING_BALANCE":
        raise ValueError(f"Unsupported methodology: {methodology}")

    monthly_emi = calculate_reducing_balance_emi(principal, annual_interest_rate, tenure_months)
    processing_fee = round(principal * (processing_fee_pct / 100.0), 2)
    gst_on_processing_fee = round(processing_fee * (gst_pct / 100.0), 2)
    total_deductions = round(processing_fee + gst_on_processing_fee, 2)
    net_disbursal = round(principal - total_deductions, 2)
    if net_disbursal <= 0:
        raise ValueError("Net disbursal must be positive after deductions.")

    broken_period_interest = 0.0
    if broken_period_interest_enabled:
        today = reference_date or date.today()
        daily_rate = (annual_interest_rate / 365.0) / 100.0
        extra_days = max(0, (30 - today.day))
        broken_period_interest = round(principal * daily_rate * min(extra_days, 15), 2)

    scheduled_total = round(monthly_emi * tenure_months, 2)
    total_interest = round(max(0.0, scheduled_total - principal), 2)
    total_repayment = round(scheduled_total + additional_charges + broken_period_interest, 2)
    first_emi_date = compute_first_emi_date(reference_date)

    return LoanCalculationResult(
        product_id=product_id,
        lender_name=lender_name,
        principal=round(principal, 2),
        tenure_months=tenure_months,
        annual_interest_rate=round(annual_interest_rate, 2),
        monthly_interest_rate_pct=round(annual_interest_rate / 12.0, 4),
        methodology=methodology,
        processing_fee_pct=round(processing_fee_pct, 2),
        processing_fee=processing_fee,
        gst_pct=round(gst_pct, 2),
        gst_on_processing_fee=gst_on_processing_fee,
        total_deductions=total_deductions,
        net_disbursal=net_disbursal,
        monthly_emi=monthly_emi,
        total_interest=total_interest,
        additional_charges=round(additional_charges, 2),
        broken_period_interest=broken_period_interest,
        total_repayment=total_repayment,
        first_emi_date=first_emi_date,
        assumptions={
            "interest_type": "Reducing Balance",
            "emi_formula": "P * r * (1+r)^n / ((1+r)^n - 1)",
            "gst_rate_pct": gst_pct,
            "deductions_upfront": True,
            "currency": "INR",
            "demo_only": True,
        },
    )


def validate_and_calculate_for_product(
    db: Session,
    principal: float,
    tenure_months: int,
    product_id: str | None = None,
) -> LoanCalculationResult:
    product = None
    if product_id:
        product = db.get(LoanProduct, product_id)
    if not product:
        product = db.query(LoanProduct).order_by(LoanProduct.annual_interest_rate.asc()).first()
    if not product:
        return calculate_loan_breakdown(
            principal=principal,
            tenure_months=tenure_months,
            annual_interest_rate=11.49,
            processing_fee_pct=2.0,
        )

    if principal < product.min_amount or principal > product.max_amount:
        raise ValueError(
            f"{product.lender_name} supports loan amounts between ₹{int(product.min_amount):,} and ₹{int(product.max_amount):,}."
        )
    allowed_tenures = list(product.allowed_tenures_json or [6, 12, 18, 24, 36])
    if tenure_months not in allowed_tenures:
        raise ValueError(
            f"{product.lender_name} supports tenures {allowed_tenures} months."
        )

    return calculate_loan_breakdown(
        principal=principal,
        tenure_months=tenure_months,
        annual_interest_rate=product.annual_interest_rate,
        processing_fee_pct=product.processing_fee_pct,
        gst_pct=product.gst_pct,
        additional_charges=product.additional_charges,
        broken_period_interest_enabled=product.broken_period_interest_enabled,
        product_id=product.id,
        lender_name=product.lender_name,
        methodology=product.interest_methodology,
    )


def calculate_offers_comparison(
    db: Session,
    principal: float,
    tenure_months: int,
) -> list[dict[str, Any]]:
    products = db.query(LoanProduct).order_by(LoanProduct.annual_interest_rate.asc()).all()
    offers: list[dict[str, Any]] = []
    for p in products:
        allowed_tenures = list(p.allowed_tenures_json or [6, 12, 18, 24, 36])
        if principal < p.min_amount or principal > p.max_amount or tenure_months not in allowed_tenures:
            continue
        calc = calculate_loan_breakdown(
            principal=principal,
            tenure_months=tenure_months,
            annual_interest_rate=p.annual_interest_rate,
            processing_fee_pct=p.processing_fee_pct,
            gst_pct=p.gst_pct,
            additional_charges=p.additional_charges,
            broken_period_interest_enabled=p.broken_period_interest_enabled,
            product_id=p.id,
            lender_name=p.lender_name,
            methodology=p.interest_methodology,
        )
        offers.append({
            "product_id": p.id,
            "lender_name": p.lender_name,
            "tag": p.tag,
            "disbursal_eta": p.disbursal_eta,
            "annual_interest_rate": calc.annual_interest_rate,
            "processing_fee_pct": calc.processing_fee_pct,
            "processing_fee": calc.processing_fee,
            "gst_on_processing_fee": calc.gst_on_processing_fee,
            "net_disbursal": calc.net_disbursal,
            "monthly_emi": calc.monthly_emi,
            "total_interest": calc.total_interest,
            "total_repayment": calc.total_repayment,
            "first_emi_date": calc.first_emi_date,
        })
    return offers
