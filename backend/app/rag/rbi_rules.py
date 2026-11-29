from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any


@dataclass(frozen=True)
class RegulatoryRule:
    rule_id: str
    topic: str
    source_document: str
    document_id: str
    paragraph_number: str
    applicable_regulated_entity: str
    loan_type: str
    borrower_category: str
    loan_purpose: str
    interest_rate_type: str
    sanction_or_renewal_condition: str
    effective_date: str
    regulatory_condition: str
    exceptions: str
    source_page: int


RBI_REGULATORY_RULES: list[RegulatoryRule] = [
    RegulatoryRule(
        rule_id="RBI_KFS_001",
        topic="kfs_disclosure",
        source_document="rbi_kfs_circular_2024_04_15.pdf",
        document_id="doc_rbi_kfs_circular_2024",
        paragraph_number="Para 4 & Annex A",
        applicable_regulated_entity="Commercial Banks, NBFCs, Co-operative Banks, All India Financial Institutions",
        loan_type="All retail and MSME term loans",
        borrower_category="Individual & MSME borrowers",
        loan_purpose="Personal & Business",
        interest_rate_type="Fixed / Floating / Hybrid",
        sanction_or_renewal_condition="New retail and MSME term loans sanctioned on or after October 1, 2024",
        effective_date="2024-10-01",
        regulatory_condition=(
            "REs must provide a standardized Key Facts Statement (KFS) in simple language, including "
            "all-in-cost APR, amortisation schedule, upfront fees, third-party charges, and contingent "
            "charges, and obtain borrower acknowledgement before loan execution."
        ),
        exceptions="Credit card receivables are excluded from this circular.",
        source_page=1,
    ),
    RegulatoryRule(
        rule_id="RBI_KFS_002",
        topic="kfs_validity_vs_cooling_off",
        source_document="rbi_kfs_circular_2024_04_15.pdf",
        document_id="doc_rbi_kfs_circular_2024",
        paragraph_number="Para 5",
        applicable_regulated_entity="All Regulated Entities",
        loan_type="Retail and MSME term loans",
        borrower_category="All eligible borrowers",
        loan_purpose="Personal & Business",
        interest_rate_type="All",
        sanction_or_renewal_condition="During KFS offer validity window prior to loan execution",
        effective_date="2024-10-01",
        regulatory_condition=(
            "KFS must have a validity period (minimum 3 working days for loans >= 7 days; 1 working day "
            "for loans < 7 days) during which the borrower can review and agree to terms. This is distinct "
            "from the post-disbursal digital lending cooling-off period."
        ),
        exceptions="Not to be confused with the post-disbursement digital lending cooling-off exit period.",
        source_page=1,
    ),
    RegulatoryRule(
        rule_id="RBI_DL_001",
        topic="digital_lending_cooling_off",
        source_document="rbi_digital_lending_directions_2025.pdf",
        document_id="doc_rbi_digital_lending_2025",
        paragraph_number="Digital Lending Directions — Cooling-Off Period",
        applicable_regulated_entity="Commercial Banks, NBFCs (including HFCs), Co-operative Banks",
        loan_type="Digital loans",
        borrower_category="Individual & Business digital borrowers",
        loan_purpose="Personal & Business",
        interest_rate_type="All",
        sanction_or_renewal_condition="Post-disbursal exit window",
        effective_date="2025-05-08",
        regulatory_condition=(
            "Borrowers must be given an explicit cooling-off / look-up period determined by the RE's Board "
            "and not shorter than 1 day, during which they can exit the digital loan by paying principal "
            "and proportionate APR without any penalty. Any permitted one-time processing fee retained "
            "must be disclosed upfront in the KFS."
        ),
        exceptions="Proportionate APR and upfront-disclosed one-time processing fee may still apply.",
        source_page=4,
    ),
    RegulatoryRule(
        rule_id="RBI_DL_002",
        topic="digital_lending_lsp_unbiased_display",
        source_document="rbi_digital_lending_directions_2025.pdf",
        document_id="doc_rbi_digital_lending_2025",
        paragraph_number="Digital Lending Directions — Multiple Lender Aggregation & Disbursal",
        applicable_regulated_entity="Regulated Entities & Lending Service Providers (LSPs) / DLAs",
        loan_type="Digital loans via multi-lender platforms",
        borrower_category="All digital borrowers",
        loan_purpose="Personal & Business",
        interest_rate_type="All",
        sanction_or_renewal_condition="Digital loan origination & offer display",
        effective_date="2025-05-08",
        regulatory_condition=(
            "LSPs/DLAs displaying offers from multiple lenders must present matches transparently and "
            "unbiasedly with KFS links. Loan disbursals and repayments must flow directly between the "
            "borrower's bank account and the RE without pass-through/pool accounts of LSPs."
        ),
        exceptions="Statutory/specific permitted co-lending or escrow exceptions under RBI guidelines.",
        source_page=3,
    ),
    RegulatoryRule(
        rule_id="RBI_PENAL_001",
        topic="penal_charges",
        source_document="rbi_nbfc_responsible_business_conduct_2025.pdf",
        document_id="doc_rbi_nbfc_rbc_2025",
        paragraph_number="Penal Charges in Loan Accounts",
        applicable_regulated_entity="NBFCs (including HFCs) and Commercial Banks",
        loan_type="All loans",
        borrower_category="All borrowers",
        loan_purpose="Personal & Business",
        interest_rate_type="All",
        sanction_or_renewal_condition="Loans sanctioned or renewed on or after April 1, 2024",
        effective_date="2026-07-01",
        regulatory_condition=(
            "Penalty for non-compliance with material loan terms must be levied as 'penal charges' "
            "and NOT as 'penal interest' added to the rate of interest. There shall be no capitalisation "
            "of penal charges (no further interest computed on such charges). Penal charges must be "
            "reasonable, proportionate to the default/non-compliance, and computed only on the amount in default."
        ),
        exceptions="Normal interest continues to accrue on unpaid principal per contract.",
        source_page=6,
    ),
    RegulatoryRule(
        rule_id="RBI_PREPAY_001",
        topic="prepayment_charges",
        source_document="rbi_prepayment_charges_directions_2025.pdf",
        document_id="doc_rbi_prepayment_2025",
        paragraph_number="Pre-payment Charges on Loans Directions, 2025",
        applicable_regulated_entity="Commercial Banks (excl. SFB/RRB/LAB), Tier-4 UCBs, NBFC-UL, AIFI",
        loan_type="Floating-rate & Fixed-rate term loans",
        borrower_category="Individuals (non-business) and MSE borrowers",
        loan_purpose="Non-business (individual) vs Business (MSE)",
        interest_rate_type="Floating vs Fixed",
        sanction_or_renewal_condition="Loans sanctioned or renewed on or after January 1, 2026",
        effective_date="2026-01-01",
        regulatory_condition=(
            "No pre-payment charges are permitted on floating-rate loans granted to individuals for "
            "non-business purposes (irrespective of source of funds), and for MSE business loans up to "
            "prescribed thresholds by covered REs. For fixed-rate loans (or non-covered categories), "
            "pre-payment/foreclosure charges are governed by the RE's board-approved policy and must "
            "be clearly disclosed in the KFS."
        ),
        exceptions=(
            "Fixed-rate loans and loans outside the covered borrower/RE/purpose criteria may carry "
            "board-approved prepayment charges if disclosed upfront in the KFS."
        ),
        source_page=1,
    ),
]


