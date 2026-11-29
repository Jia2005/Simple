import { Platform } from 'react-native';
import { File as ExpoFile } from 'expo-file-system';
import type { AppLanguage } from '@/i18n';
import { apiRequest, getApiBaseUrl } from './api';

async function appendFileToFormData(
  form: FormData,
  field: string,
  uri: string,
  name: string,
  mimeType: string
) {
  const extFromMime = mimeType.split('/')[1]?.split(';')[0] || 'jpg';
  const safeName = name.includes('.') ? name : `${name}.${extFromMime}`;

  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    const blob = await res.blob();
    const resolvedType = mimeType || blob.type || 'application/octet-stream';
    const file = new File([blob], safeName, { type: resolvedType });
    form.append(field, file);
  } else {
    const localFile = new ExpoFile(uri);
    form.append(field, localFile, safeName);
  }
}

export interface UiComponentPayload {
  id: string;
  type: string;
  props: Record<string, any>;
}

export interface OrchestratorTurnResponse {
  conversation_id: string;
  application_id?: string | null;
  intent: string;
  workflow_state: string;
  assistant_message: string;
  ui_components: UiComponentPayload[];
  requires_user_input: boolean;
  actions?: { label: string; route: string; subtitle?: string | null }[];
}

export interface VoiceTurnResult {
  text: string;
  uiComponents: UiComponentPayload[];
}

export interface ConversationHistoryResponse {
  conversation_id: string;
  language: AppLanguage;
  workflow_state: string;
  active_application_id?: string | null;
  messages: {
    id: string;
    role: 'user' | 'assistant';
    text: string;
    intent?: string | null;
    workflow_state?: string | null;
    ui_components: UiComponentPayload[];
    created_at: string;
  }[];
  active_state?: {
    workflow_state: string;
    assistant_message: string;
    ui_components: UiComponentPayload[];
    requires_user_input: boolean;
  } | null;
}

export interface LoanCalculationResponse {
  calculation: {
    product_id: string;
    lender_name: string;
    principal: number;
    tenure_months: number;
    annual_interest_rate: number;
    monthly_interest_rate_pct: number;
    methodology: string;
    processing_fee_pct: number;
    processing_fee: number;
    gst_pct: number;
    gst_on_processing_fee: number;
    total_deductions: number;
    net_disbursal: number;
    monthly_emi: number;
    total_interest: number;
    additional_charges: number;
    broken_period_interest: number;
    total_repayment: number;
    first_emi_date: string;
    assumptions: Record<string, any>;
  };
  offers: any[];
}

export function isBackendConfigured(): boolean {
  return Boolean(getApiBaseUrl());
}

export async function createConversation(
  language: AppLanguage = 'en',
  applicationId?: string | null
) {
  return apiRequest<{
    conversation_id: string;
    language: AppLanguage;
    workflow_state: string;
    active_application_id?: string | null;
  }>('/api/v1/conversations', {
    method: 'POST',
    body: JSON.stringify({ language, application_id: applicationId ?? null }),
  });
}

export async function sendConversationTurn(
  conversationId: string,
  message: string,
  language: AppLanguage = 'en',
  applicationId?: string | null
) {
  return apiRequest<OrchestratorTurnResponse>(
    `/api/v1/conversations/${encodeURIComponent(conversationId)}/turn`,
    {
      method: 'POST',
      body: JSON.stringify({
        message,
        language,
        application_id: applicationId ?? null,
      }),
    }
  );
}

export async function getConversationHistory(conversationId: string) {
  return apiRequest<ConversationHistoryResponse>(
    `/api/v1/conversations/${encodeURIComponent(conversationId)}/history`
  );
}

export async function uploadLoanDocument(params: {
  uri: string;
  name: string;
  mimeType: string;
  documentType: 'pan' | 'aadhaar' | 'passbook' | 'bank_statement' | 'auto';
  applicationId?: string | null;
}) {
  const form = new FormData();
  form.append('document_type', params.documentType);
  if (params.applicationId) {
    form.append('application_id', params.applicationId);
  }
  await appendFileToFormData(form, 'file', params.uri, params.name, params.mimeType);

  return apiRequest<{
    document_id: string;
    application_id?: string | null;
    document_type: string;
    ocr_status: string;
    fields: Record<string, string | null>;
    field_review_required: boolean;
    warnings: string[];
  }>('/api/v1/documents/upload', {
    method: 'POST',
    body: form,
  });
}

