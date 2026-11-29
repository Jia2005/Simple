from __future__ import annotations

import html
import json
from pathlib import Path
from typing import Any

import pymupdf
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.rag.chunker import count_tokens
from app.rag.config import (
    CUSTOMER_OFFER_COLLECTION,
    DEMO_DATA_DIR,
    DEMO_KFS_DIR,
    REPO_ROOT,
)
from app.rag.synthetic_offers import (
    GST_RATE,
    SIMULATED_KFS_LABEL,
    calculate_apr_pct,
    calculate_monthly_emi,
    generate_amortisation_schedule,
)

try:
    pdfmetrics.registerFont(TTFont("ArialUni", r"C:\Windows\Fonts\arial.ttf"))
    pdfmetrics.registerFont(TTFont("ArialUni-Bold", r"C:\Windows\Fonts\arialbd.ttf"))
    FONT_REG, FONT_BOLD = "ArialUni", "ArialUni-Bold"
except Exception:
    FONT_REG, FONT_BOLD = "Helvetica", "Helvetica-Bold"


def _build_offer_records() -> list[dict[str, Any]]:
    """Dynamically load offer configs from demo_data/offer_configs.json and compute all financials."""
    cfg_path = DEMO_DATA_DIR / "offer_configs.json"
    configs = json.loads(cfg_path.read_text(encoding="utf-8")).get("offers", [])

    offers = []
    for cfg in configs:
        p = float(cfg["sanctioned_amount"])
        r = float(cfg["interest_rate"])
        t = int(cfg["tenure_months"])
        emi = calculate_monthly_emi(p, r, t)
        total_repayment = round(emi * t, 2)
        total_interest = round(total_repayment - p, 2)
        proc_fee = round(p * (float(cfg["processing_fee_pct"]) / 100.0), 2)
        ins_chg = float(cfg.get("insurance_charges", 0.0))
        val_fee = float(cfg.get("valuation_fees", 0.0))
        other_chg = float(cfg.get("other_upfront_charges", 0.0))
        tax = round((proc_fee + ins_chg + val_fee + other_chg) * GST_RATE, 2)
        upfront_total = round(proc_fee + ins_chg + val_fee + other_chg + tax, 2)
        net_disb = round(p - upfront_total, 2)
        apr = calculate_apr_pct(net_disb, emi, t)
        schedule = generate_amortisation_schedule(p, r, t, emi)

        pdf_fname = cfg.get("pdf_filename") or f"{cfg['offer_id']}_kfs.pdf"
        offers.append(
            {
                **cfg,
                "insurance_charges": ins_chg,
                "valuation_fees": val_fee,
                "other_upfront_charges": other_chg,
                "processing_fee": proc_fee,
                "applicable_tax": tax,
                "total_upfront_deductions": upfront_total,
                "net_disbursement": net_disb,
                "EMI": emi,
                "APR": apr,
                "total_interest": total_interest,
                "total_repayment": total_repayment,
                "amortisation_schedule": schedule,
                "pdf_filename": pdf_fname,
                "pdf_path": f"demo_kfs/{pdf_fname}",
                "disclaimer": SIMULATED_KFS_LABEL,
                "is_synthetic": True,
            }
        )
    return offers