def evaluate_prepayment_rule_applicability(
    regulated_entity_category: str,
    interest_rate_type: str,
    loan_purpose: str,
    borrower_category: str,
    sanction_date: str,
    foreclosure_charge_pct: float,
) -> dict[str, Any]:
    """Evaluate prepayment/foreclosure charge applicability against RBI rules."""
    rate_low = interest_rate_type.lower()
    purpose_low = loan_purpose.lower()
    borrower_low = borrower_category.lower()
    re_low = regulated_entity_category.lower()

    is_floating = "floating" in rate_low
    is_individual_personal = "individual" in borrower_low and "business" not in purpose_low
    is_mse_business = "mse" in borrower_low and "business" in purpose_low
    is_post_2026 = sanction_date >= "2026-01-01"
    is_covered_re = any(k in re_low for k in ("nbfc-ul", "commercial bank", "aifi", "tier-4"))

    conditions = [
        f"Regulated Entity: {regulated_entity_category}",
        f"Interest Rate Type: {interest_rate_type}",
        f"Loan Purpose: {loan_purpose}",
        f"Borrower Category: {borrower_category}",
        f"Sanction Date: {sanction_date}",
        f"Disclosed Foreclosure Charge: {foreclosure_charge_pct}%",
    ]

    if foreclosure_charge_pct > 0 and is_floating and is_individual_personal:
        return {
            "status": "potential_mismatch",
            "severity": "potential_regulatory_mismatch",
            "rule": asdict(RBI_REGULATORY_RULES[-1]),
            "conditions": conditions,
            "summary": (
                "Potential regulatory mismatch: A prepayment/foreclosure charge is disclosed on a "
                "floating-rate loan to an individual for non-business purposes."
            ),
        }

    if foreclosure_charge_pct > 0 and is_floating and is_mse_business and is_post_2026 and is_covered_re:
        return {
            "status": "potential_mismatch",
            "severity": "potential_regulatory_mismatch",
            "rule": asdict(RBI_REGULATORY_RULES[-1]),
            "conditions": conditions,
            "summary": (
                "Potential regulatory mismatch: A prepayment charge is disclosed on a floating-rate "
                "MSE business loan sanctioned on/after 2026-01-01 by a covered RE."
            ),
        }

    if foreclosure_charge_pct > 0:
        return {
            "status": "review_required",
            "severity": "warning",
            "rule": asdict(RBI_REGULATORY_RULES[-1]),
            "conditions": conditions,
            "summary": (
                f"A {foreclosure_charge_pct}% foreclosure charge is disclosed. Because this is a "
                f"{interest_rate_type} loan for {loan_purpose}, it is not automatically prohibited under "
                f"the floating-rate individual exemption, but the borrower should verify whether the "
                f"charge aligns with the lender's board-approved policy and KFS disclosure."
            ),
        }

    return {
        "status": "compliant_disclosed",
        "severity": "information",
        "rule": asdict(RBI_REGULATORY_RULES[-1]),
        "conditions": conditions,
        "summary": "Zero prepayment/foreclosure charge is disclosed.",
    }
