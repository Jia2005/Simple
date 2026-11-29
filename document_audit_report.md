# FinPath AI — Document Audit Report

**Audit Date:** 2026-11-29  
**Auditor:** Senior AI Engineer (RAG & Financial Systems)  
**Scope:** All documents in `knowledge_base/` (`sources_manifest.json` + extracted PDF contents)

---

## Executive Summary

| Decision | Count | Files |
|---|---:|---|
| **ACTIVE_RAG** | 4 | `paytm_personal_loan_faqs.pdf`, `paytm_lending_privacy_policy_and_tnc_current.pdf`, `hero_fincorp_fair_practice_code.pdf`, `tata_capital_fair_practice_code_2023_12_13.pdf` |
| **REFERENCE_ONLY** | 3 | `rbi_standard_kfs_format_2026_09_29.pdf`, `yes_bank_personal_loan_kfs_jan2026.pdf`, `ruloans_personal_loan_kfs.pdf` |
| **HISTORICAL_ARCHIVE** | 1 | `paytm_credit_info_loan_referral_tnc_2022_07.pdf` |
| **EXCLUDED** | 0 | — (raw uncleaned FAQ scrape was already replaced by RAG-cleaned 145-QA version) |
| **UNAVAILABLE** | 2 | Aditya Birla Finance FPC (`DNS failure`), Paytm Merchant Loan Ranking Logic (`HTTP 403`) |

> **Key Audit Finding (Tata Capital FPC):** Although the source URL/filename includes `13-12-2023-v1`, inspecting the actual extracted PDF reveals **`TCL/Fair Practices Code/ V5/ Board/ 19/01/2026`** (Version 5, Board-approved **19.01.2026**). Tata Capital updated the file in-place on their CDN. Therefore, it is **current** and promoted to **ACTIVE_RAG** (with `document_version: "V5"` and `effective_date: "2026-01-19"`).

---

## Detailed Document Audit

### 1. `paytm_personal_loan_faqs.pdf`
- **Decision:** `ACTIVE_RAG` (`customer_faqs`)
- **Location:** `knowledge_base/raw/faqs/paytm_personal_loan_faqs.pdf`
- **Content:** 14 pages, 36,004 chars, 145 RAG-cleaned personal loan customer FAQs (application, eligibility, KYC/VKYC, Gap Day / Broken Period Interest, eNACH mandate, foreclosure, top-up loans, loan insurance, grievance redressal).
- **Relevance to Paytm Personal Loan Customer:** High (primary customer-facing platform FAQ).
- **Supported Journey Stages:** Stage 1 (Discovery), Stage 2 (Requirements), Stage 3 (Documentation), Stage 4 (KYC), Stage 6 (KFS/APR/Fees), Stage 7 (Confirmation/Cancellation), Stage 8 (Repayment/Foreclosure/Grievance).
- **Authority & Source:** Official Paytm webpage (`paytm.com/offer/personal-loan-faqs`), scraped & RAG-cleaned (`2026-11-29`).
- **Current vs Outdated:** Current (retrieved 2026-11-29).
- **Duplication / Customer PII:** No customer-specific PII. 25 redundant/device-troubleshooting stubs were removed during RAG cleaning.

---