def _render_kfs_pdf(offer: dict[str, Any], out_path: Path) -> None:
    """Render an RBI Annex I-aligned KFS PDF dynamically from offer JSON."""
    out_path.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(out_path),
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
        title=f"{offer['lender_name']} Key Facts Statement (Simulated)",
        author="FinPath Synthetic Demo Generator",
    )
    styles = getSampleStyleSheet()
    banner_style = ParagraphStyle("Banner", parent=styles["Normal"], fontName=FONT_BOLD, fontSize=9.5, leading=12, textColor=colors.HexColor("#B91C1C"), spaceAfter=4)
    title_style = ParagraphStyle("Title", parent=styles["Heading1"], fontName=FONT_BOLD, fontSize=14, leading=18, textColor=colors.HexColor("#002970"), spaceAfter=3)
    sec_style = ParagraphStyle("Sec", parent=styles["Heading2"], fontName=FONT_BOLD, fontSize=10.5, leading=13.5, textColor=colors.HexColor("#0F172A"), spaceBefore=8, spaceAfter=4, keepWithNext=True)
    body_style = ParagraphStyle("Body", parent=styles["Normal"], fontName=FONT_REG, fontSize=8.5, leading=12, textColor=colors.HexColor("#1E293B"), spaceAfter=3)
    cell_style = ParagraphStyle("Cell", parent=styles["Normal"], fontName=FONT_REG, fontSize=8, leading=10.5, textColor=colors.HexColor("#0F172A"))
    cell_bold = ParagraphStyle("CellB", parent=cell_style, fontName=FONT_BOLD)

    def P(txt: str, bold: bool = False) -> Paragraph:
        return Paragraph(html.escape(str(txt)), cell_bold if bold else cell_style)

    avail_w = A4[0] - 30 * mm
    story = [
        Paragraph(SIMULATED_KFS_LABEL, banner_style),
        Paragraph(f"Annex I — Key Facts Statement (KFS): {html.escape(offer['lender_name'])}", title_style),
        Paragraph(
            f"Offer ID: {offer['offer_id']} | Document ID: {offer['document_id']} | "
            f"Session: {offer['customer_session_id']} | Sanction Date: {offer['sanction_date']}",
            body_style,
        ),
        HRFlowable(width="100%", thickness=1, color=colors.HexColor("#CBD5E1"), spaceAfter=6),
    ]

    # Part 1: Interest rate and fees / charges (RBI Annex I rows 1-10)
    story.append(Paragraph("Part 1 (Interest rate and fees / charges)", sec_style))
    p1_rows = [
        [P("#", True), P("Parameter", True), P("Details (Simulated Offer)", True)],
        [P("1"), P("Loan proposal / Account No. & Type of Loan"), P(f"SYNTH-{offer['offer_id'].upper()} | {offer['product_type']} ({offer['loan_purpose']})")],
        [P("2"), P("Sanctioned Loan amount (in Rupees)"), P(f"Rs. {offer['sanctioned_amount']:,.2f}")],
        [P("3"), P("Disbursal schedule"), P("100% upfront (simulated); Net disbursement after upfront deductions: Rs. {:,.2f}".format(offer["net_disbursement"]))],
        [P("4"), P("Loan term (months)"), P(f"{offer['tenure_months']} months")],
        [P("5"), P("Instalment details (Type, No. of EPIs, EPI, Commencement)"), P(f"Monthly | {offer['tenure_months']} EPIs | Rs. {offer['EMI']:,.2f}/month | Commences next EMI due date post-sanction")],
        [P("6"), P("Interest rate (%) and type"), P(f"{offer['interest_rate']}% p.a. ({offer['interest_rate_type']})")],
    ]

    if "floating" in offer["interest_rate_type"].lower():
        emi_plus25 = calculate_monthly_emi(offer["sanctioned_amount"], offer["interest_rate"] + 0.25, offer["tenure_months"])
        p1_rows.append([
            P("7"),
            P("Additional Info (Floating Rate: Benchmark, Spread, Reset, 25 bps impact)"),
            P(
                f"Benchmark: {offer.get('reference_benchmark', 'Repo-linked (Simulated)')} "
                f"({offer.get('benchmark_rate_pct', 6.5)}%) + Spread {offer.get('spread_pct', offer['interest_rate'] - 6.5)}% = {offer['interest_rate']}% | "
                f"Reset: {offer.get('reset_periodicity_months', 3)} months | "
                f"+25 bps impact: EMI changes from Rs. {offer['EMI']:,.2f} to Rs. {emi_plus25:,.2f}"
            ),
        ])
    else:
        p1_rows.append([P("7"), P("Additional Info in case of Floating rate"), P("Not applicable (Fixed interest rate)")])

    p1_rows.extend([
        [P("8(i)"), P("Processing fees (Payable to NBFC)"), P(f"One-time | {offer['processing_fee_pct']}% = Rs. {offer['processing_fee']:,.2f} (+18% GST: Rs. {offer['applicable_tax']:,.2f})")],
        [P("8(ii)"), P("Insurance charges"), P(f"Rs. {offer['insurance_charges']:,.2f}")],
        [P("8(iii)"), P("Valuation fees"), P(f"Rs. {offer['valuation_fees']:,.2f}")],
        [P("8(iv)"), P("Any other upfront charges"), P(f"Rs. {offer['other_upfront_charges']:,.2f} (Total upfront deductions incl. GST: Rs. {offer['total_upfront_deductions']:,.2f})")],
        [P("9"), P("Annual Percentage Rate (APR) (%)"), P(f"{offer['APR']}% (IRR over net disbursement Rs. {offer['net_disbursement']:,.2f} & {offer['tenure_months']} EMIs of Rs. {offer['EMI']:,.2f}; Total repayment: Rs. {offer['total_repayment']:,.2f})")],
        [P("10(i)"), P("Penal charges in case of delayed payment"), P(offer["penal_charge_structure"])],
        [P("10(ii)"), P("Other penal charges"), P(offer.get("other_penal_charges", "None"))],
        [P("10(iii)"), P("Foreclosure / Prepayment charges"), P(f"{offer['foreclosure_charge_pct']}% | {offer['foreclosure_conditions']} | {offer['prepayment_conditions']}")],
        [P("10(iv)"), P("Charges for switching floating <-> fixed"), P(offer.get("switching_charges", "Not applicable"))],
    ])

    t1 = Table(p1_rows, colWidths=[14 * mm, 66 * mm, avail_w - 80 * mm], hAlign="LEFT")
    t1.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E2E8F0")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    story.append(t1)

    # Part 2: Other qualitative information (RBI Annex I rows 1-6)
    story.append(Paragraph("Part 2 (Other qualitative information)", sec_style))
    p2_rows = [
        [P("#", True), P("Disclosure Item", True), P("Details (Simulated)", True)],
        [P("1"), P("Clause relating to engagement of recovery agents"), P(f"Per {offer['lender_name']} Fair Practices Code (Simulated Clause 11.2)")],
        [P("2"), P("Clause detailing grievance redressal mechanism"), P(f"Per {offer['lender_name']} Grievance Redressal Policy (Simulated Clause 14.1)")],
        [P("3"), P("Nodal Grievance Redressal Officer (Phone & Email)"), P(offer["grievance_contact_placeholder"])],
        [P("4"), P("Subject to transfer to other REs / securitisation"), P("No (Simulated Demo Offer)")],
        [P("5"), P("Collaborative lending / Co-lending details"), P("Not applicable (Direct simulated RE offer via LSP platform)")],
        [P("6(i)"), P("Cooling-off / look-up period (digital loans)"), P(offer["cooling_off_period"])],
        [P("6(ii)"), P("LSP acting as recovery agent"), P("Paytm / One97 platform does not act as recovery agent (Simulated)")],
    ]
    t2 = Table(p2_rows, colWidths=[14 * mm, 66 * mm, avail_w - 80 * mm], hAlign="LEFT")
    t2.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E2E8F0")),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    story.append(t2)

    # APR Computation & Complete Amortisation Schedule
    story.append(Paragraph("APR Computation & Amortisation Schedule (Simulated)", sec_style))
    story.append(
        Paragraph(
            f"Net Disbursement = Rs. {offer['sanctioned_amount']:,.2f} - Rs. {offer['total_upfront_deductions']:,.2f} = Rs. {offer['net_disbursement']:,.2f}. "
            f"Total Interest = Rs. {offer['total_interest']:,.2f}. Total Repayment = Rs. {offer['total_repayment']:,.2f}. "
            f"Annualized IRR-based APR = {offer['APR']}%.",
            body_style,
        )
    )
    sched_rows = [[P("Inst #", True), P("EMI (Rs.)", True), P("Principal (Rs.)", True), P("Interest (Rs.)", True), P("Closing Balance (Rs.)", True)]]
    for row in offer["amortisation_schedule"]:
        sched_rows.append([
            P(str(row["instalment_no"])),
            P(f"{row['emi']:,.2f}"),
            P(f"{row['principal']:,.2f}"),
            P(f"{row['interest']:,.2f}"),
            P(f"{row['closing_balance']:,.2f}"),
        ])
    t3 = Table(sched_rows, hAlign="LEFT")
    t3.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F1F5F9")),
        ("TOPPADDING", (0, 0), (-1, -1), 2.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
    ]))
    story.append(t3)
    story.append(Spacer(1, 6))
    story.append(Paragraph(SIMULATED_KFS_LABEL, banner_style))

    doc.build(story)


