import React, { useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, ChevronLeft, ChevronRight, ExternalLink, FileText } from "lucide-react-native";
import { getDocumentPdfUrl } from "@/services/ragApi";

export default function PdfViewerScreen() {
  const params = useLocalSearchParams<{
    documentId?: string;
    page?: string;
    title?: string;
  }>();

  const documentId = String(params.documentId || "doc_paytm_pl_faqs");
  const initialPage = Math.max(1, Number(params.page || 1) || 1);
  const title = String(params.title || documentId);
  const [page, setPage] = useState<number>(initialPage);

  const pdfUrl = getDocumentPdfUrl(documentId, page);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color="#0F172A" />
        </Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle}>Page {page}</Text>
        </View>
        <Pressable onPress={() => Linking.openURL(pdfUrl)} style={styles.iconBtn}>
          <ExternalLink size={18} color="#002970" />
        </Pressable>
      </View>

      <View style={styles.pager}>
        <Pressable
          onPress={() => setPage((p) => Math.max(1, p - 1))}
          style={styles.pageBtn}
        >
          <ChevronLeft size={16} color="#002970" />
          <Text style={styles.pageBtnText}>Prev</Text>
        </Pressable>
        <Text style={styles.pageLabel}>Page {page}</Text>
        <Pressable onPress={() => setPage((p) => p + 1)} style={styles.pageBtn}>
          <Text style={styles.pageBtnText}>Next</Text>
          <ChevronRight size={16} color="#002970" />
        </Pressable>
      </View>

      {Platform.OS === "web" ? (
        <View style={styles.webFrameWrap}>
          <iframe
            key={pdfUrl}
            src={pdfUrl}
            title={title}
            style={{ width: "100%", height: "100%", border: "none" }}
          />
        </View>
      ) : (
        <View style={styles.nativeFallback}>
          <FileText size={44} color="#002970" />
          <Text style={styles.nativeTitle}>{title}</Text>
          <Text style={styles.nativeSub}>Target page: {page}</Text>
          <Pressable onPress={() => Linking.openURL(pdfUrl)} style={styles.openBtn}>
            <Text style={styles.openBtnText}>Open PDF at Page {page}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    gap: 10,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
  },
  titleWrap: { flex: 1 },
  title: { fontSize: 15, fontWeight: "700", color: "#0F172A" },
  subtitle: { fontSize: 12, color: "#64748B", marginTop: 2 },
  pager: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#EEF2FF",
  },
  pageBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },
  pageBtnText: { fontSize: 12, fontWeight: "600", color: "#002970" },
  pageLabel: { fontSize: 13, fontWeight: "700", color: "#0F172A" },
  webFrameWrap: { flex: 1 },
  nativeFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  nativeTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A", textAlign: "center" },
  nativeSub: { fontSize: 13, color: "#475569" },
  openBtn: {
    marginTop: 8,
    backgroundColor: "#002970",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  openBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
});
