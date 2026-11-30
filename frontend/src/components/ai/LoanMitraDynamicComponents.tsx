import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Landmark,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react-native";
import { PersonalDocumentUploadCard } from "@/components/ai/loan/DocumentAndInfoCards";
import {
  BankAccountSelectorCard,
  DisbursementLoaderCard,
  DisbursementSuccessCard,
  SelfieCaptureCard,
} from "@/components/ai/loan/KycBankSummaryCards";
import { RagLayeredAnswerCards } from "@/components/ai/RagLayeredAnswerCards";
import type { DynamicComponentItem } from "@/services/loanMitraApi";

interface Props {
  components: DynamicComponentItem[];
  onAction: (actionId: string, label: string) => void;
  onSimulateChange: (overrides: Record<string, number>) => void;
  onSelectOfferAudit: (offerId: string) => void;
  onUploadFile?: (
    docType: "pan" | "aadhaar" | "passbook",
    uri: string,
    name: string,
    mimeType: string
  ) => Promise<Record<string, any> | null>;
  disabled?: boolean;
}

function fmtInr(val?: number | null) {
  if (val === null || val === undefined) return "—";
  const sign = val < 0 ? "-" : "";
  return `${sign}₹${Math.abs(Math.round(val)).toLocaleString("en-IN")}`;
}

function fmtCompactInr(val: number) {
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${Math.round(abs / 1000)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

const PRIMARY_ACTIONS = new Set([
  "grant_consent",
  "estimate_capacity",
  "proceed_customized_offer",
  "proceed_plan",
  "continue_plan",
  "simulate_loan",
  "submit_kyc",
  "submit_selfie",
]);

function IncomeSparkline({ history }: { history: Array<{ month: string; documented_income: number }> }) {
  if (!history || history.length < 2) return null;
  const W = 260;
  const H = 94;
  const padX = 22;
  const padTop = 18;
  const padBot = 20;
  const vals = history.map((m) => Number(m.documented_income || 0));
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(1000, maxV - minV);
  const plotW = W - padX * 2;
  const plotH = H - padTop - padBot;

  const pts = history.map((m, i) => {
    const x = padX + (i / Math.max(1, history.length - 1)) * plotW;
    const y = padTop + plotH - ((Number(m.documented_income || 0) - minV) / span) * plotH;
    return { x, y, val: Number(m.documented_income || 0), month: m.month.slice(0, 3) };
  });

  const lineD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  return (
    <View style={styles.svgBox}>
      <View style={styles.svgHeadRow}>
        <View style={styles.rowGapFlex}>
          <TrendingUp size={13} color="#0284C7" />
          <Text style={styles.svgTitle}>6-Month Income</Text>
        </View>
        <Text style={styles.svgSub}>{fmtCompactInr(minV)}–{fmtCompactInr(maxV)}</Text>
      </View>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <SvgLinearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#00BAF2" stopOpacity="0.32" />
            <Stop offset="1" stopColor="#00BAF2" stopOpacity="0.02" />
          </SvgLinearGradient>
        </Defs>
        <Line x1={padX} y1={padTop} x2={W - padX} y2={padTop} stroke="#E2E8F0" strokeDasharray="3,3" strokeWidth={1} />
        <Line x1={padX} y1={padTop + plotH} x2={W - padX} y2={padTop + plotH} stroke="#CBD5E1" strokeWidth={1} />
        <Path d={areaD} fill="url(#incGrad)" />
        <Path d={lineD} fill="none" stroke="#0284C7" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p) => (
          <React.Fragment key={p.month}>
            <Circle cx={p.x} cy={p.y} r={3.5} fill="#FFFFFF" stroke="#002970" strokeWidth={2} />
            <SvgText x={p.x} y={p.y - 7} fontSize={8} fontWeight="700" fill="#0F172A" textAnchor="middle">
              {fmtCompactInr(p.val)}
            </SvgText>
            <SvgText x={p.x} y={H - 4} fontSize={8.5} fontWeight="600" fill="#64748B" textAnchor="middle">
              {p.month}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

function DisbursementSequenceCard({
  data,
  onAction,
}: {
  data: any;
  onAction: (actionId: string, label: string) => void;
}) {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), 4200);
    return () => clearTimeout(timer);
  }, []);

  if (!done) {
    return <DisbursementLoaderCard />;
  }

  return (
    <DisbursementSuccessCard
      props={{
        amount_disbursed: data.disbursed_amount || data.sanctioned_amount || 0,
        bank_name: data.bank_name || "HDFC Bank",
        bank_account_masked: data.bank_account_masked || "•••• 4821",
        application_id: data.reference_id,
        mock_transaction_ref: `TXN-${data.reference_id || "DEMO-2026"}`,
        lender_name: data.lender_name,
        emi: data.emi,
        tenure_months: data.tenure_months,
      }}
    />
  );
}