### 2. `paytm_lending_privacy_policy_and_tnc_current.pdf`
- **Decision:** `ACTIVE_RAG` (`platform_knowledge`)
- **Location:** `knowledge_base/raw/platform_policies/paytm_lending_privacy_policy_and_tnc_current.pdf`
- **Content:** 16 pages, 76,674 chars. Current One97 Communications Limited (Paytm) Lending Privacy Policy, Credit Information & Loan Referral Service Terms and Conditions, bureau consent (CIBIL/Experian/CRIF/Equifax), data sharing with lending partners, communication consent, and grievance terms.
- **Relevance:** High — authoritative current platform legal & privacy terms.
- **Supported Journey Stages:** Stage 1 (Discovery — Paytm's role as referral/LSP), Stage 4 (KYC & Data Sharing), Stage 7 (Confirmation & Consent), Stage 8 (Grievance).
- **Authority & Source:** Official Paytm CIF endpoint (`cif.paytm.com/kyc/tnc/get/150002323`), retrieved 2026-11-29.
- **Current vs Outdated:** Current. Supersedes the July 2022 T&C PDF.
- **Duplication / Customer PII:** No customer-specific PII.

---

### 3. `paytm_credit_info_loan_referral_tnc_2022_07.pdf`
- **Decision:** `HISTORICAL_ARCHIVE`
- **Location:** `knowledge_base/historical_archive/paytm_credit_info_loan_referral_tnc_2022_07.pdf`
- **Content:** 22 pages, 64,591 chars. July 2022 (`2022-07-29`) Paytm General Terms & Conditions for Credit Information and Loan Referral Service.
- **Relevance:** Historical reference only.
- **Supported Journey Stages:** Historical comparison of Stages 1, 4, 7.
- **Authority & Source:** Official Paytm CDN (`offercdn.paytm.com/blog/2022/07/...`), created `2022-07-29`.
- **Current vs Outdated:** **Outdated / Superseded** by `paytm_lending_privacy_policy_and_tnc_current.pdf`.
- **Action:** Moved to `historical_archive/` and **excluded from default RAG collections** so old consent/data-retention clauses are never served as current policy.

---

### 4. `hero_fincorp_fair_practice_code.pdf`
- **Decision:** `ACTIVE_RAG` (`lender_policies`)
- **Location:** `knowledge_base/raw/lender_policies/hero_fincorp_fair_practice_code.pdf`
- **Content:** 13 pages, 34,960 chars, 0 empty pages. Hero FinCorp Limited Fair Practices Code (`Version 2.06`, Review Date `22.10.2026`, Board-approved): loan application & processing disclosures, appraisal & KFS/sanction communication, interest/penal charges transparency, recovery & collection conduct, grievance redressal escalation.
- **Relevance:** High for general lender conduct & Hero FinCorp-specific policy questions.
- **Supported Journey Stages:** Stage 3 (Documentation), Stage 5 (Offers transparency), Stage 6 (KFS/Charges), Stage 7 (Sanction), Stage 8 (Recovery & Grievance).
- **Authority & Source:** Official Hero FinCorp S3 CMS (`hfcl-website-cms.s3.ap-south-1.amazonaws.com`).
- **Current vs Outdated:** Current (`Version 2.06`, Review Date `22.10.2026`).
- **Guardrail:** Must never be used to fabricate interest rates, fees, or live eligibility.

---

### 5. `tata_capital_fair_practice_code_2023_12_13.pdf`
- **Decision:** `ACTIVE_RAG` (`lender_policies`) — *verified current via internal PDF text*
- **Location:** `knowledge_base/raw/lender_policies/tata_capital_fair_practice_code_2023_12_13.pdf`
- **Content:** 10 pages, 23,135 chars, 0 empty pages. Tata Capital Limited Fair Practices Code (`TCL/Fair Practices Code/ V5/ Board/ 19/01/2026`), Version 5 approved `19.01.2026`: application disclosures, rate/charge transparency, penal charges, release of securities, recovery conduct, grievance mechanism.
- **Relevance:** High for Tata Capital-specific policy & general NBFC fair practices.
- **Supported Journey Stages:** Stage 3, Stage 5, Stage 6, Stage 7, Stage 8.
- **Authority & Source:** Official Tata Capital DAM (`tatacapital.com`).
- **Current vs Outdated:** Current (`V5`, Board-approved `2026-01-19`, despite the legacy 2023 URL slug).
- **Guardrail:** Must never be attributed to Hero FinCorp or used to invent live rates/offers.

---

### 6. `rbi_standard_kfs_format_2026_09_29.pdf`
- **Decision:** `REFERENCE_ONLY`
- **Location:** `knowledge_base/reference_only/kfs_templates/rbi_standard_kfs_format_2026_09_29.pdf` (also tracked under `rbi_regulations` metadata)
- **Content:** 2 pages, 3,117 chars. RBI Master Direction Annex I — Format of Key Facts Statement (KFS): Part 1 (interest rate, benchmark/spread, fees, APR, contingent charges) and Part 2 (illustrative/qualitative disclosures).
- **Relevance:** Structural/regulatory template for KFS schema & illustrative KFS generation. Not a full RBI lending rulebook.
- **Supported Journey Stages:** Stage 6 (KFS structure reference).
- **Action:** Stored in `reference_only` collection; **not** mixed into default customer RAG answers as a live offer or complete RBI database.

---

### 7. `yes_bank_personal_loan_kfs_jan2026.pdf`
- **Decision:** `REFERENCE_ONLY`
- **Location:** `knowledge_base/reference_only/kfs_templates/yes_bank_personal_loan_kfs_jan2026.pdf`
- **Content:** 6 pages (Page 6 is empty), 9,296 chars. YES Bank Personal Loan KFS template (`Version Jan'26`) with sample/indicative schedule of charges (processing fee up to 2.50%, cancellation Rs. 1000+tax, etc.).
- **Relevance:** Reference KFS layout & extraction test fixture only. YES Bank is not a verified Paytm Personal Loan partner in the FAQ lender list.
- **Action:** Placed in `reference_only/kfs_templates/` and indexed only in the isolated `reference_kfs_templates` collection. Never served as a Paytm partner offer.

---

### 8. `ruloans_personal_loan_kfs.pdf`
- **Decision:** `REFERENCE_ONLY`
- **Location:** `knowledge_base/reference_only/kfs_templates/ruloans_personal_loan_kfs.pdf`
- **Content:** 16 pages, 9,296+ chars. Ruloans third-party DSA Key Fact Sheet template.
- **Relevance:** Third-party KFS parsing/extraction test fixture only. Not an official Paytm or Paytm-partner lender policy.
- **Action:** Placed in `reference_only/kfs_templates/` and isolated in `reference_kfs_templates`. Never used as Paytm lender evidence.

---

### Unavailable Sources (Not Fabricated)
1. **Aditya Birla Finance Fair Practices Code** (`https://abfl.adityabirlacapital.com/Documents/ABFL-FPC-English.pdf`) — `failed_exception` (DNS resolution failed for `abfl.adityabirlacapital.com`).
2. **Paytm Merchant Loan Ranking Logic** (`https://paytm.com/loans-credit-cards/assets/pdf/rbiDld2025Ml.pdf`) — `failed_http_error` (`HTTP 403 Forbidden`).

---

## Coverage Gaps Identified
- **Merchant Loan Ranking Logic** is unavailable (`HTTP 403`), so Stage 5 ("Why am I seeing these lenders?" / ranking order) and merchant-loan-specific questions have **insufficient** evidence in the corpus and must trigger honest abstention.
- **Aditya Birla Finance FPC** is unavailable, so Aditya Birla Finance-specific Fair Practices Code questions must abstain rather than falling back to Hero FinCorp or Tata Capital.
