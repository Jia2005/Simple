import React, { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { AlertTriangle, CheckCircle2, ShieldCheck } from "lucide-react-native";
import {
  getLoanMitraAssessment,
  grantLoanMitraConsent,
  simulateLoanMitra,
  type LoanMitraAssessment,
} from "@/services/loanMitraApi";

interface Props {
  customerId: string;
  customerName: string;
  onQuickPrompt?: (text: string) => void;
}

function fmtInr(val?: number | null) {
  if (val === null || val === undefined) return "—";
  const sign = val < 0 ? "-" : "";
  return `${sign}₹${Math.abs(Math.round(val)).toLocaleString("en-IN")}`;
}

export function LoanMitraChatCard({ customerId, customerName, onQuickPrompt }: Props) {
  const [assessment, setAssessment] = useState<LoanMitraAssessment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [incomeDrop, setIncomeDrop] = useState(0);
  const [extraExp, setExtraExp] = useState(0);

  const runHealthCheck = async () => {
    setLoading(true);
    setError("");
    try {
      await grantLoanMitraConsent(customerId, "customer");
      const res = await getLoanMitraAssessment(customerId);
      setAssessment(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Backend error (${err.message}). Make sure uvicorn is running on port 8000.`
          : "Could not reach LoanMitra backend."
      );
    } finally {
      setLoading(false);
    }
  };

  const applyStress = async (drop: number, exp: number) => {
    setIncomeDrop(drop);
    setExtraExp(exp);
    setLoading(true);
    try {
      const res = await simulateLoanMitra({
        customer_id: customerId,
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

  if (!assessment) {
    return (
      <View style={styles.card}>
        <View style={styles.rowGap}>
          <ShieldCheck size={18} color="#002970" />
          <Text style={styles.title}>LoanMitra Financial Health Check ({customerName})</Text>
        </View>
        <Text style={styles.sub}>
          Before taking another personal loan, check your existing EMIs, income variability, and monthly cash flow.
        </Text>
        <Text style={styles.simTag}>SIMULATED CONSENT · NOT LIVE CIBIL / AA</Text>
        {["Credit Bureau Report", "Account Aggregator (6-mo Txns)", "Existing Lender Statements"].map((s) => (
          <View key={s} style={styles.checkRow}>
            <CheckCircle2 size={14} color="#059669" />
            <Text style={styles.checkTxt}>{s}</Text>
          </View>
        ))}
        {Boolean(error) && <Text style={styles.errTxt}>{error}</Text>}
        <Pressable onPress={() => void runHealthCheck()} disabled={loading} style={styles.primaryBtn}>
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryBtnTxt}>Grant Simulated Consent & Run Health Check</Text>
          )}
        </Pressable>
      </View>
    );
  }

  const p = assessment.profile;
  const sb = assessment.simulation.strategies.additional_loan;
  const sc = assessment.simulation.strategies.consolidation;
  const rows = sb.monthly_replay || [];
  const maxAbs = Math.max(1000, ...rows.map((r) => Math.abs(r.cash_remaining)));

  return (
    <View style={styles.card}>
      <Text style={styles.simTag}>{assessment.disclaimer}</Text>
      <Text style={styles.title}>{p.name}’s Financial Health & Debt Assessment</Text>

      <View style={styles.kpiRow}>
        <View style={styles.kpi}>
          <Text style={styles.kpiLbl}>Avg Income</Text>
          <Text style={styles.kpiVal}>{fmtInr(p.average_monthly_income)}</Text>
          <Text style={styles.kpiSub}>Low: {fmtInr(p.lowest_observed_monthly_income)}</Text>
        </View>
        <View style={styles.kpi}>
          <Text style={styles.kpiLbl}>Existing EMI</Text>
          <Text style={styles.kpiVal}>{fmtInr(p.total_monthly_emi)}/mo</Text>
          <Text style={styles.kpiSub}>{p.active_loans_count} loan(s)</Text>
        </View>
        <View style={styles.kpi}>
          <Text style={styles.kpiLbl}>Avg Free Cash</Text>
          <Text style={styles.kpiVal}>{fmtInr(p.monthly_available_cash_flow)}</Text>
          <Text style={styles.kpiSub}>Var: {p.income_variability_pct}%</Text>
        </View>
      </View>

      {assessment.findings.slice(0, 2).map((f) => (
        <View key={f.finding_id} style={styles.findingBox}>
          <View style={styles.rowGap}>
            <AlertTriangle size={14} color="#B91C1C" />
            <Text style={styles.findingTitle}>{f.title}</Text>
          </View>
          <Text style={styles.findingTxt}>{f.explanation}</Text>
        </View>
      ))}

      {/* Stress Test Toggles */}
      <Text style={styles.secLbl}>6-Month Stress Test (+New Loan EMI {fmtInr(sb.additional_emi)}/mo)</Text>
      <View style={styles.chipRow}>
        {[0, 10, 20, 30].map((d) => (
          <Pressable
            key={d}
            onPress={() => void applyStress(d, extraExp)}
            style={[styles.chip, incomeDrop === d && styles.chipActive]}
          >
            <Text style={[styles.chipTxt, incomeDrop === d && styles.chipTxtActive]}>
              {d === 0 ? "Normal" : `-${d}% Inc`}
            </Text>
          </Pressable>
        ))}
        {[0, 5000].map((e) => (
          <Pressable
            key={`e${e}`}
            onPress={() => void applyStress(incomeDrop, e)}
            style={[styles.chip, extraExp === e && e > 0 && styles.chipActive]}
          >
            <Text style={[styles.chipTxt, extraExp === e && e > 0 && styles.chipTxtActive]}>
              {e === 0 ? "No Extra" : `+₹5k Exp`}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.chartRow}>
        {rows.map((r) => {
          const h = Math.max(10, Math.round((Math.abs(r.cash_remaining) / maxAbs) * 52));
          return (
            <View key={r.month} style={styles.barCol}>
              <Text style={[styles.barVal, { color: r.is_deficit ? "#B91C1C" : "#0F172A" }]}>
                {fmtInr(r.cash_remaining)}
              </Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { height: h, backgroundColor: r.is_deficit ? "#DC2626" : "#00BAF2" }]} />
              </View>
              <Text style={styles.barMonth}>{r.month.slice(0, 3)}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.cmpBox}>
        <Text style={styles.cmpLine}>
          • Strategy B (+New Loan): Combined EMI {fmtInr(sb.monthly_emi)}/mo · {sb.historical_deficit_months} deficit month(s) (Worst: {fmtInr(sb.worst_monthly_deficit)})
        </Text>
        <Text style={styles.cmpLine}>
          • Strategy C (Hypothetical Consolidation): EMI {fmtInr(sc.monthly_emi)}/mo · Total {fmtInr(sc.total_future_repayments)} (Lower EMI ≠ lower cost)
        </Text>
      </View>

      <View style={styles.chipRow}>
        <Pressable onPress={() => onQuickPrompt?.("Isme kuch catch hai kya?")} style={styles.actionPill}>
          <Text style={styles.actionPillTxt}>Check KFS Catches</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/loanmitra/partner")} style={styles.actionPill}>
          <Text style={styles.actionPillTxt}>Partner View</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push({ pathname: "/loanmitra" as never, params: { customerId } })}
          style={styles.actionPill}
        >
          <Text style={styles.actionPillTxt}>Full Simulator</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 8, backgroundColor: "#F8FAFC", borderRadius: 14, padding: 12, borderWidth: 1, borderColor: "#BFDBFE", gap: 8 },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: 13, fontWeight: "800", color: "#002970", flex: 1 },
  sub: { fontSize: 12, color: "#334155", lineHeight: 17 },
  simTag: { fontSize: 9.5, fontWeight: "800", color: "#B91C1C" },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  checkTxt: { fontSize: 11.5, color: "#1E293B" },
  errTxt: { fontSize: 11, fontWeight: "700", color: "#B91C1C" },
  primaryBtn: { backgroundColor: "#002970", paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  primaryBtnTxt: { color: "#FFFFFF", fontWeight: "700", fontSize: 12.5 },
  kpiRow: { flexDirection: "row", gap: 6 },
  kpi: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 10, padding: 8, borderWidth: 1, borderColor: "#E2E8F0" },
  kpiLbl: { fontSize: 10, color: "#64748B", fontWeight: "600" },
  kpiVal: { fontSize: 13, fontWeight: "800", color: "#002970", marginTop: 2 },
  kpiSub: { fontSize: 9.5, color: "#475569" },
  findingBox: { backgroundColor: "#FEF2F2", borderRadius: 10, padding: 8, borderWidth: 1, borderColor: "#FCA5A5", gap: 3 },
  findingTitle: { fontSize: 11.5, fontWeight: "800", color: "#991B1B", flex: 1 },
  findingTxt: { fontSize: 11, color: "#1E293B", lineHeight: 15 },
  secLbl: { fontSize: 11, fontWeight: "700", color: "#0F172A" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  chip: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, backgroundColor: "#E2E8F0" },
  chipActive: { backgroundColor: "#002970" },
  chipTxt: { fontSize: 10.5, fontWeight: "700", color: "#334155" },
  chipTxtActive: { color: "#FFFFFF" },
  chartRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", height: 84, backgroundColor: "#FFFFFF", padding: 6, borderRadius: 10 },
  barCol: { alignItems: "center", flex: 1, gap: 2 },
  barVal: { fontSize: 8.5, fontWeight: "700" },
  barTrack: { height: 52, width: 14, justifyContent: "flex-end", backgroundColor: "#E2E8F0", borderRadius: 4, overflow: "hidden" },
  barFill: { width: "100%", borderRadius: 4 },
  barMonth: { fontSize: 9, fontWeight: "700", color: "#475569" },
  cmpBox: { backgroundColor: "#EFF6FF", borderRadius: 8, padding: 8, gap: 3 },
  cmpLine: { fontSize: 11, color: "#1E3A8A", lineHeight: 15 },
  actionPill: { backgroundColor: "#00BAF2", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8 },
  actionPillTxt: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
});
