import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { AlertTriangle, BookOpen, Building2, FileCheck2, Landmark, ShieldAlert } from "lucide-react-native";
import type { OfferAuditResponse, RagCitation, RagSourceCard } from "@/services/ragApi";

interface Props {
  sourceCards?: RagSourceCard[];
  citations?: RagCitation[];
  auditFindings?: OfferAuditResponse | null;
  evidenceStatus?: string;
}

const CATEGORY_COLORS: Record<string, { bg: string; border: string; badge: string }> = {
  CUSTOMER_OFFER: { bg: "#EFF6FF", border: "#93C5FD", badge: "#1D4ED8" },
  RBI_REGULATORY: { bg: "#F0FDF4", border: "#86EFAC", badge: "#15803D" },
  PAYTM_PLATFORM: { bg: "#F5F3FF", border: "#C4B5FD", badge: "#6D28D9" },
  LENDER_POLICY: { bg: "#FFFBEB", border: "#FCD34D", badge: "#B45309" },
};

function openCitationPdf(documentId: string, pageNumber: number, title: string) {
  router.push({
    pathname: "/pdf-viewer",
    params: {
      documentId,
      page: String(pageNumber || 1),
      title,
    },
  });
}

export function RagLayeredAnswerCards({
  sourceCards = [],
  citations = [],
  auditFindings,
  evidenceStatus,
}: Props) {
  if (!sourceCards.length && !citations.length && !auditFindings) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      {evidenceStatus ? (
        <View style={styles.statusRow}>
          <Text style={styles.statusText}>Evidence status: {evidenceStatus.toUpperCase()}</Text>
        </View>
      ) : null}

      {auditFindings ? (
        <View style={styles.auditBox}>
          <View style={styles.auditHeader}>
            <ShieldAlert size={16} color="#B91C1C" />
            <Text style={styles.auditTitle}>
              Offer Auditor — {auditFindings.lender_name} ({auditFindings.overall_status})
            </Text>
          </View>
          <Text style={styles.auditDisclaimer}>{auditFindings.disclaimer}</Text>
          {auditFindings.checks
            .filter((c) => c.severity !== "information")
            .map((chk) => (
              <View key={chk.check_id} style={styles.auditItem}>
                <View style={styles.auditBadgeRow}>
                  <AlertTriangle size={13} color="#B45309" />
                  <Text style={styles.auditCheckId}>
                    {chk.check_id} [{chk.severity.toUpperCase()}]
                  </Text>
                </View>
                <Text style={styles.auditExpl}>{chk.explanation}</Text>
              </View>
            ))}
        </View>
      ) : null}

      {sourceCards.map((card, idx) => {
        const palette = CATEGORY_COLORS[card.category] || CATEGORY_COLORS.PAYTM_PLATFORM;
        return (
          <Pressable
            key={`${card.category}_${idx}`}
            onPress={() => openCitationPdf(card.document_id, card.page_number, card.source_name)}
            style={[styles.card, { backgroundColor: palette.bg, borderColor: palette.border }]}
          >
            <View style={styles.cardHead}>
              {card.category === "CUSTOMER_OFFER" && <FileCheck2 size={15} color={palette.badge} />}
              {card.category === "RBI_REGULATORY" && <Landmark size={15} color={palette.badge} />}
              {card.category === "PAYTM_PLATFORM" && <BookOpen size={15} color={palette.badge} />}
              {card.category === "LENDER_POLICY" && <Building2 size={15} color={palette.badge} />}
              <Text style={[styles.cardTitle, { color: palette.badge }]}>{card.card_title}</Text>
            </View>
            <Text style={styles.cardExcerpt} numberOfLines={4}>
              {card.excerpt}
            </Text>
            <Text style={[styles.cardLink, { color: palette.badge }]}>
              Tap to open: {card.source_name} — Page {card.page_number} ({card.section})
            </Text>
          </Pressable>
        );
      })}

      {!sourceCards.length && citations.length > 0 ? (
        <View style={styles.citeWrap}>
          {citations.slice(0, 3).map((c, i) => (
            <Pressable
              key={`${c.document_id}_${i}`}
              onPress={() => openCitationPdf(c.document_id, c.page_number, c.source_name)}
              style={styles.citePill}
            >
              <Text style={styles.citePillText}>
                {c.source_name} · p.{c.page_number}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, gap: 8 },
  statusRow: { alignSelf: "flex-start", backgroundColor: "#E2E8F0", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: "700", color: "#334155" },
  auditBox: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FCA5A5",
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 6,
  },
  auditHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  auditTitle: { fontSize: 12, fontWeight: "700", color: "#991B1B", flex: 1 },
  auditDisclaimer: { fontSize: 10, fontWeight: "700", color: "#B91C1C" },
  auditItem: { backgroundColor: "#FFFFFF", borderRadius: 8, padding: 8, gap: 3 },
  auditBadgeRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  auditCheckId: { fontSize: 11, fontWeight: "700", color: "#92400E" },
  auditExpl: { fontSize: 12, color: "#1E293B", lineHeight: 16 },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardTitle: { fontSize: 11, fontWeight: "800", letterSpacing: 0.4 },
  cardExcerpt: { fontSize: 12, color: "#1E293B", lineHeight: 17 },
  cardLink: { fontSize: 11, fontWeight: "700", marginTop: 2 },
  citeWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  citePill: { backgroundColor: "#EEF2FF", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  citePillText: { fontSize: 11, fontWeight: "600", color: "#1D4ED8" },
});
