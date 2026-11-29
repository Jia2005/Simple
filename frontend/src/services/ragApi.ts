import { apiRequest, getApiBaseUrl } from "./api";

export interface RagSourceCard {
  category: "CUSTOMER_OFFER" | "RBI_REGULATORY" | "PAYTM_PLATFORM" | "LENDER_POLICY";
  card_title: string;
  subtitle: string;
  source_name: string;
  document_id: string;
  page_number: number;
  section: string;
  organisation: string;
  effective_date: string;
  document_version: string;
  is_synthetic: boolean;
  pdf_url: string;
  excerpt: string;
}

export interface RagCitation {
  document_id: string;
  source_name: string;
  page_number: number;
  section: string;
  organisation?: string;
}

export interface AuditCheckFinding {
  check_id: string;
  severity: "information" | "review" | "warning" | "potential_regulatory_mismatch";
  status: string;
  finding: string;
  applicability_conditions: string[];
  evidence: Array<{ source_name: string; page_number: number; section: string }>;
  explanation: string;
}

export interface OfferAuditResponse {
  disclaimer: string;
  offer_id: string;
  lender_name: string;
  overall_status: string;
  flagged_count: number;
  checks: AuditCheckFinding[];
}

export interface RagQueryResponse {
  query: string;
  resolved_query: string;
  answer: string;
  evidence_status: "sufficient" | "partial" | "insufficient" | "conflicting";
  source_cards: RagSourceCard[];
  citations: RagCitation[];
  audit_findings?: OfferAuditResponse | null;
  simulation?: {
    disclaimer: string;
    scenario_type: string;
    explanation: string;
  } | null;
  tools_used?: string[];
  latency_ms: number;
}

export async function queryFinPathRag(params: {
  query: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  selected_offer_id?: string | null;
  customer_session_id?: string | null;
}): Promise<RagQueryResponse> {
  return apiRequest<RagQueryResponse>("/rag/query", {
    method: "POST",
    body: JSON.stringify({
      query: params.query,
      history: params.history ?? [],
      selected_offer_id: params.selected_offer_id ?? null,
      customer_session_id: params.customer_session_id ?? "demo_session_rahul",
      mode: "hybrid",
      top_k: 5,
    }),
  });
}

export async function auditDemoOffer(offerId: string): Promise<OfferAuditResponse> {
  return apiRequest<OfferAuditResponse>(`/offers/demo/${offerId}/audit`, {
    method: "POST",
  });
}

export function getDocumentPdfUrl(documentId: string, pageNumber = 1): string {
  const base = getApiBaseUrl() || "http://localhost:8000";
  return `${base}/rag/documents/${encodeURIComponent(documentId)}/pdf#page=${pageNumber}`;
}