export async function patchPersonalLoan(
  applicationId: string,
  patch: Record<string, any>,
  language: AppLanguage = 'en'
) {
  return apiRequest<{
    application: Record<string, any>;
    workflow_state: string;
    assistant_message: string;
    ui_components: UiComponentPayload[];
    requires_user_input: boolean;
  }>(`/api/v1/loans/personal/${encodeURIComponent(applicationId)}?language=${language}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function calculatePersonalLoan(
  applicationId: string,
  principal: number,
  tenureMonths: number,
  productId?: string
) {
  return apiRequest<LoanCalculationResponse>(
    `/api/v1/loans/personal/${encodeURIComponent(applicationId)}/calculate`,
    {
      method: 'POST',
      body: JSON.stringify({
        principal,
        tenure_months: tenureMonths,
        product_id: productId ?? null,
      }),
    }
  );
}

export async function initiateKyc(
  applicationId: string,
  action: 'INITIATE' | 'VERIFY_OTP' | 'SIMULATE_DELAY' | 'SIMULATE_FAIL' | 'SIMULATE_EXPIRE' | 'RETRY',
  otp?: string
) {
  return apiRequest<{
    application_id: string;
    kyc_status: string;
    reference_id?: string | null;
    failure_reason?: string | null;
    demo_disclaimer: string;
    next?: {
      workflow_state: string;
      assistant_message: string;
      ui_components: UiComponentPayload[];
      requires_user_input: boolean;
    } | null;
  }>(`/api/v1/loans/personal/${encodeURIComponent(applicationId)}/kyc/initiate`, {
    method: 'POST',
    body: JSON.stringify({ action, otp }),
  });
}

export async function submitSelfie(
  applicationId: string,
  captured = true,
  simulateFailure = false,
  imageBase64?: string
) {
  return apiRequest<{
    application_id: string;
    selfie_status: string;
    workflow_state: string;
    assistant_message: string;
    ui_components: UiComponentPayload[];
    requires_user_input: boolean;
  }>(`/api/v1/loans/personal/${encodeURIComponent(applicationId)}/selfie`, {
    method: 'POST',
    body: JSON.stringify({
      captured,
      simulate_failure: simulateFailure,
      image_base64: imageBase64 ?? null,
    }),
  });
}

export async function setDisbursementBank(
  applicationId: string,
  payload: {
    source: 'LINKED' | 'PASSBOOK_OCR' | 'CHEQUE_OCR' | 'MANUAL';
    linked_bank_id?: string;
    account_holder?: string;
    bank_name?: string;
    account_number?: string;
    confirm_account_number?: string;
    ifsc?: string;
  }
) {
  return apiRequest<{
    application_id: string;
    workflow_state: string;
    assistant_message: string;
    ui_components: UiComponentPayload[];
    requires_user_input: boolean;
  }>(`/api/v1/loans/personal/${encodeURIComponent(applicationId)}/bank-account`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function submitPersonalLoanApplication(
  applicationId: string,
  consentAccepted: boolean,
  idempotencyKey: string
) {
  return apiRequest<{
    application_id: string;
    status: string;
    state_sequence: string[];
    disbursement: {
      amount_disbursed: number;
      processing_fee: number;
      gst: number;
      bank_name: string;
      bank_account_masked: string;
      mock_transaction_ref: string;
      timestamp: string;
      demo_label: string;
    };
    transaction?: {
      id: string;
      title: string;
      subtitle: string;
      amount: number;
      type: 'credit' | 'debit';
      category: string;
      status: string;
      reference_id: string;
      bank_name: string;
      related_application_id: string;
      created_at: string;
    };
  }>(`/api/v1/loans/personal/${encodeURIComponent(applicationId)}/submit`, {
    method: 'POST',
    body: JSON.stringify({
      consent_accepted: consentAccepted,
      idempotency_key: idempotencyKey,
    }),
  });
}

export async function transcribeVoiceAudio(
  uri: string,
  language: AppLanguage | 'auto' = 'en'
) {
  const form = new FormData();
  form.append('language', language);
  await appendFileToFormData(form, 'file', uri, 'voice.m4a', 'audio/m4a');
  return apiRequest<{ text: string; language_code: string }>('/api/v1/voice/transcribe', {
    method: 'POST',
    body: form,
  });
}

export async function synthesizeVoiceSpeech(
  text: string,
  language: AppLanguage = 'en'
) {
  return apiRequest<{
    audio_base64: string;
    content_type: string;
    language: string;
  }>('/api/v1/voice/synthesize', {
    method: 'POST',
    body: JSON.stringify({ text, language }),
  });
}