def generate_and_ingest_synthetic_kfs(vector_store=None) -> dict[str, Any]:
    """Generate demo_data/lender_offers.json, KFS PDFs, and ingest into customer_offer_kfs."""
    DEMO_DATA_DIR.mkdir(parents=True, exist_ok=True)
    DEMO_KFS_DIR.mkdir(parents=True, exist_ok=True)

    offers = _build_offer_records()
    (DEMO_DATA_DIR / "lender_offers.json").write_text(
        json.dumps({"disclaimer": SIMULATED_KFS_LABEL, "offers": offers}, indent=2),
        encoding="utf-8",
    )

    kfs_chunks: list[dict[str, Any]] = []
    known_sections = [
        "Part 1 (Interest rate and fees / charges)",
        "Part 2 (Other qualitative information)",
        "APR Computation & Amortisation Schedule (Simulated)",
    ]

    for offer in offers:
        pdf_path = REPO_ROOT / offer["pdf_path"]
        _render_kfs_pdf(offer, pdf_path)

        doc = pymupdf.open(str(pdf_path))
        cur_section = "Part 1 (Interest rate and fees / charges)"
        chunk_idx = 1
        for pno, page in enumerate(doc, 1):
            text = page.get_text("text") or ""
            lines = text.splitlines()
            buf: list[str] = []

            def flush_sec():
                nonlocal chunk_idx
                body = "\n".join(buf).strip()
                if not body:
                    return
                cid = f"{offer['document_id']}_c{chunk_idx:04d}"
                kfs_chunks.append(
                    {
                        "chunk_id": cid,
                        "document_id": offer["document_id"],
                        "source_name": offer["pdf_filename"],
                        "source_url": f"local://{offer['pdf_path']}",
                        "source_category": "CUSTOMER_OFFER",
                        "organisation": offer["lender_name"],
                        "lender_id": offer["demo_lender_id"],
                        "demo_lender_id": offer["demo_lender_id"],
                        "offer_id": offer["offer_id"],
                        "customer_session_id": offer["customer_session_id"],
                        "product_type": offer["product_type"],
                        "document_type": "synthetic_kfs",
                        "source_type": "synthetic_demo_kfs",
                        "document_version": "1.0-simulated",
                        "effective_date": offer["sanction_date"],
                        "retrieval_date": "2026-11-29",
                        "page_number": pno,
                        "section": cur_section,
                        "authority_level": "synthetic_demo_offer",
                        "verification_status": "synthetic_verified",
                        "is_synthetic": True,
                        "target_collection": CUSTOMER_OFFER_COLLECTION,
                        "token_count": count_tokens(body),
                        "text": body,
                    }
                )
                chunk_idx += 1
                buf.clear()

            for ln in lines:
                s = ln.strip()
                if s in known_sections:
                    flush_sec()
                    cur_section = s
                buf.append(ln)
            flush_sec()

    from app.rag.vectorstore import VectorStoreManager

    vs = vector_store or VectorStoreManager()
    col = vs._get_or_create_collection(CUSTOMER_OFFER_COLLECTION)
    for offer in offers:
        vs.delete_document(offer["document_id"], collection_name=CUSTOMER_OFFER_COLLECTION)

    texts = [c["text"] for c in kfs_chunks]
    embeddings = vs.embedder.embed_documents(texts)
    ids = [c["chunk_id"] for c in kfs_chunks]
    metadatas = [{k: v for k, v in c.items() if k != "text"} for c in kfs_chunks]
    col.upsert(ids=ids, embeddings=embeddings, documents=texts, metadatas=metadatas)
    bm25_count = vs._rebuild_bm25_for_collection(CUSTOMER_OFFER_COLLECTION)

    return {
        "offers_generated": len(offers),
        "kfs_chunks_indexed": len(kfs_chunks),
        "bm25_count": bm25_count,
        "pdfs": [o["pdf_path"] for o in offers],
    }
