import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowRight,
  Bot,
  Send,
  Sparkles,
  Trash2,
  User,
  Users,
  Store,
} from 'lucide-react-native';
import Animated, {
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';import {
  buildAiAssistantReply,
  calculateMonthlyEmi,
  getLocalizedAiReply,
} from '@/data/financialJourneys';
import { useTranslation } from '@/hooks/useTranslation';
import {
  calculatePersonalLoan,
  createConversation,
  getConversationHistory,
  initiateKyc,
  isBackendConfigured,
  patchPersonalLoan,
  sendConversationTurn,
  setDisbursementBank,
  submitPersonalLoanApplication,
  submitSelfie,
  uploadLoanDocument,
  type UiComponentPayload,
} from '@/services/loanApi';
import {
  clearLoanSessionDraft,
  loadLoanSessionDraft,
  saveLoanSessionDraft,
} from '@/services/persistence';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';
import { DynamicComponentRegistry, type RegistryCallbacks } from './DynamicComponentRegistry';
import { VoiceOrbBar } from './VoiceOrbBar';

// ─── DeepSeek Color Palette ─────────────────────────────────────────────────
const DS = {
  navy: '#001F5B',
  navyDark: '#000F3A',
  blue: '#4F8EF7',
  blueLight: '#7AABFF',
  accent: '#1F3D6B',
  surface: '#F0F4FF',
  surfaceLight: '#E8F0FE',
  text: '#0D1B3E',
  textMuted: 'rgba(13,27,62,0.5)',
  success: '#00C896',
  error: '#FF4B6E',
  amber: '#F59E0B',
  white: '#FFFFFF',
  userBubble: '#002070',
  botBubble: '#FFFFFF',
  glassOverlay: 'rgba(0,31,91,0.06)',
};

const LOAN_PROMPTS_CUSTOMER = [
  'Check my loan eligibility',
  'Compare EMI for ₹2 lakh',
  'How does KYC work?',
  'What are my existing loans?',
  'Help me with a wedding loan',
];
const LOAN_PROMPTS_MERCHANT = [
  'I need a business loan',
  'Working capital for my shop',
  'Expand my business — need funds',
  'What merchant loan offers do I have?',
];

// ─── Typing dots animation ────────────────────────────────────────────────────
function TypingDots() {
  const dot1 = useSharedValue(0.3);
  const dot2 = useSharedValue(0.3);
  const dot3 = useSharedValue(0.3);

  useEffect(() => {
    const animate = (sv: SharedValue<number>, delay: number) => {
      sv.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 350 }),
          withTiming(0.3, { duration: 350 })
        ),
        -1,
        false
      );
      // Stagger with a plain timeout that re-sets value
      setTimeout(() => {
        sv.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 350 }),
            withTiming(0.3, { duration: 350 })
          ),
          -1,
          false
        );
      }, delay);
    };
    animate(dot1, 0);
    animate(dot2, 150);
    animate(dot3, 300);
  }, [dot1, dot2, dot3]);

  const s1 = useAnimatedStyle(() => ({ opacity: dot1.value }));
  const s2 = useAnimatedStyle(() => ({ opacity: dot2.value }));
  const s3 = useAnimatedStyle(() => ({ opacity: dot3.value }));

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[s1, s2, s3].map((s, i) => (
          <Animated.View
            key={i}
            style={[s, { width: 7, height: 7, borderRadius: 3.5, backgroundColor: DS.blue }]}
          />
        ))}
      </View>
      <Text style={{ color: DS.textMuted, fontSize: 12, fontWeight: '600' }}>
        LoanSaathi is thinking...
      </Text>
    </View>
  );
}

// ─── Typewriter / Streaming AI Message Wrapper ───────────────────────────────
function StreamingMessageContent({
  msgId,
  text,
  shouldStream,
  onDone,
  onTick,
  children,
}: {
  msgId: string;
  text: string;
  shouldStream: boolean;
  onDone: (id: string) => void;
  onTick: () => void;
  children: React.ReactNode;
}) {
  const [visibleCount, setVisibleCount] = useState<number>(shouldStream ? 0 : text.length);
  const [showComponents, setShowComponents] = useState<boolean>(!shouldStream);

  useEffect(() => {
    if (!shouldStream) {
      setVisibleCount(text.length);
      setShowComponents(true);
      return;
    }

    setVisibleCount(0);
    setShowComponents(false);

    if (!text) {
      const t = setTimeout(() => {
        setShowComponents(true);
        onDone(msgId);
      }, 150);
      return () => clearTimeout(t);
    }

    // Reveal word-by-word / small chunks so it finishes in ~0.4s-1.2s
    const step = Math.max(2, Math.ceil(text.length / 36));
    let current = 0;
    const interval = setInterval(() => {
      current = Math.min(text.length, current + step);
      setVisibleCount(current);
      onTick();
      if (current >= text.length) {
        clearInterval(interval);
        setTimeout(() => {
          setShowComponents(true);
          onDone(msgId);
          onTick();
        }, 180);
      }
    }, 24);

    return () => clearInterval(interval);
  }, [msgId, text, shouldStream]);

  const isTyping = shouldStream && visibleCount < text.length;
  const shownText = text.slice(0, visibleCount);

  return (
    <>
      {Boolean(text) && (
        <Text style={[styles.bubbleText, { color: DS.text }]}>
          {shownText}
          {isTyping && <Text style={{ color: DS.blue, fontWeight: '800' }}> ▍</Text>}
        </Text>
      )}
      {showComponents && children}
    </>
  );
}