export function LoanMitraDynamicComponents({
  components,
  onAction,
  onSelectOfferAudit,
  onUploadFile,
  disabled = false,
}: Props) {
  const [expandedHealth, setExpandedHealth] = useState(false);

  if (!components || components.length === 0) return null;

  return (
    <View style={styles.stack}>
      {components.map((comp, idx) => {
        const key = `${comp.type}_${idx}`;

        if (comp.type === "kyc_pan_aadhaar_card") {
          return (
            <View
              key={key}
              pointerEvents={disabled ? "none" : "auto"}
              style={disabled ? styles.disabledCardWrap : undefined}
            >
              <PersonalDocumentUploadCard
                props={{
                  applicant_name: comp.data.customer_name,
                }}
                onUploadFile={async (docType, uri, name, mimeType) => {
                  if (onUploadFile) {
                    return await onUploadFile(docType, uri, name, mimeType);
                  }
                  return docType === "pan"
                    ? { name: comp.data.customer_name, pan_number: comp.data.default_pan || "ABCDE1234F" }
                    : { aadhaar_number: comp.data.default_aadhaar || "XXXX XXXX 4821" };
                }}
                onConfirmDocuments={(docData) => {
                  if (disabled) return;
                  onAction(
                    `submit_kyc:${docData.pan_number}:${docData.aadhaar_masked}`,
                    `Uploaded & verified PAN (${docData.pan_number}) & Aadhaar (${docData.aadhaar_masked})`
                  );
                }}
              />
            </View>
          );
        }

        if (comp.type === "bank_account_selector") {
          return (
            <View
              key={key}
              pointerEvents={disabled ? "none" : "auto"}
              style={disabled ? styles.disabledCardWrap : undefined}
            >
              <BankAccountSelectorCard
                props={{ accounts: comp.data.accounts || [] }}
                onSelectLinked={(id) => {
                  if (disabled) return;
                  onAction(`select_bank:${id}`, "Selected bank account for disbursement");
                }}
                onSubmitManual={(payload) => {
                  if (disabled) return;
                  onAction(
                    `select_bank:${payload?.bank_name || "Bank"}`,
                    `Added bank account ${payload?.bank_name || ""}`.trim()
                  );
                }}
                onUploadBankDoc={async (uri, name, mimeType) => {
                  if (onUploadFile) {
                    const res = await onUploadFile("passbook", uri, name, mimeType);
                    if (res) return res;
                  }
                  return { bank_name: "HDFC Bank", account_number: "XXXX4821" };
                }}
              />
            </View>
          );
        }

        if (comp.type === "disbursement_success") {
          return <DisbursementSequenceCard key={key} data={comp.data} onAction={onAction} />;
        }

        if (comp.type === "selfie_kyc_card") {
          return (
            <View
              key={key}
              pointerEvents={disabled ? "none" : "auto"}
              style={disabled ? styles.disabledCardWrap : undefined}
            >
              <SelfieCaptureCard
                props={{
                  selfie_status: "NOT_STARTED",
                }}
                onCapture={async (simulateFailure) => {
                  if (disabled || simulateFailure) return false;
                  onAction("submit_selfie", "Selfie captured & submitted loan application");
                  return true;
                }}
              />
            </View>
          );
        }

        if (comp.type === "consent_card") {
          const sources: string[] = comp.data.sources || [];
          return (
            <View key={key} style={styles.elevatedCard}>
              <LinearGradient colors={["#002970", "#0052CC"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradHeader}>
                <View style={styles.gradTitleRow}>
                  <ShieldCheck size={16} color="#7DD3FC" />
                  <Text style={styles.gradHeaderTitle}>Data Access Consent · {comp.data.customer_name}</Text>
                </View>
                <Text style={styles.gradHeaderSub}>{comp.data.disclaimer}</Text>
              </LinearGradient>
              <View style={styles.cardBody}>
                {sources.map((s) => (
                  <View key={s} style={styles.consentRow}>
                    <CheckCircle2 size={15} color="#059669" />
                    <Text style={styles.bodyTxt}>{s}</Text>
                  </View>
                ))}
              </View>
            </View>
          );
        }

        if (comp.type === "financial_health") {
          const p = comp.data.profile;
          const inc = Math.max(1, Number(p.average_monthly_income || 1));
          const essPct = Math.min(100, Math.round((Number(p.essential_monthly_expenses || 0) / inc) * 100));
          const emiPct = Math.min(100 - essPct, Math.round((Number(p.total_monthly_emi || 0) / inc) * 100));
          const freePct = Math.max(0, 100 - essPct - emiPct);

          return (
            <View key={key} style={styles.elevatedCard}>
              <View style={styles.cardHeaderBar}>
                <View style={styles.rowGapFlex}>
                  <Sparkles size={15} color="#002970" />
                  <Text style={styles.title} numberOfLines={1}>{p.name}’s Financial Health</Text>
                </View>
                <View style={styles.badgeSoftBlue}>
                  <Text style={styles.badgeSoftBlueTxt}>6M Snapshot</Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiTile, { borderTopColor: "#0284C7", borderTopWidth: 2.5 }]}>
                    <Text style={styles.kpiLbl}>Avg Income</Text>
                    <Text style={styles.kpiVal}>{fmtInr(p.average_monthly_income)}</Text>
                    <Text style={styles.kpiSub}>Low {fmtCompactInr(p.lowest_observed_monthly_income)}</Text>
                  </View>
                  <View style={[styles.kpiTile, { borderTopColor: "#F59E0B", borderTopWidth: 2.5 }]}>
                    <Text style={styles.kpiLbl}>Existing EMI</Text>
                    <Text style={styles.kpiVal}>{fmtInr(p.total_monthly_emi)}</Text>
                    <Text style={styles.kpiSub}>{p.active_loans_count} active</Text>
                  </View>
                  <View style={[styles.kpiTile, { borderTopColor: "#059669", borderTopWidth: 2.5 }]}>
                    <Text style={styles.kpiLbl}>Free Cash</Text>
                    <Text style={[styles.kpiVal, { color: Number(p.monthly_available_cash_flow) < 0 ? "#B91C1C" : "#059669" }]}>
                      {fmtInr(p.monthly_available_cash_flow)}
                    </Text>
                    <Text style={styles.kpiSub}>After essentials</Text>
                  </View>
                  <View style={[styles.kpiTile, { borderTopColor: "#64748B", borderTopWidth: 2.5 }]}>
                    <Text style={styles.kpiLbl}>Essentials</Text>
                    <Text style={styles.kpiVal}>{fmtInr(p.essential_monthly_expenses)}</Text>
                    <Text style={styles.kpiSub}>Monthly est.</Text>
                  </View>
                </View>

                <View style={styles.allocWrap}>
                  <Text style={styles.allocLabel}>Monthly Income Breakdown</Text>
                  <View style={styles.allocBar}>
                    <View style={{ width: `${essPct}%`, backgroundColor: "#94A3B8" }} />
                    <View style={{ width: `${emiPct}%`, backgroundColor: "#F59E0B" }} />
                    <View style={{ width: `${freePct}%`, backgroundColor: "#00BAF2" }} />
                  </View>
                  <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: "#94A3B8" }]} />
                      <Text style={styles.legendTxt}>Ess. {essPct}%</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: "#F59E0B" }]} />
                      <Text style={styles.legendTxt}>EMI {emiPct}%</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: "#00BAF2" }]} />
                      <Text style={styles.legendTxt}>Free {freePct}%</Text>
                    </View>
                  </View>
                </View>

                <Pressable onPress={() => setExpandedHealth((v) => !v)} style={styles.expandBtn}>
                  <Text style={styles.linkTxt}>
                    {expandedHealth ? "Hide 6-month trend & loans" : "View 6-month income & loans"}
                  </Text>
                  {expandedHealth ? <ChevronUp size={14} color="#0066E6" /> : <ChevronDown size={14} color="#0066E6" />}
                </Pressable>

                {expandedHealth && (
                  <View style={{ gap: 8 }}>
                    <IncomeSparkline history={p.monthly_income_history || []} />
                    {(p.active_loans || []).map((ln: any) => (
                      <View key={ln.loan_id} style={styles.loanMiniRow}>
                        <View style={styles.rowGapFlex}>
                          <Landmark size={13} color="#002970" />
                          <Text style={styles.offerName}>{ln.lender_name}</Text>
                        </View>
                        <Text style={styles.bodyTxt}>
                          EMI {fmtInr(ln.emi)}/mo · {ln.remaining_tenure_months}m left · Closure {fmtInr(ln.closure_quotation)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          );
        }

        if (comp.type === "debt_pressure_findings") {
          const findings: any[] = comp.data.findings || [];
          return (
            <View key={key} style={{ gap: 7 }}>
              {findings.slice(0, 3).map((f) => (
                <View key={f.finding_id} style={styles.findingBox}>
                  <View style={styles.findingHead}>
                    <View style={styles.rowGapFlex}>
                      <AlertTriangle size={14} color="#B91C1C" />
                      <Text style={styles.findingTitle}>{f.title}</Text>
                    </View>
                    <View style={styles.sevBadge}>
                      <Text style={styles.sevBadgeTxt}>PRESSURE</Text>
                    </View>
                  </View>
                  <Text style={styles.bodyTxt}>{f.explanation}</Text>
                </View>
              ))}
            </View>
          );
        }

        if (comp.type === "strategy_comparison") {
          const st = comp.data.strategies;
          const items = [
            { tag: "A", name: "Continue Current", s: st.continue_existing, accent: "#64748B", cash: "₹0 new cash" },
            { tag: "B", name: "+ New Loan", s: st.additional_loan, accent: "#0284C7", cash: `+${fmtInr(st.additional_loan.additional_cash_received)}` },
            { tag: "C", name: "Consolidate*", s: st.consolidation, accent: "#7C3AED", cash: "Single EMI" },
          ];
          return (
            <View key={key} style={styles.elevatedCard}>
              <View style={styles.cardHeaderBar}>
                <Text style={styles.title}>Repayment Options</Text>
                <Text style={styles.kpiSub}>EMI & Deficit Risk</Text>
              </View>
              <View style={styles.cardBody}>
                {items.map((it) => {
                  const defs = Number(it.s.historical_deficit_months || 0);
                  return (
                    <View key={it.tag} style={styles.stratRow}>
                      <View style={[styles.stratBadge, { backgroundColor: it.accent }]}>
                        <Text style={styles.stratBadgeTxt}>{it.tag}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.offerName}>{it.name}</Text>
                        <Text style={styles.kpiSub}>
                          EMI {fmtInr(it.s.monthly_emi)}/mo · {it.cash}
                        </Text>
                      </View>
                      <View style={[styles.defPill, { backgroundColor: defs > 0 ? "#FEE2E2" : "#DCFCE7" }]}>
                        <Text style={[styles.defPillTxt, { color: defs > 0 ? "#B91C1C" : "#15803D" }]}>
                          {defs} deficit
                        </Text>
                      </View>
                    </View>
                  );
                })}
                <Text style={styles.warnTxt}>{st.consolidation.note}</Text>
              </View>
            </View>
          );
        }

        if (comp.type === "loan_offer_comparison") {
          const offers: any[] = comp.data.offers || [];
          return (
            <View key={key} style={styles.elevatedCard}>
              <View style={styles.cardHeaderBar}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>Available Lenders</Text>
                  <Text style={styles.kpiSub}>
                    {fmtInr(comp.data.requested_amount)} · {comp.data.tenure_months} months
                  </Text>
                </View>
                <View style={styles.badgeSoftBlue}>
                  <Text style={styles.badgeSoftBlueTxt}>Simulated KFS</Text>
                </View>
              </View>
              <View style={styles.cardBody}>
                {offers.map((o, oIdx) => {
                  const accentColors = ["#0284C7", "#059669", "#7C3AED"];
                  const accent = accentColors[oIdx % accentColors.length];
                  return (
                  <View key={o.offer_id} style={[styles.offerCard, { borderLeftWidth: 3.5, borderLeftColor: accent }]}>
                    <View style={styles.offerTop}>
                      <View style={[styles.lenderAvatar, { backgroundColor: accent }]}>
                        <Text style={styles.lenderAvatarTxt}>{String(o.lender_name || "L").slice(0, 2).toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.offerName}>{o.lender_name}</Text>
                        <Text style={styles.kpiSub}>
                          {o.interest_rate}% {o.interest_rate_type} · Upfront {fmtInr(o.upfront_charges)}
                        </Text>
                      </View>
                      <View style={styles.aprPill}>
                        <Text style={styles.aprPillTxt}>APR {o.APR}%</Text>
                      </View>
                    </View>

                    <View style={styles.offerMetrics}>
                      <View style={styles.offerMetricCell}>
                        <Text style={styles.kpiLbl}>EMI</Text>
                        <Text style={styles.offerMetricVal}>{fmtInr(o.EMI)}/mo</Text>
                      </View>
                      <View style={styles.offerMetricCell}>
                        <Text style={styles.kpiLbl}>Net Disbursal</Text>
                        <Text style={styles.offerMetricVal}>{fmtInr(o.net_disbursement)}</Text>
                      </View>
                      <View style={styles.offerMetricCell}>
                        <Text style={styles.kpiLbl}>Total Repay</Text>
                        <Text style={styles.offerMetricVal}>{fmtInr(o.total_repayment)}</Text>
                      </View>
                    </View>

                    {o.is_illustrative_kfs_amount_different && (
                      <Text style={styles.warnTxt}>
                        Illustrative KFS PDF shows {fmtInr(o.illustrative_kfs_amount)} demo baseline.
                      </Text>
                    )}

                    <View style={styles.chipRow}>
                      <Pressable
                        disabled={disabled}
                        onPress={() => onAction(`select_lender:${o.offer_id}`, `Select ${o.lender_name} and start process`)}
                        style={[styles.selectOfferBtn, disabled && styles.btnDisabled]}
                      >
                        <Text style={[styles.selectOfferBtnTxt, disabled && styles.btnDisabledTxt]}>Select & Start</Text>
                        <ArrowRight size={12} color={disabled ? "#94A3B8" : "#FFFFFF"} />
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: "/pdf-viewer",
                            params: { documentId: o.document_id, page: "1", title: `${o.lender_name} KFS` },
                          })
                        }
                        style={styles.pillBtn}
                      >
                        <FileText size={12} color="#002970" />
                        <Text style={styles.pillBtnTxt}>KFS PDF</Text>
                      </Pressable>
                      <Pressable
                        disabled={disabled}
                        onPress={() => onSelectOfferAudit(o.offer_id)}
                        style={[styles.pillBtn, disabled && styles.btnDisabled]}
                      >
                        <Text style={[styles.pillBtnTxt, disabled && styles.btnDisabledTxt]}>Audit Catches</Text>
                      </Pressable>
                    </View>
                  </View>
                  );
                })}
              </View>
            </View>
          );
        }

        if (comp.type === "offer_audit") {
          return <RagLayeredAnswerCards key={key} auditFindings={comp.data as any} />;
        }

        if (comp.type === "layered_sources") {
          return (
            <RagLayeredAnswerCards
              key={key}
              sourceCards={comp.data.cards}
              evidenceStatus={comp.data.evidence_status}
            />
          );
        }

        if (comp.type === "application_summary") {
          const o = comp.data.selected_offer;
          return (
            <View key={key} style={styles.elevatedCard}>
              <LinearGradient colors={["#065F46", "#059669"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradHeader}>
                <View style={styles.rowGapFlex}>
                  <CheckCircle2 size={18} color="#A7F3D0" />
                  <Text style={styles.gradHeaderTitle}>Application Submitted · {comp.data.customer_name}</Text>
                </View>
                <Text style={styles.gradHeaderSub}>
                  {o.lender_name} {comp.data.reference_id ? `· Ref ${comp.data.reference_id}` : ""}
                </Text>
              </LinearGradient>
              <View style={styles.cardBody}>
                <View style={styles.verifiedStrip}>
                  <Text style={styles.verifiedBadge}>✓ PAN & Aadhaar Verified</Text>
                  <Text style={styles.verifiedBadge}>✓ Live Selfie Verified</Text>
                </View>
                <View style={styles.offerMetrics}>
                  <View style={styles.offerMetricCell}>
                    <Text style={styles.kpiLbl}>Sanctioned</Text>
                    <Text style={styles.offerMetricVal}>{fmtInr(o.sanctioned_amount)}</Text>
                  </View>
                  <View style={styles.offerMetricCell}>
                    <Text style={styles.kpiLbl}>Net Disbursed</Text>
                    <Text style={styles.offerMetricVal}>{fmtInr(o.net_disbursement)}</Text>
                  </View>
                </View>
                <View style={styles.offerMetrics}>
                  <View style={styles.offerMetricCell}>
                    <Text style={styles.kpiLbl}>Monthly EMI</Text>
                    <Text style={styles.offerMetricVal}>{fmtInr(o.EMI)} × {o.tenure_months}m</Text>
                  </View>
                  <View style={styles.offerMetricCell}>
                    <Text style={styles.kpiLbl}>APR / Total</Text>
                    <Text style={styles.offerMetricVal}>{o.APR}% · {fmtInr(o.total_repayment)}</Text>
                  </View>
                </View>
                <Text style={styles.simFootnote}>{comp.data.disclaimer}</Text>
              </View>
            </View>
          );
        }

        if (comp.type === "action_buttons") {
          const actions: Array<{ id: string; label: string }> = comp.data.actions || [];
          return (
            <View key={key} style={styles.chipRow}>
              {actions.map((a) => {
                const isPrimary = PRIMARY_ACTIONS.has(a.id);
                const isCancel = a.id === "cancel_journey";
                return (
                  <Pressable
                    key={a.id}
                    disabled={disabled}
                    onPress={() => onAction(a.id, a.label)}
                    style={[
                      styles.actionBtn,
                      !isPrimary && !isCancel && styles.actionBtnSecondary,
                      isCancel && styles.actionBtnMuted,
                      disabled && styles.btnDisabled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionBtnTxt,
                        !isPrimary && !isCancel && styles.actionBtnSecondaryTxt,
                        isCancel && styles.actionBtnMutedTxt,
                        disabled && styles.btnDisabledTxt,
                      ]}
                    >
                      {a.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          );
        }

        return null;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { marginTop: 10, gap: 10, width: "100%" },
  elevatedCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  gradHeader: { paddingHorizontal: 12, paddingVertical: 10, gap: 4 },
  gradTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  gradHeaderTitle: { fontSize: 13, fontWeight: "800", color: "#FFFFFF", flex: 1, flexShrink: 1 },
  gradHeaderSub: { fontSize: 10.5, fontWeight: "600", color: "#DBEAFE" },
  cardHeaderBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#F8FAFC",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  cardBody: { padding: 12, gap: 10 },
  rowGapFlex: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1, flexShrink: 1 },
  title: { fontSize: 13, fontWeight: "800", color: "#002970", flexShrink: 1 },
  bodyTxt: { fontSize: 12, color: "#1E293B", lineHeight: 17, flexShrink: 1 },
  warnTxt: { fontSize: 10.5, color: "#B45309", fontWeight: "600" },
  simFootnote: { fontSize: 9.5, color: "#64748B", fontWeight: "600" },
  linkTxt: { fontSize: 11.5, fontWeight: "700", color: "#0066E6", flexShrink: 1 },
  badgeSoftBlue: { backgroundColor: "#E0F2FE", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeSoftBlueTxt: { fontSize: 10, fontWeight: "800", color: "#0369A1" },
  consentRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F8FAFC", padding: 8, borderRadius: 10 },
  inputGroup: { gap: 4 },
  inputLabel: { fontSize: 11, fontWeight: "700", color: "#334155" },
  textInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  fullCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#002970",
    paddingVertical: 10,
    borderRadius: 12,
  },
  fullCtaBtnDone: { backgroundColor: "#059669" },
  fullCtaBtnTxt: { fontSize: 12.5, fontWeight: "800", color: "#FFFFFF" },
  selfieBox: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#93C5FD",
    backgroundColor: "#EFF6FF",
  },
  selfieBoxCaptured: {
    borderStyle: "solid",
    borderColor: "#6EE7B7",
    backgroundColor: "#ECFDF5",
  },
  selfieCircle: {
    width: 54,
    height: 54,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#002970",
  },
  selfieCircleCaptured: { borderColor: "#059669" },
  selfieTitle: { fontSize: 12.5, fontWeight: "800", color: "#0F172A" },
  verifiedStrip: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  verifiedBadge: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#065F46",
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  kpiTile: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  kpiLbl: { fontSize: 9.5, color: "#64748B", fontWeight: "700" },
  kpiVal: { fontSize: 13.5, fontWeight: "800", color: "#0F172A", marginTop: 2 },
  kpiSub: { fontSize: 10, color: "#64748B", marginTop: 1, flexShrink: 1 },
  allocWrap: { gap: 5 },
  allocLabel: { fontSize: 10.5, fontWeight: "700", color: "#475569" },
  allocBar: { flexDirection: "row", height: 8, borderRadius: 999, overflow: "hidden", backgroundColor: "#E2E8F0" },
  legendRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  legendDot: { width: 7, height: 7, borderRadius: 999 },
  legendTxt: { fontSize: 10, fontWeight: "700", color: "#475569" },
  expandBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  loanMiniRow: { backgroundColor: "#F8FAFC", padding: 8, borderRadius: 10, borderWidth: 1, borderColor: "#E2E8F0", gap: 3 },
  svgBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 6,
  },
  svgHeadRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 6 },
  svgTitle: { fontSize: 11, fontWeight: "800", color: "#0F172A", flexShrink: 1 },
  svgSub: { fontSize: 9.5, fontWeight: "700", color: "#64748B" },
  findingBox: {
    width: "100%",
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#FECACA",
    borderLeftWidth: 4,
    borderLeftColor: "#DC2626",
    gap: 5,
  },
  findingHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  findingTitle: { fontSize: 12, fontWeight: "800", color: "#991B1B", flex: 1, flexShrink: 1 },
  sevBadge: { backgroundColor: "#FEE2E2", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, flexShrink: 0 },
  sevBadgeTxt: { fontSize: 8.5, fontWeight: "800", color: "#B91C1C" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  stratRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F8FAFC",
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  stratBadge: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  stratBadgeTxt: { fontSize: 12, fontWeight: "900", color: "#FFFFFF" },
  defPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, flexShrink: 0 },
  defPillTxt: { fontSize: 10, fontWeight: "800" },
  offerCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 8,
  },
  offerTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  lenderAvatar: { width: 30, height: 30, borderRadius: 9, backgroundColor: "#002970", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  lenderAvatarTxt: { fontSize: 10.5, fontWeight: "900", color: "#FFFFFF" },
  offerName: { fontSize: 12.5, fontWeight: "800", color: "#0F172A", flexShrink: 1 },
  aprPill: { backgroundColor: "#DBEAFE", paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, flexShrink: 0 },
  aprPillTxt: { fontSize: 9.5, fontWeight: "800", color: "#1D4ED8" },
  offerMetrics: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  offerMetricCell: { flex: 1, minWidth: 74, backgroundColor: "#FFFFFF", borderRadius: 8, padding: 6, borderWidth: 1, borderColor: "#E2E8F0" },
  offerMetricVal: { fontSize: 11.5, fontWeight: "800", color: "#0F172A", marginTop: 1 },
  selectOfferBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#059669",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  selectOfferBtnTxt: { fontSize: 11, fontWeight: "800", color: "#FFFFFF" },
  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  pillBtnTxt: { fontSize: 11, fontWeight: "700", color: "#002970" },
  actionBtn: {
    backgroundColor: "#002970",
    paddingHorizontal: 14,
    paddingVertical: 9.5,
    borderRadius: 12,
    maxWidth: "100%",
    shadowColor: "#002970",
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  actionBtnTxt: { color: "#FFFFFF", fontSize: 12, fontWeight: "800", flexShrink: 1 },
  actionBtnSecondary: { backgroundColor: "#EFF6FF", borderWidth: 1, borderColor: "#93C5FD", shadowOpacity: 0, elevation: 0 },
  actionBtnSecondaryTxt: { color: "#002970" },
  actionBtnMuted: { backgroundColor: "#F1F5F9", borderWidth: 1, borderColor: "#CBD5E1", shadowOpacity: 0, elevation: 0 },
  actionBtnMutedTxt: { color: "#475569" },
  disabledCardWrap: { opacity: 0.48 },
  btnDisabled: {
    backgroundColor: "#E2E8F0",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    shadowOpacity: 0,
    elevation: 0,
    opacity: 0.72,
  },
  btnDisabledTxt: { color: "#94A3B8" },
});
