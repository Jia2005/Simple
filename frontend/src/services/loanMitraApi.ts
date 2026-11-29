import { apiRequest } from "./api";

export interface DemoCustomerSummary {
  customer_id: string;
  name: string;
  occupation: string;
  income_pattern: string;
  requested_loan_amount: number;
  requested_tenure_months: number;
  default_reason: string;
  consent_granted: boolean;
}

export interface MonthlyReplayRow {
  month: string;
  income: number;
  essential_expenses: number;
  emi_obligations: number;
  unexpected_expense: number;
  cash_remaining: number;
  is_deficit: boolean;
}

export interface StrategyResult {
  strategy_id: string;
  label: string;
  additional_emi?: number;
  monthly_emi: number;
  remaining_monthly_balance: number;
  additional_cash_received: number;
  total_future_repayments?: number;
  repayment_duration_months?: number;
  upfront_charges?: number;
  apr_pct?: number | null;
  historical_deficit_months?: number;
  worst_monthly_deficit?: number;
  monthly_replay?: MonthlyReplayRow[];
  limitation?: string;
  is_hypothetical?: boolean;
  note?: string;
  recommended_steps?: string[];
}

export interface DebtFinding {
  finding_id: string;
  severity: "high" | "warning" | "info";
  title: string;
  supporting_evidence: string;
  explanation: string;
  missing_information: string;
  suggested_next_step: string;
}

export interface LoanMitraAssessment {
  brand: string;
  disclaimer: string;
  customer_id: string;
  context: {
    reason: string;
    expecting_income_drop: boolean;
    upcoming_expenses: number;
    self_reported_cash_income: number;
    difficulty_type: string;
  };
  profile: {
    name: string;
    occupation: string;
    income_pattern: string;
    active_loans_count: number;
    active_loans: Array<{
      loan_id: string;
      lender_name: string;
      loan_type: string;
      statement_principal: number;
      closure_quotation: number;
      remaining_tenure_months: number;
      emi: number;
      originated_via_paytm: boolean;
    }>;
    total_outstanding_debt: number;
    total_closure_quotation: number;
    total_monthly_emi: number;
    monthly_income_history: Array<{ month: string; documented_income: number }>;
    average_monthly_income: number;
    median_monthly_income: number;
    lowest_observed_monthly_income: number;
    income_variability_pct: number;
    essential_monthly_expenses: number;
    monthly_available_cash_flow: number;
    emi_to_income_ratio_pct: number;
    documented_vs_self_reported: {
      documented_avg_monthly_income: number;
      self_reported_cash_income: number;
      self_reported_verified: boolean;
    };
    evidence_quality: string;
  };
  simulation: {
    disclaimer: string;
    stress_parameters: {
      new_loan_amount: number;
      new_tenure_months: number;
      income_drop_pct: number;
      unexpected_expense: number;
    };
    strategies: {
      continue_existing: StrategyResult;
      additional_loan: StrategyResult;
      consolidation: StrategyResult;
      lender_assistance: StrategyResult;
    };
  };
  findings: DebtFinding[];
  shared_with_customer: boolean;
  partner_notes: string;
}

export function getDemoCustomers() {
  return apiRequest<{ customers: DemoCustomerSummary[]; disclaimer: string }>("/loanmitra/customers/demo");
}

export function grantLoanMitraConsent(customer_id: string, initiated_by: "customer" | "partner" = "customer") {
  return apiRequest("/loanmitra/consent", {
    method: "POST",
    body: JSON.stringify({ customer_id, initiated_by }),
  });
}

export function getLoanMitraAssessment(customer_id: string) {
  return apiRequest<LoanMitraAssessment>(`/loanmitra/assessment/${customer_id}`);
}

export function simulateLoanMitra(params: {
  customer_id: string;
  new_loan_amount?: number;
  new_tenure_months?: number;
  income_drop_pct?: number;
  unexpected_expense?: number;
}) {
  return apiRequest<{
    profile: LoanMitraAssessment["profile"];
    simulation: LoanMitraAssessment["simulation"];
    findings: DebtFinding[];
  }>("/loanmitra/simulate", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export function updateLoanMitraContext(params: {
  customer_id: string;
  reason?: string;
  expecting_income_drop?: boolean;
  upcoming_expenses?: number;
  self_reported_cash_income?: number;
  difficulty_type?: "temporary" | "recurring";
}) {
  return apiRequest("/loanmitra/context", {
    method: "POST",
    body: JSON.stringify(params),
  });
}

export function getLoanMitraActionPlan(customer_id: string) {
  return apiRequest<{
    customer_name: string;
    key_findings: DebtFinding[];
    strategy_trade_offs: string[];
    unresolved_questions: string[];
    actionable_next_steps: string[];
    customer_controlled_notice: string;
    shared_by_partner: boolean;
    partner_notes: string;
  }>(`/loanmitra/action-plan/${customer_id}`);
}

export function getPartnerDashboard() {
  return apiRequest<{
    brand: string;
    disclaimer: string;
    metrics: {
      customers_assigned: number;
      customers_assessed: number;
      cases_requiring_clarification: number;
      customers_facing_repayment_pressure: number;
      assessments_completed: number;
    };
    cases: Array<{
      customer_id: string;
      name: string;
      occupation: string;
      income_pattern: string;
      requested_loan_amount: number;
      consent_granted: boolean;
      assessment_completed: boolean;
      shared_with_customer: boolean;
      has_repayment_pressure: boolean;
      needs_clarification: boolean;
      average_monthly_income: number;
      total_monthly_emi: number;
      findings_count: number;
    }>;
  }>("/loanmitra/partner/customers");
}

export function sharePartnerAssessment(customer_id: string, partner_notes: string, preferred_language = "en") {
  return apiRequest("/loanmitra/partner/share-assessment", {
    method: "POST",
    body: JSON.stringify({ customer_id, partner_notes, preferred_language }),
  });
}

export interface DynamicComponentItem {
  type: string;
  data: Record<string, any>;
}

export interface LoanMitraChatResponse {
  conversation_id: string;
  customer_id: string;
  intent: string;
  journey_stage: string;
  message: string;
  components: DynamicComponentItem[];
  citations: Array<{ document_id: string; source_name: string; page_number: number; section: string }>;
  available_actions: Array<{ id: string; label: string }>;
  debug?: {
    routed_intent: string;
    tools_invoked: string[];
    retrieved_doc_ids: string[];
    chunk_count: number;
    citation_count: number;
    used_llm: boolean;
    used_fallback: boolean;
  };
}

export function sendLoanMitraChat(params: {
  conversation_id?: string;
  customer_id: string;
  message: string;
  action_id?: string | null;
  selected_offer_id?: string | null;
  sim_overrides?: Record<string, any> | null;
}) {
  return apiRequest<LoanMitraChatResponse>("/loanmitra/chat", {
    method: "POST",
    body: JSON.stringify({
      conversation_id: params.conversation_id || `conv_${params.customer_id}`,
      customer_id: params.customer_id,
      message: params.message,
      action_id: params.action_id ?? null,
      selected_offer_id: params.selected_offer_id ?? null,
      sim_overrides: params.sim_overrides ?? null,
      use_llm: true,
    }),
  });
}

export function deleteLoanMitraConversation(conversationId: string) {
  return apiRequest<{ conversation_id: string; deleted: boolean }>(
    `/loanmitra/chat/${encodeURIComponent(conversationId)}`,
    { method: "DELETE" }
  );
}
