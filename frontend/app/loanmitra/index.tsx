import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSearch,
  ShieldCheck,
  TrendingDown,
  Users,
} from "lucide-react-native";
import {
  getDemoCustomers,
  getLoanMitraActionPlan,
  getLoanMitraAssessment,
  grantLoanMitraConsent,
  simulateLoanMitra,
  updateLoanMitraContext,
  type DemoCustomerSummary,
  type LoanMitraAssessment,
  type MonthlyReplayRow,
} from "@/services/loanMitraApi";
import { queryFinPathRag, type RagQueryResponse } from "@/services/ragApi";
import { RagLayeredAnswerCards } from "@/components/ai/RagLayeredAnswerCards";

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const STEP_LABELS: Record<Step, string> = {
  1: "Entry",
  2: "Consent",
  3: "Health",
  4: "Need",
  5: "Simulator",
  6: "Protection",
  7: "Action Plan",
};

function fmtInr(val?: number | null) {
  if (val === null || val === undefined) return "—";
  const sign = val < 0 ? "-" : "";
  return `${sign}₹${Math.abs(Math.round(val)).toLocaleString("en-IN")}`;
}

function CashFlowChart({ rows }: { rows: MonthlyReplayRow[] }) {
  const maxAbs = Math.max(1000, ...rows.map((r) => Math.abs(r.cash_remaining)));
  return (
    <View style={styles.chartBox}>
      <Text style={styles.chartTitle}>6-Month Cash Remaining After Expenses & EMIs</Text>
      <View style={styles.chartRow}>
        {rows.map((r) => {
          const hPct = Math.max(12, Math.round((Math.abs(r.cash_remaining) / maxAbs) * 72));
          const color = r.is_deficit ? "#DC2626" : "#00BAF2";
          return (
            <View key={r.month} style={styles.barCol}>
              <Text style={[styles.barVal, { color: r.is_deficit ? "#B91C1C" : "#0F172A" }]}>
                {fmtInr(r.cash_remaining)}
              </Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { height: hPct, backgroundColor: color }]} />
              </View>
              <Text style={styles.barMonth}>{r.month.slice(0, 3)}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const FALLBACK_CUSTOMERS: DemoCustomerSummary[] = [
  {
    customer_id: "cust_imran",
    name: "Imran",
    occupation: "Delivery partner",
    income_pattern: "variable_gig",
    requested_loan_amount: 50000,
    requested_tenure_months: 12,
    default_reason: "Medical emergency and temporary income pressure",
    consent_granted: false,
  },
  {
    customer_id: "cust_ramesh",
    name: "Ramesh",
    occupation: "Factory worker",
    income_pattern: "salaried",
    requested_loan_amount: 20000,
    requested_tenure_months: 12,
    default_reason: "Financial emergency and existing repayment pressure",
    consent_granted: false,
  },
  {
    customer_id: "cust_sunita",
    name: "Sunita",
    occupation: "Independent tailor",
    income_pattern: "cash_heavy_irregular",
    requested_loan_amount: 25000,
    requested_tenure_months: 12,
    default_reason: "Sewing machine repair and household expenses",
    consent_granted: false,
  },
];

export default function LoanMitraCustomerScreen() {
  const params = useLocalSearchParams<{ customerId?: string }>();
  const [customers, setCustomers] = useState<DemoCustomerSummary[]>(FALLBACK_CUSTOMERS);
  const [customerId, setCustomerId] = useState<string>(String(params.customerId || "cust_imran"));
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [assessment, setAssessment] = useState<LoanMitraAssessment | null>(null);
  const [actionPlan, setActionPlan] = useState<Awaited<ReturnType<typeof getLoanMitraActionPlan>> | null>(null);

  // Simulator interactive controls
  const [simAmount, setSimAmount] = useState<string>("50000");
  const [simTenure, setSimTenure] = useState<number>(12);
  const [incomeDrop, setIncomeDrop] = useState<number>(0);
  const [unexpectedExp, setUnexpectedExp] = useState<number>(0);
  const [activeReplayStrat, setActiveReplayStrat] = useState<"continue_existing" | "additional_loan" | "consolidation">("additional_loan");

  // Context inputs
  const [reasonText, setReasonText] = useState<string>("Medical emergency and temporary income pressure");
  const [cashExtra, setCashExtra] = useState<string>("0");

  // Loan Protection (KFS + Offer Auditor + RAG)
  const [selectedOffer, setSelectedOffer] = useState<string>("offer_gamma_001");
  const [kfsQuery, setKfsQuery] = useState<string>("Isme kuch catch hai kya?");
  const [ragReply, setRagReply] = useState<RagQueryResponse | null>(null);

  useEffect(() => {
    if (params.customerId && params.customerId !== customerId) {
      setCustomerId(String(params.customerId));
      setAssessment(null);
      setActionPlan(null);
      setStep(1);
    }
  }, [params.customerId]);

  useEffect(() => {
    void getDemoCustomers()
      .then((res) => {
        setCustomers(res.customers);
        setErrorMsg("");
      })
      .catch((err) => {
        setErrorMsg(
          err instanceof Error
            ? `Backend unreachable (${err.message}). Start uvicorn on port 8000.`
            : "Backend unreachable. Start uvicorn on port 8000."
        );
      });
  }, []);

  const loadAssessment = useCallback(async (cid: string) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await getLoanMitraAssessment(cid);
      setAssessment(res);
      setSimAmount(String(res.simulation.stress_parameters.new_loan_amount));
      setSimTenure(res.simulation.stress_parameters.new_tenure_months);
      setReasonText(res.context.reason);
      setCashExtra(String(res.context.self_reported_cash_income || 0));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load assessment.");
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const handleGrantConsent = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      await grantLoanMitraConsent(customerId, "customer");
      await loadAssessment(customerId);
      setStep(3);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Could not connect to LoanMitra backend: ${err.message}`
          : "Could not connect to LoanMitra backend."
      );
    } finally {
      setLoading(false);
    }
  };

  const runSimulation = async (
    amt = Number(simAmount) || 50000,
    ten = simTenure,
    drop = incomeDrop,
    exp = unexpectedExp
  ) => {
    setLoading(true);
    try {
      const res = await simulateLoanMitra({
        customer_id: customerId,
        new_loan_amount: amt,
        new_tenure_months: ten,
        income_drop_pct: drop,
        unexpected_expense: exp,
      });
      setAssessment((prev) =>
        prev ? { ...prev, profile: res.profile, simulation: res.simulation, findings: res.findings } : prev
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveContext = async () => {
    setLoading(true);
    try {
      await updateLoanMitraContext({
        customer_id: customerId,
        reason: reasonText,
        self_reported_cash_income: Number(cashExtra) || 0,
      });
      await loadAssessment(customerId);
      setStep(5);
    } finally {
      setLoading(false);
    }
  };

  const handleAskProtection = async (qOverride?: string) => {
    const q = (qOverride ?? kfsQuery).trim();
    if (!q) return;
    setLoading(true);
    try {
      const res = await queryFinPathRag({
        query: q,
        selected_offer_id: selectedOffer,
        customer_session_id: "demo_session_rahul",
      });
      setRagReply(res);
    } finally {
      setLoading(false);
    }
  };

  const openActionPlan = async () => {
    setLoading(true);
    try {
      const plan = await getLoanMitraActionPlan(customerId);
      setActionPlan(plan);
      setStep(7);
    } finally {
      setLoading(false);
    }
  };

  const activeCust = customers.find((c) => c.customer_id === customerId);

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color="#002970" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandTitle}>LoanMitra</Text>
          <Text style={styles.brandSub}>Borrow Better, Not More.</Text>
        </View>
        <Pressable onPress={() => router.push("/loanmitra/partner")} style={styles.partnerBtn}>
          <Users size={14} color="#FFFFFF" />
          <Text style={styles.partnerBtnText}>Partner View</Text>
        </Pressable>
      </View>

      {/* Persona Switcher */}
      <View style={styles.personaBar}>
        {customers.map((c) => {
          const active = c.customer_id === customerId;
          return (
            <Pressable
              key={c.customer_id}
              onPress={() => {
                setCustomerId(c.customer_id);
                setAssessment(null);
                setStep(1);
              }}
              style={[styles.personaChip, active && styles.personaChipActive]}
            >
              <Text style={[styles.personaText, active && styles.personaTextActive]}>
                {c.name} ({c.occupation.split(" ")[0]})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Stepper */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stepper} contentContainerStyle={{ gap: 6, paddingHorizontal: 14 }}>
        {([1, 2, 3, 4, 5, 6, 7] as Step[]).map((s) => (
          <Pressable
            key={s}
            onPress={() => {
              if (s <= 2 || assessment) setStep(s);
            }}
            style={[styles.stepPill, step === s && styles.stepPillActive]}
          >
            <Text style={[styles.stepText, step === s && styles.stepTextActive]}>
              {s}. {STEP_LABELS[s]}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView style={styles.body} contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 14 }}>
        {Boolean(errorMsg) && (
          <View style={{ backgroundColor: "#FEF2F2", borderColor: "#FCA5A5", borderWidth: 1, borderRadius: 12, padding: 10 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: "#991B1B" }}>{errorMsg}</Text>
          </View>
        )}
        {loading && <ActivityIndicator size="small" color="#002970" />}

        {/* SCREEN 1 — ENTRY */}
        {step === 1 && (
          <View style={styles.card}>
            <Text style={styles.heroTitle}>Planning to take another personal loan?</Text>
            <Text style={styles.heroSub}>
              Understand your existing loans and repayment capacity before you borrow.
            </Text>
            {activeCust && (
              <View style={styles.infoBanner}>
                <Text style={styles.infoBannerText}>
                  Demo Persona: {activeCust.name} ({activeCust.occupation}) · Requesting {fmtInr(activeCust.requested_loan_amount)}
                </Text>
                <Text style={styles.simTag}>SIMULATED DEMO PROFILE</Text>
              </View>
            )}
            <Pressable onPress={() => setStep(2)} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Check my financial health</Text>
            </Pressable>
          </View>
        )}

        {/* SCREEN 2 — CONSENT */}
        {step === 2 && (
          <View style={styles.card}>
            <View style={styles.rowGap}>
              <ShieldCheck size={22} color="#002970" />
              <Text style={styles.cardTitle}>Simulated Financial Data Consent</Text>
            </View>
            <Text style={styles.muted}>
              LoanMitra simulates retrieving your records (not live CIBIL, Experian, or Account Aggregator).
            </Text>
            {[
              "Credit bureau report (active loan accounts & DPD history)",
              "Account Aggregator 6-month bank transaction history",
              "Existing lender statements & current closure quotations",
            ].map((item) => (
              <View key={item} style={styles.checkRow}>
                <CheckCircle2 size={16} color="#059669" />
                <Text style={styles.checkText}>{item}</Text>
              </View>
            ))}
            <Pressable onPress={handleGrantConsent} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Grant Simulated Consent & Analyse</Text>
            </Pressable>
          </View>
        )}

        {/* SCREEN 3 — FINANCIAL HEALTH (DIGITAL TWIN + DEBT TRAP FINDINGS) */}
        {step === 3 && assessment && (
          <>
            <View style={styles.card}>
              <Text style={styles.simTag}>{assessment.disclaimer}</Text>
              <Text style={styles.cardTitle}>{assessment.profile.name}’s Financial Health</Text>
              <View style={styles.kpiGrid}>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiLabel}>Avg Monthly Income</Text>
                  <Text style={styles.kpiVal}>{fmtInr(assessment.profile.average_monthly_income)}</Text>
                  <Text style={styles.kpiSub}>Lowest: {fmtInr(assessment.profile.lowest_observed_monthly_income)}</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiLabel}>Existing EMIs</Text>
                  <Text style={styles.kpiVal}>{fmtInr(assessment.profile.total_monthly_emi)}/mo</Text>
                  <Text style={styles.kpiSub}>{assessment.profile.active_loans_count} active loan(s)</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiLabel}>Essential Expenses</Text>
                  <Text style={styles.kpiVal}>{fmtInr(assessment.profile.essential_monthly_expenses)}</Text>
                </View>
                <View style={styles.kpiBox}>
                  <Text style={styles.kpiLabel}>Avg Available Cash</Text>
                  <Text style={styles.kpiVal}>{fmtInr(assessment.profile.monthly_available_cash_flow)}</Text>
                  <Text style={styles.kpiSub}>Variability: {assessment.profile.income_variability_pct}%</Text>
                </View>
              </View>

              <Text style={styles.subHead}>Existing Loans (Closure Quotes)</Text>
              {assessment.profile.active_loans.map((ln) => (
                <View key={ln.loan_id} style={styles.loanRow}>
                  <Text style={styles.loanName}>{ln.lender_name} ({ln.loan_id})</Text>
                  <Text style={styles.loanMeta}>
                    EMI {fmtInr(ln.emi)}/mo · {ln.remaining_tenure_months}m left · Closure: {fmtInr(ln.closure_quotation)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Key Debt Pressure Findings</Text>
              {assessment.findings.map((f) => (
                <View
                  key={f.finding_id}
                  style={[
                    styles.findingBox,
                    f.severity === "high" ? styles.findingHigh : f.severity === "warning" ? styles.findingWarn : styles.findingInfo,
                  ]}
                >
                  <View style={styles.rowGap}>
                    <AlertTriangle size={15} color={f.severity === "high" ? "#B91C1C" : "#B45309"} />
                    <Text style={styles.findingTitle}>{f.title}</Text>
                  </View>
                  <Text style={styles.findingText}>{f.explanation}</Text>
                  <Text style={styles.findingEvidence}>Evidence: {f.supporting_evidence}</Text>
                </View>
              ))}
              <Pressable onPress={() => setStep(4)} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Continue: Share Context</Text>
              </Pressable>
            </View>
          </>
        )}

        {/* SCREEN 4 — CONTEXTUAL QUESTIONS */}
        {step === 4 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Why do you need this loan?</Text>
            <Text style={styles.muted}>
              We already loaded your bank and loan data—only share what isn’t in your statements.
            </Text>
            <Text style={styles.inputLabel}>Reason for borrowing</Text>
            <TextInput value={reasonText} onChangeText={setReasonText} style={styles.input} />
            <Text style={styles.inputLabel}>Additional unbanked cash earnings / month (₹)</Text>
            <TextInput value={cashExtra} onChangeText={setCashExtra} keyboardType="numeric" style={styles.input} />
            <Pressable onPress={handleSaveContext} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Simulate Financial Future</Text>
            </Pressable>
          </View>
        )}

        {/* SCREEN 5 — FINANCIAL FUTURE SIMULATOR (MAIN X-FACTOR) */}
        {step === 5 && assessment && (
          <>
            <View style={styles.card}>
              <Text style={styles.simTag}>{assessment.simulation.disclaimer}</Text>
              <Text style={styles.cardTitle}>Financial Future Simulator</Text>

              {/* Stress Test Controls */}
              <View style={styles.controlsRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Loan Amount (₹)</Text>
                  <TextInput value={simAmount} onChangeText={setSimAmount} keyboardType="numeric" style={styles.input} />
                </View>
                <View style={{ width: 90 }}>
                  <Text style={styles.inputLabel}>Tenure (m)</Text>
                  <TextInput
                    value={String(simTenure)}
                    onChangeText={(v) => setSimTenure(Number(v) || 12)}
                    keyboardType="numeric"
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Income Drop Stress Test</Text>
              <View style={styles.chipRow}>
                {[0, 10, 20, 30].map((pct) => (
                  <Pressable
                    key={pct}
                    onPress={() => {
                      setIncomeDrop(pct);
                      void runSimulation(Number(simAmount) || 50000, simTenure, pct, unexpectedExp);
                    }}
                    style={[styles.toggleChip, incomeDrop === pct && styles.toggleChipActive]}
                  >
                    <Text style={[styles.toggleText, incomeDrop === pct && styles.toggleTextActive]}>
                      {pct === 0 ? "Normal" : `-${pct}%`}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.inputLabel}>Unexpected Household Expense</Text>
              <View style={styles.chipRow}>
                {[0, 5000, 10000].map((exp) => (
                  <Pressable
                    key={exp}
                    onPress={() => {
                      setUnexpectedExp(exp);
                      void runSimulation(Number(simAmount) || 50000, simTenure, incomeDrop, exp);
                    }}
                    style={[styles.toggleChip, unexpectedExp === exp && styles.toggleChipActive]}
                  >
                    <Text style={[styles.toggleText, unexpectedExp === exp && styles.toggleTextActive]}>
                      {exp === 0 ? "None" : `+${fmtInr(exp)}`}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable onPress={() => void runSimulation()} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>Recalculate Simulation</Text>
              </Pressable>

              {/* Interactive Cash-Flow Chart */}
              <View style={styles.chipRow}>
                {(["continue_existing", "additional_loan", "consolidation"] as const).map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => setActiveReplayStrat(k)}
                    style={[styles.toggleChip, activeReplayStrat === k && styles.toggleChipActive]}
                  >
                    <Text style={[styles.toggleText, activeReplayStrat === k && styles.toggleTextActive]}>
                      {k === "continue_existing" ? "A: Current" : k === "additional_loan" ? "B: +New Loan" : "C: Consolidate"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <CashFlowChart rows={assessment.simulation.strategies[activeReplayStrat].monthly_replay || []} />
            </View>

            {/* Side-by-Side Comparison Table */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Strategy Comparison</Text>
              {[
                ["Monthly EMI", "monthly_emi", true],
                ["Avg Balance", "remaining_monthly_balance", true],
                ["Cash Received", "additional_cash_received", true],
                ["Total Repay", "total_future_repayments", true],
                ["Duration (mo)", "repayment_duration_months", false],
                ["Upfront Fees", "upfront_charges", true],
                ["Deficit Months", "historical_deficit_months", false],
                ["Worst Deficit", "worst_monthly_deficit", true],
              ].map(([label, key, isMoney]) => {
                const a = assessment.simulation.strategies.continue_existing as unknown as Record<string, number>;
                const b = assessment.simulation.strategies.additional_loan as unknown as Record<string, number>;
                const c = assessment.simulation.strategies.consolidation as unknown as Record<string, number>;
                const fmt = (v: number) => (isMoney ? fmtInr(v) : String(v ?? "—"));
                return (
                  <View key={String(label)} style={styles.cmpRow}>
                    <Text style={styles.cmpMetric}>{String(label)}</Text>
                    <Text style={styles.cmpVal}>{fmt(a[String(key)])}</Text>
                    <Text style={styles.cmpVal}>{fmt(b[String(key)])}</Text>
                    <Text style={styles.cmpVal}>{fmt(c[String(key)])}</Text>
                  </View>
                );
              })}
              <Text style={styles.consolNote}>
                Note: {assessment.simulation.strategies.consolidation.note}
              </Text>
              <View style={styles.rowGap}>
                <Pressable onPress={() => setStep(6)} style={[styles.primaryBtn, { flex: 1 }]}>
                  <Text style={styles.primaryBtnText}>Loan Protection (KFS)</Text>
                </Pressable>
                <Pressable onPress={openActionPlan} style={[styles.secondaryBtn, { flex: 1 }]}>
                  <Text style={styles.secondaryBtnText}>Action Plan</Text>
                </Pressable>
              </View>
            </View>
          </>
        )}

        {/* SCREEN 6 — LOAN PROTECTION (KFS + OFFER AUDITOR + RAG) */}
        {step === 6 && (
          <View style={styles.card}>
            <View style={styles.rowGap}>
              <FileSearch size={20} color="#002970" />
              <Text style={styles.cardTitle}>Loan Protection — KFS & Offer Auditor</Text>
            </View>
            <View style={styles.chipRow}>
              {[
                ["offer_alpha_001", "Demo Alpha"],
                ["offer_beta_001", "Demo Beta"],
                ["offer_gamma_001", "Demo Gamma"],
              ].map(([oid, lbl]) => (
                <Pressable
                  key={oid}
                  onPress={() => setSelectedOffer(oid)}
                  style={[styles.toggleChip, selectedOffer === oid && styles.toggleChipActive]}
                >
                  <Text style={[styles.toggleText, selectedOffer === oid && styles.toggleTextActive]}>{lbl}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={kfsQuery}
              onChangeText={setKfsQuery}
              placeholder="Ask in English or Hinglish (e.g. Isme kuch catch hai kya?)"
              style={styles.input}
            />
            <View style={styles.chipRow}>
              {[
                "Isme kuch catch hai kya?",
                "Why is APR higher?",
                "EMI nahi bhara toh kya hoga?",
              ].map((q) => (
                <Pressable
                  key={q}
                  onPress={() => {
                    setKfsQuery(q);
                    void handleAskProtection(q);
                  }}
                  style={styles.quickPill}
                >
                  <Text style={styles.quickPillText}>{q}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={() => void handleAskProtection()} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Check KFS & Run Offer Auditor</Text>
            </Pressable>

            {ragReply && (
              <View style={{ marginTop: 10 }}>
                <Text style={styles.answerText}>{ragReply.answer}</Text>
                <RagLayeredAnswerCards
                  sourceCards={ragReply.source_cards}
                  citations={ragReply.citations}
                  auditFindings={ragReply.audit_findings}
                  evidenceStatus={ragReply.evidence_status}
                />
              </View>
            )}
            <Pressable onPress={openActionPlan} style={styles.secondaryBtn}>
              <Text style={styles.secondaryBtnText}>Proceed to Action Plan</Text>
            </Pressable>
          </View>
        )}

        {/* SCREEN 7 — PERSONALISED ACTION PLAN */}
        {step === 7 && actionPlan && (
          <View style={styles.card}>
            <View style={styles.rowGap}>
              <TrendingDown size={20} color="#002970" />
              <Text style={styles.cardTitle}>Action Plan for {actionPlan.customer_name}</Text>
            </View>
            {actionPlan.shared_by_partner && (
              <View style={styles.infoBanner}>
                <Text style={styles.infoBannerText}>Shared by LoanMitra Partner: {actionPlan.partner_notes || "Reviewed"}</Text>
              </View>
            )}
            <Text style={styles.subHead}>Strategy Trade-Offs</Text>
            {actionPlan.strategy_trade_offs.map((t, i) => (
              <Text key={i} style={styles.bulletText}>• {t}</Text>
            ))}
            <Text style={styles.subHead}>Actionable Next Steps</Text>
            {actionPlan.actionable_next_steps.map((t, i) => (
              <Text key={i} style={styles.bulletText}>• {t}</Text>
            ))}
            <Text style={styles.muted}>{actionPlan.customer_controlled_notice}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F5F8FF" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 12, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E2E8F0", gap: 10 },
  iconBtn: { padding: 8, borderRadius: 10, backgroundColor: "#F1F5F9" },
  brandTitle: { fontSize: 17, fontWeight: "800", color: "#002970" },
  brandSub: { fontSize: 11, color: "#00BAF2", fontWeight: "700" },
  partnerBtn: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#002970", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  partnerBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  personaBar: { flexDirection: "row", gap: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: "#FFFFFF" },
  personaChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: "#EEF2FF" },
  personaChipActive: { backgroundColor: "#002970" },
  personaText: { fontSize: 12, fontWeight: "600", color: "#002970" },
  personaTextActive: { color: "#FFFFFF" },
  stepper: { maxHeight: 44, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E2E8F0" },
  stepPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: "#F1F5F9", alignSelf: "center" },
  stepPillActive: { backgroundColor: "#00BAF2" },
  stepText: { fontSize: 11, fontWeight: "700", color: "#475569" },
  stepTextActive: { color: "#FFFFFF" },
  body: { flex: 1 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: "#E2E8F0" },
  heroTitle: { fontSize: 20, fontWeight: "800", color: "#002970" },
  heroSub: { fontSize: 14, color: "#475569", lineHeight: 20 },
  infoBanner: { backgroundColor: "#EFF6FF", padding: 10, borderRadius: 10, gap: 4 },
  infoBannerText: { fontSize: 12, fontWeight: "700", color: "#1E3A8A" },
  simTag: { fontSize: 10, fontWeight: "800", color: "#B91C1C" },
  primaryBtn: { backgroundColor: "#002970", paddingVertical: 13, borderRadius: 12, alignItems: "center" },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  secondaryBtn: { backgroundColor: "#EFF6FF", paddingVertical: 11, borderRadius: 12, alignItems: "center", borderWidth: 1, borderColor: "#BFDBFE" },
  secondaryBtnText: { color: "#002970", fontWeight: "700", fontSize: 13 },
  cardTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  muted: { fontSize: 12, color: "#64748B", lineHeight: 17 },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 8 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F8FAFC", padding: 10, borderRadius: 10 },
  checkText: { fontSize: 13, color: "#1E293B", flex: 1 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  kpiBox: { width: "48%", backgroundColor: "#F8FAFC", padding: 10, borderRadius: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  kpiLabel: { fontSize: 11, color: "#64748B", fontWeight: "600" },
  kpiVal: { fontSize: 18, fontWeight: "800", color: "#002970", marginTop: 2 },
  kpiSub: { fontSize: 11, color: "#475569", marginTop: 2 },
  subHead: { fontSize: 13, fontWeight: "700", color: "#0F172A", marginTop: 4 },
  loanRow: { backgroundColor: "#F8FAFC", padding: 10, borderRadius: 10 },
  loanName: { fontSize: 13, fontWeight: "700", color: "#0F172A" },
  loanMeta: { fontSize: 12, color: "#475569", marginTop: 2 },
  findingBox: { padding: 10, borderRadius: 12, borderWidth: 1, gap: 4 },
  findingHigh: { backgroundColor: "#FEF2F2", borderColor: "#FCA5A5" },
  findingWarn: { backgroundColor: "#FFFBEB", borderColor: "#FCD34D" },
  findingInfo: { backgroundColor: "#EFF6FF", borderColor: "#93C5FD" },
  findingTitle: { fontSize: 13, fontWeight: "800", color: "#0F172A", flex: 1 },
  findingText: { fontSize: 12, color: "#1E293B", lineHeight: 17 },
  findingEvidence: { fontSize: 11, color: "#475569" },
  inputLabel: { fontSize: 12, fontWeight: "700", color: "#334155" },
  input: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: "#0F172A", backgroundColor: "#FFFFFF" },
  controlsRow: { flexDirection: "row", gap: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  toggleChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: "#F1F5F9" },
  toggleChipActive: { backgroundColor: "#002970" },
  toggleText: { fontSize: 12, fontWeight: "700", color: "#334155" },
  toggleTextActive: { color: "#FFFFFF" },
  chartBox: { backgroundColor: "#F8FAFC", borderRadius: 12, padding: 12, gap: 8, borderWidth: 1, borderColor: "#E2E8F0" },
  chartTitle: { fontSize: 12, fontWeight: "700", color: "#0F172A" },
  chartRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", height: 112 },
  barCol: { alignItems: "center", flex: 1, gap: 3 },
  barVal: { fontSize: 9, fontWeight: "700" },
  barTrack: { height: 76, width: 18, justifyContent: "flex-end", backgroundColor: "#E2E8F0", borderRadius: 6, overflow: "hidden" },
  barFill: { width: "100%", borderRadius: 6 },
  barMonth: { fontSize: 10, fontWeight: "700", color: "#475569" },
  cmpRow: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#F1F5F9", paddingVertical: 6 },
  cmpMetric: { flex: 1.3, fontSize: 11, fontWeight: "700", color: "#334155" },
  cmpVal: { flex: 1, fontSize: 11, fontWeight: "600", color: "#0F172A", textAlign: "right" },
  consolNote: { fontSize: 11, color: "#B45309", fontWeight: "600" },
  quickPill: { backgroundColor: "#EEF2FF", paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12 },
  quickPillText: { fontSize: 11, fontWeight: "600", color: "#002970" },
  answerText: { fontSize: 13, color: "#0F172A", lineHeight: 19 },
  bulletText: { fontSize: 12, color: "#1E293B", lineHeight: 18 },
});