export function AiModeView() {
  const { colors } = useThemeColors();
  const { t, language } = useTranslation();
  const aiMessages = useAppStore((s) => s.aiMessages);
  const addAiMessage = useAppStore((s) => s.addAiMessage);
  const updateAiMessage = useAppStore((s) => s.updateAiMessage);
  const clearAiChat = useAppStore((s) => s.clearAiChat);
  const showToast = useAppStore((s) => s.showToast);
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const activeLoans = useAppStore((s) => s.activeLoans);
  const recordLoanDisbursementTransaction = useAppStore(
    (s) => s.recordLoanDisbursementTransaction
  );

  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [workflowStep, setWorkflowStep] = useState<string>('IDLE');
  const [loanMode, setLoanMode] = useState<'customer' | 'merchant'>('customer');
  const [lastRetryAction, setLastRetryAction] = useState<(() => void) | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const streamedIdsRef = useRef<Set<string>>(new Set(['ai-welcome']));
  const initialMountRef = useRef(true);

  useEffect(() => {
    if (initialMountRef.current) {
      aiMessages.forEach((m) => streamedIdsRef.current.add(m.id));
      initialMountRef.current = false;
    }
  }, [aiMessages]);

  const markStreamDone = useCallback((id: string) => {
    streamedIdsRef.current.add(id);
  }, []);

  const scrollToEnd = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
  }, []);

  // Restore saved conversation & application state on mount
  useEffect(() => {
    let mounted = true;
    void (async () => {
      const draft = await loadLoanSessionDraft();
      if (!mounted || !draft) return;
      setConversationId(draft.conversationId);
      setApplicationId(draft.applicationId);
      setWorkflowStep(draft.workflowStep);

      if (isBackendConfigured()) {
        try {
          const hist = await getConversationHistory(draft.conversationId);
          if (!mounted) return;
          if (hist.active_application_id) {
            setApplicationId(hist.active_application_id);
          }
          setWorkflowStep(hist.workflow_state);
          if (hist.active_state && hist.active_state.ui_components?.length > 0) {
            addAiMessage({
              role: 'assistant',
              text: `Restored your saved application (${hist.active_application_id}): ${hist.active_state.assistant_message}`,
              uiComponents: hist.active_state.ui_components,
              applicationId: hist.active_application_id,
            });
            scrollToEnd();
          }
        } catch {
          // Offline or backend unavailable; keep local state preserved
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persistProgress = useCallback(
    async (convId: string, appId: string | null, step: string) => {
      setConversationId(convId);
      setApplicationId(appId);
      setWorkflowStep(step);
      await saveLoanSessionDraft({
        conversationId: convId,
        applicationId: appId,
        workflowStep: step,
        language,
        lastUpdatedAt: new Date().toISOString(),
      });
    },
    [language]
  );

  const ensureConversation = useCallback(async (): Promise<string> => {
    if (conversationId) return conversationId;
    if (isBackendConfigured()) {
      const created = await createConversation(language, applicationId);
      setConversationId(created.conversation_id);
      return created.conversation_id;
    }
    const localId = `LOCAL-CONV-${Date.now()}`;
    setConversationId(localId);
    return localId;
  }, [applicationId, conversationId, language]);

  const appendRecoveryCard = useCallback(
    (title: string, message: string, retryFn?: () => void) => {
      if (retryFn) setLastRetryAction(() => retryFn);
      addAiMessage({
        role: 'assistant',
        text: message,
        uiComponents: [
          {
            id: `rec-${Date.now()}`,
            type: 'recovery_card',
            props: { title, message },
          },
        ],
      });
      scrollToEnd();
    },
    [addAiMessage, scrollToEnd]
  );

  const handleLocalFallbackPrompt = useCallback(
    (trimmed: string) => {
      const q = trimmed.toLowerCase();

      // Natural language loan intent detection
      const loanKeywords = [
        'personal loan', 'want a loan', 'need a loan', 'apply for loan',
        'loan of', 'lakh', 'lac', 'wedding', 'shaadi', 'medical', 'education',
        'travel', 'home', 'emergency', 'fund', 'money needed',
      ];
      const isLoanIntent = loanKeywords.some((kw) => q.includes(kw));

      // Extract amount hint from natural language
      const amountMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)/i);
      const extractedAmount = amountMatch ? Math.round(parseFloat(amountMatch[1]) * 100000) : null;
      const purposeHints: Record<string, string> = {
        wedding: 'Wedding/Personal expenses',
        shaadi: 'Wedding/Personal expenses',
        medical: 'Medical expenses',
        education: 'Education',
        travel: 'Travel',
        home: 'Home-related expenses',
        debt: 'Debt consolidation',
      };
      const detectedPurpose = Object.entries(purposeHints).find(([k]) => q.includes(k))?.[1];

      if (
        q.includes('existing loan') ||
        q.includes('my loans') ||
        q.includes('next emi') ||
        q.includes('owe overall')
      ) {
        const mapped = activeLoans.map((l) => ({
          id: l.id,
          lender_name: l.lenderName,
          loan_type: l.type === 'personal' ? 'Personal Loan' : 'Merchant Loan',
          loan_account_no: l.loanAccountNo,
          original_amount: l.sanctionedAmount,
          outstanding_principal: l.outstandingAmount,
          monthly_emi: l.emiAmount,
          interest_rate: l.interestRate,
          original_tenure_months: 24,
          remaining_tenure_months: 16,
          next_emi_date: l.nextEmiDate,
          status: 'ACTIVE',
          repayments: l.repayments.map((r) => ({
            id: r.id,
            paid_date: r.date,
            amount: r.amount,
            status: r.status,
          })),
        }));
        const totalOut = mapped.reduce((s, x) => s + x.outstanding_principal, 0);
        const totalEmi = mapped.reduce((s, x) => s + x.monthly_emi, 0);
        addAiMessage({
          role: 'assistant',
          intent: 'existing_loans',
          text: `You have ${mapped.length} active loan(s) in your connected demo profile (Total outstanding: ₹${totalOut.toLocaleString('en-IN')}, Monthly EMI: ₹${totalEmi.toLocaleString('en-IN')}).`,
          uiComponents: [
            {
              id: `ex-local-${Date.now()}`,
              type: 'existing_loans_summary',
              props: {
                loans: mapped,
                totals: {
                  active_loan_count: mapped.length,
                  total_outstanding_principal: totalOut,
                  total_monthly_emi: totalEmi,
                },
              },
            },
          ],
        });
        return;
      }

      if (isLoanIntent) {
        const localAppId = applicationId || `LOCAL-PL-${Date.now().toString().slice(-6)}`;
        const prefilledAmount = extractedAmount || 150000;
        void persistProgress(conversationId || `LOCAL-CONV-${Date.now()}`, localAppId, 'DOCUMENT_COLLECTION');

        let introText = 'Sure! Let me help you with your personal loan application. ';
        if (extractedAmount) {
          introText += `I see you need ₹${extractedAmount.toLocaleString('en-IN')}`;
          if (detectedPurpose) introText += ` for ${detectedPurpose}`;
          introText += '. I\'ve noted that. Let\'s start by collecting your documents.';
        } else {
          introText += 'I\'ll guide you through the entire process right here.';
        }

        addAiMessage({
          role: 'assistant',
          intent: 'personal_loan',
          text: introText,
          applicationId: localAppId,
          uiComponents: [
            {
              id: `prog-${localAppId}`,
              type: 'application_progress',
              props: {
                current_step: 1,
                total_steps: 7,
                label: 'PAN & Aadhaar (Demo)',
                prefilled_amount: prefilledAmount,
                prefilled_purpose: detectedPurpose,
              },
            },
            {
              id: `doc-${localAppId}`,
              type: 'personal_document_upload',
              props: {
                application_id: localAppId,
                applicant_name: user.name,
              },
            },
          ],
        });
        return;
      }

      const localReply = buildAiAssistantReply(trimmed, language);
      addAiMessage({
        role: 'assistant',
        text: localReply.text,
        actions: localReply.actions,
        intent: localReply.intent,
      });
    },
    [activeLoans, addAiMessage, applicationId, conversationId, language, persistProgress, user.name]
  );

  const sendPrompt = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || thinking) return;

      haptics.light();
      addAiMessage({ role: 'user', text: trimmed });
      setInput('');
      setThinking(true);
      scrollToEnd();

      void (async () => {
        try {
          if (!isBackendConfigured()) {
            handleLocalFallbackPrompt(trimmed);
            return;
          }
          const convId = await ensureConversation();
          const reply = await sendConversationTurn(convId, trimmed, language, applicationId);
          await persistProgress(
            reply.conversation_id,
            reply.application_id ?? applicationId,
            reply.workflow_state
          );
          addAiMessage({
            role: 'assistant',
            text: reply.assistant_message,
            applicationId: reply.application_id,
            uiComponents: reply.ui_components,
            actions: (reply.actions || []).map((a) => ({
              label: a.label,
              route: a.route as import('expo-router').Href,
              subtitle: a.subtitle ?? undefined,
            })),
          });
          haptics.selection();
        } catch {
          handleLocalFallbackPrompt(trimmed);
          haptics.selection();
        } finally {
          setThinking(false);
          scrollToEnd();
        }
      })();
    },
    [
      addAiMessage,
      applicationId,
      ensureConversation,
      handleLocalFallbackPrompt,
      language,
      persistProgress,
      scrollToEnd,
      thinking,
    ]
  );

  const registryCallbacks: RegistryCallbacks = {
    onUploadFile: async (docType, uri, name, mimeType) => {
      if (!isBackendConfigured()) {
        return docType === 'pan'
          ? { name: user.name, pan_number: 'ABCDE1234F' }
          : { aadhaar_number: 'XXXX XXXX 4821' };
      }
      try {
        const res = await uploadLoanDocument({
          uri,
          name,
          mimeType,
          documentType: docType,
          applicationId,
        });
        return res.fields;
      } catch (err: any) {
        appendRecoveryCard(
          'Document Upload Recovery',
          err?.message || 'Upload or OCR failed. Saved progress preserved — you can retry or edit manually.'
        );
        return null;
      }
    },

    onPatchLoan: (patch, userLabel) => {
      if (userLabel) addAiMessage({ role: 'user', text: userLabel });
      setThinking(true);
      scrollToEnd();
      void (async () => {
        try {
          if (!isBackendConfigured() || !applicationId || applicationId.startsWith('LOCAL-')) {
            const nextComponents: UiComponentPayload[] = [];
            let nextText = 'Updated! Let us continue.';
            if (patch.pan_verified) {
              nextText = 'Documents saved! Please enter your email address.';
              nextComponents.push({
                id: `emp-email-${Date.now()}`,
                type: 'employment_details_form',
                props: { mode: 'email_only', email: user.email },
              });
            } else if (patch.email) {
              nextText = 'Got it! Are you Salaried or Self-employed?';
              nextComponents.push({
                id: `emptype-${Date.now()}`,
                type: 'employment_type_selector',
                props: {},
              });
            } else if (patch.employment_type && !patch.annual_income) {
              nextText = 'Please share your employment and annual income details.';
              nextComponents.push({
                id: `empform-${Date.now()}`,
                type: 'employment_details_form',
                props: { mode: 'employment', employment_type: patch.employment_type },
              });
            } else if (patch.annual_income) {
              nextText = 'Please confirm your residential address and 6-digit PIN code.';
              nextComponents.push({
                id: `addr-${Date.now()}`,
                type: 'address_confirmation',
                props: {
                  residential_address: '402 Sea Breeze, Bandra West, Mumbai',
                  pin_code: '400050',
                  prefilled_from_profile: true,
                },
              });
            } else if (patch.residential_address) {
              nextText = 'What is the purpose of this personal loan?';
              nextComponents.push({
                id: `purpose-${Date.now()}`,
                type: 'loan_purpose_selector',
                props: {},
              });
            } else if (patch.loan_purpose) {
              const emi = calculateMonthlyEmi(150000, 11.49, 24);
              nextText = 'Choose your loan amount, tenure, and review the cost breakdown.';
              nextComponents.push(
                {
                  id: `slider-${Date.now()}`,
                  type: 'loan_amount_slider',
                  props: { amount: 150000, tenure_months: 24 },
                },
                {
                  id: `tenure-${Date.now()}`,
                  type: 'loan_tenure_selector',
                  props: { amount: 150000, selected_tenure: 24 },
                },
                {
                  id: `breakdown-${Date.now()}`,
                  type: 'loan_cost_breakdown',
                  props: {
                    principal: 150000,
                    tenure_months: 24,
                    annual_interest_rate: 11.49,
                    processing_fee_pct: 2,
                    processing_fee: 3000,
                    gst_on_processing_fee: 540,
                    total_deductions: 3540,
                    net_disbursal: 146460,
                    monthly_emi: emi,
                    total_interest: emi * 24 - 150000,
                    total_repayment: emi * 24,
                    first_emi_date: '05 Dec 2026',
                  },
                }
              );
            }
            addAiMessage({ role: 'assistant', text: nextText, uiComponents: nextComponents });
            return;
          }

          const res = await patchPersonalLoan(applicationId, patch, language);
          await persistProgress(conversationId || '', applicationId, res.workflow_state);
          addAiMessage({
            role: 'assistant',
            text: res.assistant_message,
            applicationId,
            uiComponents: res.ui_components,
          });
        } catch (err: any) {
          appendRecoveryCard(
            'Validation / Update Error',
            err?.message || 'Could not save that step. Your previous progress is safe.',
            () => registryCallbacks.onPatchLoan(patch)
          );
        } finally {
          setThinking(false);
          scrollToEnd();
        }
      })();
    },

    onRecalculateLoan: (principal, tenureMonths, productId, proceedToKyc = false) => {
      if (!isBackendConfigured() || !applicationId || applicationId.startsWith('LOCAL-')) {
        if (proceedToKyc) {
          registryCallbacks.onKycAction('INITIATE');
        }
        return;
      }

      void (async () => {
        try {
          await calculatePersonalLoan(applicationId, principal, tenureMonths, productId);
          if (proceedToKyc) {
            registryCallbacks.onKycAction('INITIATE');
          } else {
            showToast(`Updated: ₹${principal.toLocaleString('en-IN')} · ${tenureMonths} mo`, 'info');
          }
        } catch (err: any) {
          showToast(err?.message || 'Invalid amount or tenure', 'error');
        }
      })();
    },

    onAskExplanation: () => {
      sendPrompt('How is this amount calculated?');
    },

    onKycAction: (action, otp) => {
      if (!isBackendConfigured() || !applicationId || applicationId.startsWith('LOCAL-')) {
        if (action === 'INITIATE' || action === 'RETRY') {
          addAiMessage({
            role: 'assistant',
            text: 'Simulated DigiLocker authorization ready. Enter demo OTP (e.g., 123456).',
            uiComponents: [
              {
                id: `kyc-${Date.now()}`,
                type: 'digilocker_kyc',
                props: { kyc_status: 'OTP_PENDING' },
              },
            ],
          });
        } else if (action === 'VERIFY_OTP') {
          addAiMessage({
            role: 'assistant',
            text: 'DigiLocker KYC verified! Please capture a quick demo selfie.',
            uiComponents: [
              {
                id: `selfie-${Date.now()}`,
                type: 'selfie_capture',
                props: { selfie_status: 'NOT_STARTED' },
              },
            ],
          });
        } else {
          addAiMessage({
            role: 'assistant',
            text: 'Simulated KYC delay. Your application state is preserved.',
            uiComponents: [
              {
                id: `kyc-${Date.now()}`,
                type: 'digilocker_kyc',
                props: { kyc_status: 'DELAYED' },
              },
            ],
          });
        }
        scrollToEnd();
        return;
      }

      void (async () => {
        try {
          const res = await initiateKyc(applicationId, action, otp);
          if (res.next) {
            await persistProgress(conversationId || '', applicationId, res.next.workflow_state);
            addAiMessage({
              role: 'assistant',
              text: res.next.assistant_message,
              applicationId,
              uiComponents: res.next.ui_components,
            });
          } else {
            addAiMessage({
              role: 'assistant',
              text: res.failure_reason || `DigiLocker status: ${res.kyc_status}`,
              applicationId,
              uiComponents: [
                {
                  id: `kyc-${Date.now()}`,
                  type: 'digilocker_kyc',
                  props: {
                    application_id: applicationId,
                    kyc_status: res.kyc_status,
                    demo_disclaimer: res.demo_disclaimer,
                  },
                },
              ],
            });
          }
          scrollToEnd();
        } catch (err: any) {
          showToast(err?.message || 'KYC check failed', 'error');
        }
      })();
    },

    onSelfieCapture: async (simulateFailure = false, imageBase64?: string) => {
      if (!isBackendConfigured() || !applicationId || applicationId.startsWith('LOCAL-')) {
        addAiMessage({
          role: 'assistant',
          text: 'Demo selfie verified! Select your linked Paytm bank account for disbursement.',
          uiComponents: [
            {
              id: `bank-${Date.now()}`,
              type: 'bank_account_selector',
              props: {
                accounts: banks.map((b) => ({
                  id: b.id,
                  bank_name: b.bankName,
                  account_type: b.accountType,
                  masked_number: b.maskedNumber,
                  ifsc: b.ifsc,
                  is_primary: b.isPrimary,
                })),
              },
            },
          ],
        });
        scrollToEnd();
        return true;
      }

      try {
        const res = await submitSelfie(applicationId, true, simulateFailure, imageBase64);
        await persistProgress(conversationId || '', applicationId, res.workflow_state);
        addAiMessage({
          role: 'assistant',
          text: res.assistant_message,
          applicationId,
          uiComponents: res.ui_components,
        });
        scrollToEnd();
        return true;
      } catch (err: any) {
        addAiMessage({
          role: 'assistant',
          text: err?.message || 'The selfie was unclear or too dark. Please retake it in good lighting.',
          applicationId,
          uiComponents: [
            {
              id: `selfie-retry-${Date.now()}`,
              type: 'selfie_capture',
              props: { application_id: applicationId, selfie_status: 'FAILED' },
            },
          ],
        });
        scrollToEnd();
        return false;
      }
    },

    onSelectLinkedBank: (linkedBankId) => {
      if (!isBackendConfigured() || !applicationId || applicationId.startsWith('LOCAL-')) {
        const chosen = banks.find((b) => b.id === linkedBankId) ?? banks[0];
        const emi = calculateMonthlyEmi(150000, 11.49, 24);
        addAiMessage({
          role: 'assistant',
          text: 'Here is your complete personal loan application summary.',
          uiComponents: [
            {
              id: `summary-${Date.now()}`,
              type: 'application_summary',
              props: {
                applicant: {
                  full_name: user.name,
                  email: user.email,
                  employment_type: 'SALARIED',
                  employer_or_business: 'Acme FinTech Pvt Ltd',
                  annual_income: 900000,
                  address: '402 Sea Breeze, Bandra West, Mumbai',
                  pin_code: '400050',
                  loan_purpose: 'Personal expenses',
                },
                verification: {
                  pan_status: 'Verified (AB***1234F)',
                  aadhaar_digilocker_status: 'VERIFIED',
                  selfie_status: 'VERIFIED',
                  bank_account_status: `Verified (${chosen.bankName} ${chosen.maskedNumber})`,
                },
                loan_details: {
                  lender_name: 'Aditya Birla Capital',
                  loan_amount: 150000,
                  tenure_months: 24,
                  interest_rate: 11.49,
                  processing_fee: 3000,
                  gst: 540,
                  net_disbursal: 146460,
                  monthly_emi: emi,
                  total_interest: emi * 24 - 150000,
                  total_repayment: emi * 24,
                  first_emi_date: '05 Dec 2026',
                },
              },
            },
          ],
        });
        scrollToEnd();
        return;
      }

      void (async () => {
        try {
          const res = await setDisbursementBank(applicationId, {
            source: 'LINKED',
            linked_bank_id: linkedBankId,
          });
          await persistProgress(conversationId || '', applicationId, res.workflow_state);
          addAiMessage({
            role: 'assistant',
            text: res.assistant_message,
            applicationId,
            uiComponents: res.ui_components,
          });
          scrollToEnd();
        } catch (err: any) {
          showToast(err?.message || 'Bank selection failed', 'error');
        }
      })();
    },

    onSubmitBankDetails: (payload) => {
      if (!isBackendConfigured() || !applicationId || applicationId.startsWith('LOCAL-')) {
        registryCallbacks.onSelectLinkedBank(banks[0].id);
        return;
      }
      void (async () => {
        try {
          const res = await setDisbursementBank(applicationId, payload);
          await persistProgress(conversationId || '', applicationId, res.workflow_state);
          addAiMessage({
            role: 'assistant',
            text: res.assistant_message,
            applicationId,
            uiComponents: res.ui_components,
          });
          scrollToEnd();
        } catch (err: any) {
          showToast(err?.message || 'Invalid bank details', 'error');
        }
      })();
    },

    onSubmitApplication: () => {
      const flowMsgId = addAiMessage({
        role: 'assistant',
        text: 'Processing your loan disbursement...',
        uiComponents: [{ id: `loader-${Date.now()}`, type: 'disbursement_loader', props: {} }],
      });
      scrollToEnd();

      const LOADER_DURATION_MS = 3800;

      if (!isBackendConfigured() || !applicationId || applicationId.startsWith('LOCAL-')) {
        setTimeout(() => {
          const ref = `PTM-DEMO-${Date.now().toString().slice(-6)}`;
          const primary = banks.find((b) => b.isPrimary) ?? banks[0];
          recordLoanDisbursementTransaction({
            amount: 146460,
            lenderName: 'Aditya Birla Capital',
            bankName: primary.bankName,
            bankAccountMasked: primary.maskedNumber,
            referenceId: ref,
            applicationId: applicationId || 'DEMO-PL-001',
          });
          updateAiMessage(flowMsgId, {
            text: 'Your loan amount has been successfully disbursed! Is there anything else I can help you with?',
            uiComponents: [
              {
                id: `succ-${Date.now()}`,
                type: 'loan_disbursement_success',
                props: {
                  application_id: applicationId || 'DEMO-PL-001',
                  amount_disbursed: 146460,
                  processing_fee: 3000,
                  bank_name: primary.bankName,
                  bank_account_masked: primary.maskedNumber,
                  mock_transaction_ref: ref,
                  demo_label: 'Simulated Demo Transaction — No real transfer performed',
                },
              },
            ],
          });
          scrollToEnd();
        }, LOADER_DURATION_MS);
        return;
      }

      void (async () => {
        try {
          const startedAt = Date.now();
          const res = await submitPersonalLoanApplication(
            applicationId,
            true,
            `idem-${applicationId}`
          );
          const elapsed = Date.now() - startedAt;
          if (elapsed < LOADER_DURATION_MS) {
            await new Promise((r) => setTimeout(r, LOADER_DURATION_MS - elapsed));
          }
          await persistProgress(conversationId || '', applicationId, 'COMPLETED');
          recordLoanDisbursementTransaction({
            amount: res.disbursement.amount_disbursed,
            lenderName: 'Aditya Birla Capital',
            bankName: res.disbursement.bank_name,
            bankAccountMasked: res.disbursement.bank_account_masked,
            referenceId: res.disbursement.mock_transaction_ref,
            applicationId: res.application_id,
          });
          updateAiMessage(flowMsgId, {
            text: 'Your loan amount has been successfully disbursed! Is there anything else I can help you with?',
            applicationId,
            uiComponents: [
              {
                id: `succ-${Date.now()}`,
                type: 'loan_disbursement_success',
                props: {
                  application_id: res.application_id,
                  ...res.disbursement,
                },
              },
            ],
          });
          haptics.success();
          scrollToEnd();
        } catch (err: any) {
          appendRecoveryCard('Submission Error', err?.message || 'Submission failed. Retry safely.');
        }
      })();
    },

    onChangeDetails: () => {
      addAiMessage({
        role: 'assistant',
        text: "What would you like to edit? You can type what you want to change (for example, 'change email to abc@gmail.com', 'change amount to ₹2 lakh', or 'change my address').",
        uiComponents: [],
      });
      scrollToEnd();
    },

    onSendPrompt: (msg) => sendPrompt(msg),
    onRetryLastAction: lastRetryAction ?? undefined,
  };

  const lastAssistantText = [...aiMessages]
    .reverse()
    .find((m) => m.role === 'assistant')?.text;

  const latestUiMessageId = [...aiMessages]
    .reverse()
    .find((m) => m.uiComponents && m.uiComponents.length > 0)?.id;

  const activePrompts = loanMode === 'customer' ? LOAN_PROMPTS_CUSTOMER : LOAN_PROMPTS_MERCHANT;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={72}
    >
      {/* ── Top Banner ──────────────────────────────────────────── */}
      <LinearGradient
        colors={[DS.navy, DS.navyDark]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.banner}
      >
        {/* Left: Bot badge + title */}
        <View style={styles.bannerLeft}>
          <View style={styles.botBadge}>
            <Sparkles size={15} color={DS.blue} />
          </View>
          <View>
            <Text style={styles.bannerTitle}>LoanSaathi AI</Text>
            <Text style={styles.bannerSub}>
              {applicationId
                ? `App ${applicationId.slice(-6)} · ${workflowStep.replace(/_/g, ' ')}`
                : 'AI-powered loan assistant'}
            </Text>
          </View>
        </View>

        {/* Centre: Customer/Merchant toggle */}
        <View style={styles.modeToggle}>
          <Pressable
            onPress={() => { haptics.light(); setLoanMode('customer'); }}
            style={[styles.modeBtn, loanMode === 'customer' && styles.modeBtnActive]}
          >
            <User size={12} color={loanMode === 'customer' ? DS.navy : DS.blueLight} />
            <Text style={[styles.modeBtnText, loanMode === 'customer' && styles.modeBtnTextActive]}>
              Customer
            </Text>
          </Pressable>
          <Pressable
            onPress={() => { haptics.light(); setLoanMode('merchant'); }}
            style={[styles.modeBtn, loanMode === 'merchant' && styles.modeBtnActive]}
          >
            <Store size={12} color={loanMode === 'merchant' ? DS.navy : DS.blueLight} />
            <Text style={[styles.modeBtnText, loanMode === 'merchant' && styles.modeBtnTextActive]}>
              Merchant
            </Text>
          </Pressable>
        </View>

        {/* Right: Clear button */}
        <Pressable
          onPress={() => {
            haptics.light();
            clearAiChat();
            setApplicationId(null);
            setConversationId(null);
            setWorkflowStep('IDLE');
            void clearLoanSessionDraft();
            showToast(t('ai.chatReset'), 'info');
          }}
          style={styles.clearBtn}
          accessibilityRole="button"
          accessibilityLabel={t('ai.clearChat')}
        >
          <Trash2 size={14} color="rgba(255,255,255,0.7)" />
        </Pressable>
      </LinearGradient>

      {/* ── Voice Orb ────────────────────────────────────────────── */}
      <VoiceOrbBar
        language={language}
        lastAssistantText={lastAssistantText}
        onTranscribedText={(spokenText) => sendPrompt(spokenText)}
        onError={(errMsg) => showToast(errMsg, 'info')}
      />

      {/* ── Messages Feed ─────────────────────────────────────────── */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {aiMessages.map((msg) => {
          const isUser = msg.role === 'user';
          const resolvedIntent = msg.intent;
          const localized = resolvedIntent ? getLocalizedAiReply(resolvedIntent, language) : null;
          const displayText =
            localized && !msg.uiComponents?.length ? localized.text : msg.text;
          const displayActions =
            localized && !msg.uiComponents?.length ? localized.actions : msg.actions;

          return (
            <View
              key={msg.id}
              style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAssistant]}
            >
              {!isUser && (
                <LinearGradient
                  colors={[DS.navy, DS.accent]}
                  style={styles.avatarBot}
                >
                  <Bot size={14} color={DS.blue} />
                </LinearGradient>
              )}

              <View
                style={[
                  styles.bubble,
                  isUser ? styles.bubbleUser : styles.bubbleBot,
                ]}
              >
                {isUser ? (
                  <>
                    {Boolean(displayText) && (
                      <Text style={[styles.bubbleText, { color: DS.white }]}>
                        {displayText}
                      </Text>
                    )}
                  </>
                ) : (
                  <StreamingMessageContent
                    msgId={msg.id}
                    text={displayText || ''}
                    shouldStream={!streamedIdsRef.current.has(msg.id)}
                    onDone={markStreamDone}
                    onTick={scrollToEnd}
                  >
                    {/* Dynamic components (immersive, auto-locked once superseded or while sending) */}
                    {msg.uiComponents && msg.uiComponents.length > 0 && (
                      <View style={styles.dynamicStack}>
                        {msg.uiComponents.map((comp) => (
                          <DynamicComponentRegistry
                            key={comp.id}
                            component={comp}
                            callbacks={registryCallbacks}
                            disabled={msg.id !== latestUiMessageId || thinking}
                          />
                        ))}
                      </View>
                    )}

                    {/* Action cards */}
                    {displayActions && displayActions.length > 0 && (
                      <View style={styles.actionsList}>
                        {displayActions.map((act) => (
                          <Pressable
                            key={`${msg.id}-${act.route}-${act.label}`}
                            onPress={() => {
                              haptics.medium();
                              router.push(act.route);
                            }}
                            style={({ pressed }) => [
                              styles.actionCard,
                              pressed && { opacity: 0.75 },
                            ]}
                            accessibilityRole="button"
                          >
                            <View style={{ flex: 1, gap: 1 }}>
                              <Text style={styles.actionLabel}>{act.label}</Text>
                              {act.subtitle && (
                                <Text style={styles.actionSub}>{act.subtitle}</Text>
                              )}
                            </View>
                            <ArrowRight size={14} color={DS.blue} />
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </StreamingMessageContent>
                )}

                <Text style={[styles.timeLabel, { color: isUser ? 'rgba(255,255,255,0.5)' : DS.textMuted }]}>
                  {msg.timestamp}
                </Text>
              </View>

              {isUser && (
                <View style={styles.avatarUser}>
                  <User size={12} color={DS.white} />
                </View>
              )}
            </View>
          );
        })}

        {thinking && (
          <View style={[styles.msgRow, styles.msgRowAssistant]}>
            <LinearGradient colors={[DS.navy, DS.accent]} style={styles.avatarBot}>
              <Bot size={14} color={DS.blue} />
            </LinearGradient>
            <View style={[styles.bubble, styles.bubbleBot]}>
              <TypingDots />
            </View>
          </View>
        )}
      </ScrollView>

      {/* ── Bottom: Quick Chips + Composer ───────────────────────── */}
      <View style={styles.bottomBar}>
        {/* Quick prompt chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {activePrompts.map((prompt) => (
            <Pressable
              key={prompt}
              onPress={() => sendPrompt(prompt)}
              style={({ pressed }) => [styles.chip, pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.chipText}>{prompt}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Composer */}
        <View style={[styles.composerRow, inputFocused && styles.composerFocused]}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={
              loanMode === 'customer'
                ? 'Ask about loans, documents, EMI...'
                : 'Ask about merchant financing...'
            }
            placeholderTextColor={DS.textMuted}
            onSubmitEditing={() => sendPrompt(input)}
            returnKeyType="send"
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            style={styles.composerInput}
            multiline={false}
          />
          <Pressable
            onPress={() => sendPrompt(input)}
            disabled={!input.trim() || thinking}
            style={[
              styles.sendBtn,
              { backgroundColor: input.trim() && !thinking ? DS.blue : 'rgba(79,142,247,0.3)' },
            ]}
            accessibilityRole="button"
            accessibilityLabel={t('ai.sendMessage')}
          >
            <Send size={16} color={DS.white} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: DS.surface },

  // Banner
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  botBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(79,142,247,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.35)',
  },
  bannerTitle: {
    color: DS.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  bannerSub: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 11,
    fontWeight: '500',
  },

  // Mode toggle
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 20,
    padding: 3,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  modeBtnActive: {
    backgroundColor: DS.blue,
  },
  modeBtnText: {
    color: DS.blueLight,
    fontSize: 11,
    fontWeight: '600',
  },
  modeBtnTextActive: { color: DS.navy },

  clearBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Messages
  scroll: { flex: 1 },
  messagesContent: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 20,
    gap: 12,
  },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowAssistant: { justifyContent: 'flex-start' },

  avatarBot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarUser: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: DS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },

  bubble: {
    maxWidth: '86%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  bubbleUser: {
    backgroundColor: DS.userBubble,
    borderBottomRightRadius: 4,
    // subtle shadow
    shadowColor: DS.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  bubbleBot: {
    backgroundColor: DS.white,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.15)',
    shadowColor: DS.navy,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  dynamicStack: { gap: 10, marginTop: 2 },

  actionsList: { gap: 6, marginTop: 2 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DS.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.2)',
    gap: 8,
  },
  actionLabel: { color: DS.navy, fontSize: 13, fontWeight: '700' },
  actionSub: { color: DS.textMuted, fontSize: 11 },

  timeLabel: { fontSize: 10, alignSelf: 'flex-end' },

  // Bottom bar
  bottomBar: {
    backgroundColor: DS.white,
    borderTopWidth: 1,
    borderTopColor: 'rgba(79,142,247,0.12)',
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 12 : 8,
    gap: 8,
  },
  chipsRow: {
    paddingHorizontal: 14,
    gap: 8,
  },
  chip: {
    backgroundColor: DS.surfaceLight,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.25)',
  },
  chipText: {
    color: DS.navy,
    fontSize: 12,
    fontWeight: '600',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    backgroundColor: DS.surface,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: 'rgba(79,142,247,0.2)',
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 6,
  },
  composerFocused: {
    borderColor: DS.blue,
    shadowColor: DS.blue,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  composerInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    color: DS.text,
    fontSize: 14,
    fontWeight: '500',
    maxHeight: 100,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
