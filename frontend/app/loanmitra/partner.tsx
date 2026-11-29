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
import { router } from "expo-router";
import { ArrowLeft, Share2, ShieldAlert, UserCheck } from "lucide-react-native";
import {
  getLoanMitraAssessment,
  getPartnerDashboard,
  grantLoanMitraConsent,
  sharePartnerAssessment,
  updateLoanMitraContext,
  type LoanMitraAssessment,
} from "@/services/loanMitraApi";

export default function LoanMitraPartnerScreen() {
  const [dashboard, setDashboard] = useState<Awaited<ReturnType<typeof getPartnerDashboard>> | null>(null);
  const [selectedId, setSelectedId] = useState<string>("cust_imran");
  const [assessment, setAssessment] = useState<LoanMitraAssessment | null>(null);
  const [notes, setNotes] = useState<string>("Discussed variable-income deficit risk in low months.");
  const [cashClarification, setCashClarification] = useState<string>("0");
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const refreshDashboard = useCallback(async () => {
    const res = await getPartnerDashboard();
    setDashboard(res);
  }, []);

  useEffect(() => {
    void refreshDashboard();
  }, [refreshDashboard]);

  const openCustomerCase = async (cid: string) => {
    setSelectedId(cid);
    setLoading(true);
    setStatusMsg("");
    try {
      await grantLoanMitraConsent(cid, "partner");
      const a = await getLoanMitraAssessment(cid);
      setAssessment(a);
      setCashClarification(String(a.profile.documented_vs_self_reported.self_reported_cash_income || 0));
      await refreshDashboard();
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateClarification = async () => {
    setLoading(true);
    try {
      await updateLoanMitraContext({
        customer_id: selectedId,
        self_reported_cash_income: Number(cashClarification) || 0,
      });
      await openCustomerCase(selectedId);
      setStatusMsg("Updated self-reported income note (marked unverified).");
    } finally {
      setLoading(false);
    }
  };

  const handleShareWithCustomer = async () => {
    setLoading(true);
    try {
      await sharePartnerAssessment(selectedId, notes, "en");
      await refreshDashboard();
      setStatusMsg("Shared assessment to customer session.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color="#002970" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>LoanMitra Partner</Text>
          <Text style={styles.sub}>Authorised Dealer Assisted Intelligence</Text>
        </View>
        <Pressable onPress={() => router.push({ pathname: "/loanmitra" as never, params: { customerId: selectedId } })} style={styles.custBtn}>
          <Text style={styles.custBtnText}>Customer View</Text>
        </Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        <View style={styles.guardBanner}>
          <ShieldAlert size={15} color="#991B1B" />
          <Text style={styles.guardText}>
            Dealer Guardrails: Cannot approve/reject loans, modify verified lender records, or fabricate income.
          </Text>
        </View>

        {dashboard && (
          <View style={styles.metricsGrid}>
            {[
              ["Assessed", dashboard.metrics.customers_assessed],
              ["Clarification", dashboard.metrics.cases_requiring_clarification],
              ["Pressure", dashboard.metrics.customers_facing_repayment_pressure],
              ["Completed", dashboard.metrics.assessments_completed],
            ].map(([lbl, val]) => (
              <View key={String(lbl)} style={styles.metricCard}>
                <Text style={styles.metricVal}>{val}</Text>
                <Text style={styles.metricLbl}>{lbl}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Assigned Demo Cases</Text>
          {dashboard?.cases.map((c) => (
            <Pressable
              key={c.customer_id}
              onPress={() => void openCustomerCase(c.customer_id)}
              style={[styles.caseRow, selectedId === c.customer_id && styles.caseRowActive]}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.caseName}>{c.name} — {c.occupation}</Text>
                <Text style={styles.caseMeta}>
                  Avg ₹{Math.round(c.average_monthly_income).toLocaleString("en-IN")}/mo · EMI ₹{Math.round(c.total_monthly_emi).toLocaleString("en-IN")} · {c.findings_count} findings
                </Text>
              </View>
              <UserCheck size={18} color={c.consent_granted ? "#059669" : "#64748B"} />
            </Pressable>
          ))}
        </View>

        {loading && <ActivityIndicator size="small" color="#002970" />}

        {assessment && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Shared Assessment: {assessment.profile.name}</Text>
            <Text style={styles.caseMeta}>
              Avg Income: ₹{Math.round(assessment.profile.average_monthly_income).toLocaleString("en-IN")} | Lowest: ₹{Math.round(assessment.profile.lowest_observed_monthly_income).toLocaleString("en-IN")} | Strategy B Deficit Months: {assessment.simulation.strategies.additional_loan.historical_deficit_months}/6
            </Text>
            {assessment.findings.map((f) => (
              <View key={f.finding_id} style={styles.findingItem}>
                <Text style={styles.findingTitle}>{f.title} ({f.severity})</Text>
                <Text style={styles.findingBody}>{f.explanation}</Text>
              </View>
            ))}

            <Text style={styles.label}>Assist with Self-Reported Cash Income (₹/mo, unverified)</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput value={cashClarification} onChangeText={setCashClarification} keyboardType="numeric" style={[styles.input, { flex: 1 }]} />
              <Pressable onPress={() => void handleUpdateClarification()} style={styles.smallBtn}>
                <Text style={styles.smallBtnText}>Save</Text>
              </Pressable>
            </View>

            <Text style={styles.label}>Partner Explanation Notes</Text>
            <TextInput value={notes} onChangeText={setNotes} style={styles.input} />

            <Pressable onPress={() => void handleShareWithCustomer()} style={styles.primaryBtn}>
              <Share2 size={15} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Share Assessment with Customer</Text>
            </Pressable>
            {Boolean(statusMsg) && <Text style={styles.statusOk}>{statusMsg}</Text>}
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
  title: { fontSize: 17, fontWeight: "800", color: "#002970" },
  sub: { fontSize: 11, color: "#475569" },
  custBtn: { backgroundColor: "#EEF2FF", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
  custBtnText: { color: "#002970", fontSize: 12, fontWeight: "700" },
  guardBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FEF2F2", padding: 10, borderRadius: 10, borderWidth: 1, borderColor: "#FCA5A5" },
  guardText: { fontSize: 11, fontWeight: "600", color: "#991B1B", flex: 1 },
  metricsGrid: { flexDirection: "row", gap: 8 },
  metricCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 10, alignItems: "center", borderWidth: 1, borderColor: "#E2E8F0" },
  metricVal: { fontSize: 18, fontWeight: "800", color: "#002970" },
  metricLbl: { fontSize: 10, fontWeight: "600", color: "#64748B" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, gap: 10, borderWidth: 1, borderColor: "#E2E8F0" },
  cardTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  caseRow: { flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 10, backgroundColor: "#F8FAFC", borderWidth: 1, borderColor: "#E2E8F0" },
  caseRowActive: { borderColor: "#002970", backgroundColor: "#EFF6FF" },
  caseName: { fontSize: 13, fontWeight: "700", color: "#0F172A" },
  caseMeta: { fontSize: 11, color: "#475569", marginTop: 2 },
  findingItem: { backgroundColor: "#FFFBEB", padding: 8, borderRadius: 8 },
  findingTitle: { fontSize: 12, fontWeight: "700", color: "#92400E" },
  findingBody: { fontSize: 12, color: "#1E293B", marginTop: 2 },
  label: { fontSize: 12, fontWeight: "700", color: "#334155" },
  input: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: "#0F172A" },
  smallBtn: { backgroundColor: "#002970", paddingHorizontal: 14, borderRadius: 10, justifyContent: "center" },
  smallBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 12 },
  primaryBtn: { flexDirection: "row", gap: 6, backgroundColor: "#002970", paddingVertical: 12, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  statusOk: { fontSize: 12, fontWeight: "700", color: "#059669" },
});
