import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { AppLanguage } from '@/i18n';

const DRAFT_STORAGE_KEY = 'paytm_loans_ai_draft_v1';
const APPS_INDEX_KEY = 'paytm_loans_ai_apps_v1';
const SECURE_SESSION_KEY = 'paytm_loans_secure_session_v1';

export interface LoanAiSessionDraft {
  conversationId: string;
  applicationId: string | null;
  workflowStep: string;
  language: AppLanguage;
  lastUpdatedAt: string;
  lastProgressLabel?: string;
}

/**
 * Persists only non-sensitive workflow references in AsyncStorage.
 * Never stores full Aadhaar, full PAN, UPI PINs, OTPs, full bank accounts, or raw images.
 */
export async function saveLoanSessionDraft(draft: LoanAiSessionDraft): Promise<void> {
  await AsyncStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  if (draft.applicationId) {
    const existing = await listSavedApplicationDrafts();
    const filtered = existing.filter((d) => d.applicationId !== draft.applicationId);
    const updated = [draft, ...filtered].slice(0, 10);
    await AsyncStorage.setItem(APPS_INDEX_KEY, JSON.stringify(updated));
  }
}

export async function loadLoanSessionDraft(): Promise<LoanAiSessionDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LoanAiSessionDraft;
  } catch {
    return null;
  }
}

export async function listSavedApplicationDrafts(): Promise<LoanAiSessionDraft[]> {
  try {
    const raw = await AsyncStorage.getItem(APPS_INDEX_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as LoanAiSessionDraft[];
  } catch {
    return [];
  }
}

export async function clearLoanSessionDraft(): Promise<void> {
  await AsyncStorage.removeItem(DRAFT_STORAGE_KEY);
}

export async function saveProtectedSessionToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(SECURE_SESSION_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(SECURE_SESSION_KEY, token);
}

export async function loadProtectedSessionToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(SECURE_SESSION_KEY);
  }
  return SecureStore.getItemAsync(SECURE_SESSION_KEY);
}
