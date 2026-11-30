import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import {
  ArrowRight,
  Sparkles,
  Square,
  User,
  Volume2,
} from 'lucide-react-native';
import Animated, {
  FadeInUp,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  buildAiAssistantReply,
  calculateMonthlyEmi,
  getLocalizedAiReply,
} from '@/data/financialJourneys';
import type { AppLanguage } from '@/i18n';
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
  synthesizeVoiceSpeech,
  uploadLoanDocument,
  type VoiceTurnResult,
  type UiComponentPayload,
} from '@/services/loanApi';
import {
  clearLoanSessionDraft,
  loadLoanSessionDraft,
  saveLoanSessionDraft,
} from '@/services/persistence';
import { useAppStore } from '@/store/useAppStore';
import { haptics } from '@/utils/haptics';
import { ChatInputBar } from './ChatInputBar';
import { DynamicComponentRegistry, type RegistryCallbacks } from './DynamicComponentRegistry';
import { LoanSaathiHero } from './LoanSaathiHero';
import { LoanMitraDynamicComponents } from './LoanMitraDynamicComponents';
import { RagLayeredAnswerCards } from './RagLayeredAnswerCards';
import { VoiceModeModal } from './VoiceModeModal';
import {
  deleteLoanMitraConversation,
  sendLoanMitraChat,
  type LoanMitraChatResponse,
} from '@/services/loanMitraApi';
import { type RagQueryResponse } from '@/services/ragApi';

// ─── Paytm AI Color Tokens ──────────────────────────────────────────────────
const DS = {
  navy: '#061B5A',
  navyDark: '#04123E',
  blue: '#0066E6',
  blueBright: '#00B8F5',
  accent: '#082D82',
  surface: '#F3F8FF',
  surfaceLight: '#EBF4FF',
  text: '#061B5A',
  textMuted: '#647696',
  white: '#FFFFFF',
};

function extractProfilePhone(text: string): { phone: string; matchedText: string } | null {
  const mentionsPhone =
    /(?:\b(?:phone|mobile|contact|telephone)\b|फोन|मोबाइल|मोबाईल|क्रमांक|(?:my|mera|meri|maza|majha|majhi)\s+number|(?:मेरा|मेरी|माझा|माझी)\s+नंबर)/iu;
  if (!mentionsPhone.test(text)) {
    return null;
  }

  const normalized = text.replace(/[०-९]/g, (digit) =>
    String(digit.charCodeAt(0) - 0x0966)
  );
  const phonePattern = /(?:\+?91[\s().-]*)?[6-9](?:[\s().-]*\d){9}/g;
  let match: RegExpExecArray | null;

  while ((match = phonePattern.exec(normalized)) !== null) {
    const before = normalized[match.index - 1] ?? '';
    const after = normalized[match.index + match[0].length] ?? '';
    if (/\d/.test(before) || /\d/.test(after)) continue;

    let digits = match[0].replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    }
    if (!/^[6-9]\d{9}$/.test(digits)) continue;

    return {
      phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
      matchedText: text.slice(match.index, match.index + match[0].length),
    };
  }

  return null;
}

function addProfilePhoneConfirmation(text: string, phone: string | null, language: AppLanguage) {
  if (!phone) return text;
  const lastFour = phone.replace(/\D/g, '').slice(-4);
  const confirmation =
    language === 'hi'
      ? `आपके प्रोफ़ाइल का ${lastFour} पर खत्म होने वाला फोन नंबर अपडेट कर दिया है।`
      : language === 'mr'
        ? `तुमच्या प्रोफाइलवरील ${lastFour} ने संपणारा फोन नंबर अपडेट केला आहे.`
        : `I updated your profile phone number ending in ${lastFour}.`;
  return `${text} ${confirmation}`.trim();
}

/** Reusable subtle per-message TTS speaker button placed in AI message footer */
function MessageSpeakerButton({
  isPlaying,
  isLoading,
  onPress,
}: {
  isPlaying: boolean;
  isLoading: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.msgSpeakerBtn,
        isPlaying && styles.msgSpeakerBtnPlaying,
        pressed && { opacity: 0.72 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={isPlaying ? 'Stop reading message' : 'Listen to AI response'}
    >
      {isLoading ? (
        <ActivityIndicator size={11} color="#0066E6" />
      ) : isPlaying ? (
        <Square size={10} color="#D9264E" fill="#D9264E" />
      ) : (
        <Volume2 size={13} color="#5B7299" strokeWidth={2.1} />
      )}
    </Pressable>
  );
}

/** Small circular Paytm badge avatar for AI messages */
function PaytmAiAvatar() {
  return (
    <View style={styles.paytmAvatar}>
      <Text style={styles.paytmAvatarText} numberOfLines={1}>
        <Text style={styles.paytmPay}>Pay</Text>
        <Text style={styles.paytmTm}>tm</Text>
      </Text>
    </View>
  );
}

/** Splits first sentence to bold key lead-in copy inside rich AI response cards */
function FormattedAiText({
  text,
  isTyping,
  emphasizeLead,
}: {
  text: string;
  isTyping: boolean;
  emphasizeLead?: boolean;
}) {
  if (!emphasizeLead || isTyping) {
    return (
      <Text style={[styles.bubbleText, { color: DS.text }]}>
        {text}
        {isTyping && <Text style={{ color: DS.blue, fontWeight: '800' }}> ▍</Text>}
      </Text>
    );
  }

  const match = text.match(/^([^.!?]+[.!?])(\s+[\s\S]*)$/);
  if (!match) {
    return <Text style={[styles.bubbleText, { color: DS.text }]}>{text}</Text>;
  }

  return (
    <Text style={[styles.bubbleText, { color: DS.text }]}>
      <Text style={styles.bubbleTextLead}>{match[1]}</Text>
      {match[2]}
    </Text>
  );
}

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
  emphasizeLead = false,
  onDone,
  onTick,
  children,
}: {
  msgId: string;
  text: string;
  shouldStream: boolean;
  emphasizeLead?: boolean;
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
        <FormattedAiText
          text={shownText}
          isTyping={isTyping}
          emphasizeLead={emphasizeLead}
        />
      )}
      {showComponents && children}
    </>
  );
}

export function AiModeView() {
  const { t, language } = useTranslation();
  const aiMessages = useAppStore((s) => s.aiMessages);
  const addAiMessage = useAppStore((s) => s.addAiMessage);
  const updateAiMessage = useAppStore((s) => s.updateAiMessage);
  const clearAiChat = useAppStore((s) => s.clearAiChat);
  const showToast = useAppStore((s) => s.showToast);
  const updateUserProfile = useAppStore((s) => s.updateUserProfile);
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
  const [selectedDemoOffer, setSelectedDemoOffer] = useState<string>('offer_gamma_001');
  const [ragMetaByText, setRagMetaByText] = useState<Record<string, RagQueryResponse>>({});
  const [dynamicRepliesByText, setDynamicRepliesByText] = useState<Record<string, LoanMitraChatResponse>>({});
  const [showDebugTrace, setShowDebugTrace] = useState(false);
  const [lastRetryAction, setLastRetryAction] = useState<(() => void) | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);

  // Centralized per-message TTS state (stops previous message when switching)
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const [loadingTtsMsgId, setLoadingTtsMsgId] = useState<string | null>(null);
  const [pendingTtsMsgId, setPendingTtsMsgId] = useState<string | null>(null);
  const ttsPlayer = useAudioPlayer(null);
  const ttsPlayerStatus = useAudioPlayerStatus(ttsPlayer);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (pendingTtsMsgId && ttsPlayerStatus.isLoaded) {
      ttsPlayer.play();
      setPendingTtsMsgId(null);
    }
  }, [pendingTtsMsgId, ttsPlayer, ttsPlayerStatus.isLoaded]);

  useEffect(() => {
    if (playingMsgId && ttsPlayerStatus.didJustFinish) {
      setPlayingMsgId(null);
    }
  }, [playingMsgId, ttsPlayerStatus.didJustFinish]);

  const handleToggleMessageTts = useCallback(
    async (msgId: string, text: string) => {
      if (!text.trim()) return;
      haptics.light();

      // If this message is currently playing, stop it immediately
      if (playingMsgId === msgId) {
        try {
          ttsPlayer.pause();
        } catch {
          // ignore
        }
        setPendingTtsMsgId(null);
        setPlayingMsgId(null);
        return;
      }

      // Stop any previously playing message first
      if (playingMsgId) {
        try {
          ttsPlayer.pause();
        } catch {
          // ignore
        }
        setPendingTtsMsgId(null);
        setPlayingMsgId(null);
      }

      setLoadingTtsMsgId(msgId);
      try {
        const tts = await synthesizeVoiceSpeech(text, language);
        if (!tts.audio_base64) throw new Error('Voice service returned empty audio data.');
        const dataUri = `data:${tts.content_type};base64,${tts.audio_base64}`;
        ttsPlayer.replace(dataUri);
        setLoadingTtsMsgId(null);
        setPlayingMsgId(msgId);
        setPendingTtsMsgId(msgId);
      } catch (error) {
        setLoadingTtsMsgId(null);
        setPlayingMsgId(null);
        showToast(error instanceof Error ? error.message : 'Voice playback failed. Check your backend connection.', 'info');
      }
    },
    [language, playingMsgId, showToast, ttsPlayer]
  );

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardOpen(true);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);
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
    async (
      convId: string,
      appId: string | null,
      step: string,
      progressLanguage: AppLanguage = language
    ) => {
      setConversationId(convId);
      setApplicationId(appId);
      setWorkflowStep(step);
      await saveLoanSessionDraft({
        conversationId: convId,
        applicationId: appId,
        workflowStep: step,
        language: progressLanguage,
        lastUpdatedAt: new Date().toISOString(),
      });
    },
    [language]
  );

  const ensureConversation = useCallback(async (
    conversationLanguage: AppLanguage = language
  ): Promise<string> => {
    if (conversationId) return conversationId;
    if (isBackendConfigured()) {
      const created = await createConversation(conversationLanguage, applicationId);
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

  const activeCustomerId = user.name.toLowerCase().includes('ramesh')
    ? 'cust_ramesh'
    : user.name.toLowerCase().includes('sunita')
      ? 'cust_sunita'
      : 'cust_imran';

  const dispatchLoanMitraTurn = useCallback(
    async (
      text: string,
      actionId?: string,
      simOverrides?: Record<string, number>,
      offerIdOverride?: string,
    ): Promise<string | null> => {
      const trimmed = text.trim();
      if (!trimmed || thinking) return null;

      haptics.light();
      addAiMessage({ role: 'user', text: trimmed });
      setInput('');
      setThinking(true);
      scrollToEnd();

      try {
        if (!isBackendConfigured()) {
          handleLocalFallbackPrompt(trimmed);
          return null;
        }
        const offerToUse = offerIdOverride || selectedDemoOffer;
        if (offerIdOverride) setSelectedDemoOffer(offerIdOverride);
        const chatRes = await sendLoanMitraChat({
          conversation_id: conversationId || `conv_${activeCustomerId}`,
          customer_id: activeCustomerId,
          message: trimmed,
          action_id: actionId ?? null,
          selected_offer_id: offerToUse,
          sim_overrides: simOverrides ?? null,
        });
        setDynamicRepliesByText((prev) => ({ ...prev, [chatRes.message]: chatRes }));
        addAiMessage({
          role: 'assistant',
          text: chatRes.message,
          applicationId,
        });
        haptics.selection();
        return chatRes.message;
      } catch (err) {
        const errText =
          err instanceof Error
            ? `Could not reach LoanMitra backend (${err.message}). Your conversation history is preserved—please retry.`
            : 'Could not reach LoanMitra backend. Please retry.';
        addAiMessage({
          role: 'assistant',
          text: errText,
          applicationId,
        });
        return errText;
      } finally {
        setThinking(false);
        scrollToEnd();
      }
    },
    [
      activeCustomerId,
      addAiMessage,
      applicationId,
      conversationId,
      handleLocalFallbackPrompt,
      scrollToEnd,
      selectedDemoOffer,
      thinking,
    ]
  );

  const sendPrompt = useCallback(
    (text: string) => {
      dispatchLoanMitraTurn(text);
    },
    [dispatchLoanMitraTurn]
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

  const latestAssistantMessage = [...aiMessages]
    .reverse()
    .find((m) => m.role === 'assistant');

  const latestUiMessageId = [...aiMessages]
    .reverse()
    .find((m) => m.uiComponents && m.uiComponents.length > 0)?.id;
  const liveVoiceComponents = [...aiMessages]
    .reverse()
    .find((m) => m.role === 'assistant' && m.uiComponents?.length)?.uiComponents ?? [];

  const handleClearChat = useCallback(() => {
    try {
      ttsPlayer.pause();
    } catch {
      // ignore
    }
    const targetConvId = conversationId || `conv_${activeCustomerId}`;
    setPendingTtsMsgId(null);
    setPlayingMsgId(null);
    setLoadingTtsMsgId(null);
    clearAiChat();
    setApplicationId(null);
    setConversationId(`conv_${activeCustomerId}_${Date.now()}`);
    setWorkflowStep('IDLE');
    void clearLoanSessionDraft();
    void deleteLoanMitraConversation(targetConvId).catch(() => {});
    showToast(t('ai.chatReset'), 'info');
  }, [activeCustomerId, clearAiChat, conversationId, showToast, t, ttsPlayer]);

  // Used by full-screen Live Voice Mode: runs the real AI turn & returns the AI reply text for spoken playback
  const handleLiveVoiceTurn = useCallback(
    async (spokenText: string, turnLanguage: AppLanguage): Promise<VoiceTurnResult | null> => {
      const trimmed = spokenText.trim();
      if (!trimmed) return { text: '', uiComponents: [] };

      const extractedPhone = extractProfilePhone(trimmed);
      let updatedPhone: string | null = null;
      if (extractedPhone) {
        const currentDigits = user.phone.replace(/\D/g, '');
        const newDigits = extractedPhone.phone.replace(/\D/g, '');
        if (currentDigits !== newDigits) {
          updateUserProfile({ phone: extractedPhone.phone });
          updatedPhone = extractedPhone.phone;
        }
      }

      addAiMessage({ role: 'user', text: trimmed });
      scrollToEnd();

      const requestText = extractedPhone
        ? trimmed.replace(extractedPhone.matchedText, '[phone number saved to profile]')
        : trimmed;

      const addAssistantResponse = (
        text: string,
        uiComponents: UiComponentPayload[] = [],
        applicationIdValue?: string | null,
        actions?: { label: string; route: string; subtitle?: string | null }[]
      ): VoiceTurnResult => {
        const confirmedText = addProfilePhoneConfirmation(text, updatedPhone, turnLanguage);
        addAiMessage({
          role: 'assistant',
          text: confirmedText,
          uiComponents,
          applicationId: applicationIdValue,
          actions: actions?.map((action) => ({
            label: action.label,
            route: action.route as import('expo-router').Href,
            subtitle: action.subtitle ?? undefined,
          })),
        });
        scrollToEnd();
        return { text: confirmedText, uiComponents };
      };

      if (!isBackendConfigured()) {
        const localReply = buildAiAssistantReply(requestText, turnLanguage);
        return addAssistantResponse(localReply.text);
      }

      try {
        const chatRes = await sendLoanMitraChat({
          conversation_id: conversationId || `conv_${activeCustomerId}`,
          customer_id: activeCustomerId,
          message: requestText,
          selected_offer_id: selectedDemoOffer,
        });
        setDynamicRepliesByText((prev) => ({ ...prev, [chatRes.message]: chatRes }));
        return addAssistantResponse(chatRes.message, [], applicationId);
      } catch {
        const localReply = buildAiAssistantReply(requestText, turnLanguage);
        return addAssistantResponse(localReply.text);
      }
    },
    [
      activeCustomerId,
      addAiMessage,
      applicationId,
      conversationId,
      scrollToEnd,
      selectedDemoOffer,
      updateUserProfile,
      user.phone,
    ]
  );

  return (
    <LinearGradient
      colors={['#F3F8FF', '#EAF3FF', '#F5F9FF']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.pageBg}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 115 : 20}
      >
        {/* ── LoanSaathi AI Hero Banner ───────────────────────────── */}
        <LoanSaathiHero
          loanMode={loanMode}
          onChangeLoanMode={setLoanMode}
          onClearChat={handleClearChat}
          applicationId={applicationId}
          workflowStep={workflowStep}
          clearLabel={t('ai.clearChat')}
        />

        {/* ── Messages Feed (independently scrollable) ────────────── */}
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.messagesContent}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          showsVerticalScrollIndicator={true}
          bounces
        >
          {aiMessages.map((msg) => {
            const isUser = msg.role === 'user';
            const resolvedIntent = msg.intent;
            const localized = resolvedIntent ? getLocalizedAiReply(resolvedIntent, language) : null;
            const isInitialGreeting =
              msg.id === 'ai-welcome' || msg.id.startsWith('ai-reset-');
            const displayText =
              isInitialGreeting
                ? t('ai.chatGreeting')
                : localized && !msg.uiComponents?.length
                  ? localized.text
                  : msg.text;
            const displayActions =
              localized && !msg.uiComponents?.length ? localized.actions : msg.actions;
            const hasRichCard = !isUser && Boolean(msg.uiComponents && msg.uiComponents.length > 0);

            if (hasRichCard) {
              return (
                <Animated.View
                  key={msg.id}
                  entering={FadeInUp.duration(260)}
                  style={styles.richCardWrap}
                >
                  <View style={styles.richCard}>
                    <View style={styles.richCardTextRow}>
                      <View style={styles.richSparkleIcon}>
                        <Sparkles size={16} color="#0088FF" strokeWidth={2.2} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <StreamingMessageContent
                          msgId={msg.id}
                          text={displayText || ''}
                          shouldStream={!streamedIdsRef.current.has(msg.id)}
                          emphasizeLead
                          onDone={markStreamDone}
                          onTick={scrollToEnd}
                        >
                          <View />
                        </StreamingMessageContent>
                      </View>
                    </View>

                    {/* Dynamic components inside the elevated AI response card */}
                    <View style={styles.dynamicStack}>
                      {msg.uiComponents!.map((comp) => (
                        <DynamicComponentRegistry
                          key={comp.id}
                          component={comp}
                          callbacks={registryCallbacks}
                          disabled={msg.id !== latestUiMessageId || thinking}
                        />
                      ))}
                    </View>

                    {/* Footer row: timestamp + subtle per-message speaker button */}
                    <View style={styles.aiFooterRow}>
                      <Text style={[styles.timeLabel, { color: DS.textMuted }]}>
                        {msg.timestamp}
                      </Text>
                      {Boolean(displayText) && (
                        <MessageSpeakerButton
                          isPlaying={playingMsgId === msg.id}
                          isLoading={loadingTtsMsgId === msg.id}
                          onPress={() => void handleToggleMessageTts(msg.id, displayText || '')}
                        />
                      )}
                    </View>
                  </View>
                </Animated.View>
              );
            }

            return (
              <Animated.View
                key={msg.id}
                entering={FadeInUp.duration(220)}
                style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAssistant]}
              >
                {!isUser && <PaytmAiAvatar />}

                {isUser ? (
                  <LinearGradient
                    colors={['#0B3B91', '#061B5A']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.bubble, styles.bubbleUser]}
                  >
                    {Boolean(displayText) && (
                      <Text style={[styles.bubbleText, { color: DS.white }]}>
                        {displayText}
                      </Text>
                    )}
                    <Text style={[styles.timeLabel, { color: 'rgba(219, 234, 254, 0.72)' }]}>
                      {msg.timestamp}
                    </Text>
                  </LinearGradient>
                ) : (
                  <View style={[styles.bubble, styles.bubbleBot]}>
                    <StreamingMessageContent
                      msgId={msg.id}
                      text={displayText || ''}
                      shouldStream={!streamedIdsRef.current.has(msg.id)}
                      onDone={markStreamDone}
                      onTick={scrollToEnd}
                    >
                      {dynamicRepliesByText[msg.text] && (
                        <>
                          <LoanMitraDynamicComponents
                            components={dynamicRepliesByText[msg.text].components}
                            disabled={msg.id !== latestAssistantMessage?.id || thinking}
                            onUploadFile={registryCallbacks.onUploadFile}
                            onAction={(actionId, label) => dispatchLoanMitraTurn(label, actionId)}
                            onSimulateChange={(overrides) =>
                              dispatchLoanMitraTurn(
                                `Simulate with ${Object.entries(overrides).map(([k, v]) => `${k}=${v}`).join(', ')}`,
                                undefined,
                                overrides,
                              )
                            }
                            onSelectOfferAudit={(oid) =>
                              dispatchLoanMitraTurn('Isme koi catch hai?', 'audit_offer', undefined, oid)
                            }
                          />
                          {showDebugTrace && dynamicRepliesByText[msg.text].debug && (
                            <View style={{ marginTop: 6, padding: 6, borderRadius: 6, backgroundColor: '#F1F5F9' }}>
                              <Text style={{ fontSize: 9.5, color: '#475569' }}>
                                intent={dynamicRepliesByText[msg.text].debug?.routed_intent} | stage={dynamicRepliesByText[msg.text].journey_stage} | tools={dynamicRepliesByText[msg.text].debug?.tools_invoked.join(',')} | chunks={dynamicRepliesByText[msg.text].debug?.chunk_count} | llm={String(dynamicRepliesByText[msg.text].debug?.used_llm)}
                              </Text>
                            </View>
                          )}
                        </>
                      )}
                      {ragMetaByText[msg.text] && (
                        <RagLayeredAnswerCards
                          sourceCards={ragMetaByText[msg.text].source_cards}
                          citations={ragMetaByText[msg.text].citations}
                          auditFindings={ragMetaByText[msg.text].audit_findings}
                          evidenceStatus={ragMetaByText[msg.text].evidence_status}
                        />
                      )}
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

                    <View style={styles.aiFooterRow}>
                      <Text style={[styles.timeLabel, { color: DS.textMuted }]}>
                        {msg.timestamp}
                      </Text>
                      {Boolean(displayText) && (
                        <MessageSpeakerButton
                          isPlaying={playingMsgId === msg.id}
                          isLoading={loadingTtsMsgId === msg.id}
                          onPress={() => void handleToggleMessageTts(msg.id, displayText || '')}
                        />
                      )}
                    </View>
                  </View>
                )}

                {isUser && (
                  <View style={styles.avatarUser}>
                    <User size={13} color={DS.white} strokeWidth={2.2} />
                  </View>
                )}
              </Animated.View>
            );
          })}

          {thinking && (
            <View style={[styles.msgRow, styles.msgRowAssistant]}>
              <PaytmAiAvatar />
              <View style={[styles.bubble, styles.bubbleBot]}>
                <TypingDots />
              </View>
            </View>
          )}
        </ScrollView>

        {/* ── ChatGPT-Style Dynamic Composer ─────── */}
        <View style={styles.bottomDock}>
          <ChatInputBar
            value={input}
            onChangeText={setInput}
            onSend={() => sendPrompt(input)}
            onSendVoiceMessage={(spokenText) => setInput(spokenText)}
            onOpenVoiceMode={() => {
              if (playingMsgId) {
                try {
                  ttsPlayer.pause();
                } catch {
                  // ignore
                }
                setPlayingMsgId(null);
              }
              setVoiceModeOpen(true);
            }}
            placeholder={
              loanMode === 'customer'
                ? 'Ask about loans, documents, EMI...'
                : 'Ask about merchant financing...'
            }
            disabled={thinking}
            sendLabel={t('ai.sendMessage')}
            language={language}
            onError={(errMsg) => showToast(errMsg, 'info')}
          />
        </View>
      </KeyboardAvoidingView>

      {/* ── Full-Screen Live Voice Conversation Mode ────────────── */}
      <VoiceModeModal
        visible={voiceModeOpen}
        language={language}
        onChangeLanguage={setLanguage}
        onClose={() => setVoiceModeOpen(false)}
        onProcessVoiceTurn={handleLiveVoiceTurn}
        assistantMessage={
          latestAssistantMessage
            ? { id: latestAssistantMessage.id, text: latestAssistantMessage.text }
            : null
        }
        components={liveVoiceComponents}
        dynamicComponents={
          latestAssistantMessage
            ? dynamicRepliesByText[latestAssistantMessage.text]?.components ?? []
            : []
        }
        onDynamicAction={(actionId, label) => dispatchLoanMitraTurn(label, actionId)}
        onSelectOfferAudit={(oid) =>
          dispatchLoanMitraTurn('Are there any hidden charges?', 'audit_offer', undefined, oid)
        }
        registryCallbacks={registryCallbacks}
        componentsDisabled={thinking}
        onError={(errMsg) => showToast(errMsg, 'info')}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  pageBg: {
    flex: 1,
  },
  container: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },

  // Messages feed
  scroll: {
    flex: 1,
    minHeight: 0,
  },
  messagesContent: {
    flexGrow: 1,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 11,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  msgRowUser: { justifyContent: 'flex-end' },
  msgRowAssistant: { justifyContent: 'flex-start' },

  paytmAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E1ECFA',
    shadowColor: '#0B3B91',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
    flexShrink: 0,
  },
  paytmAvatarText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  paytmPay: {
    color: '#061B5A',
  },
  paytmTm: {
    color: '#00B8F5',
  },
  avatarUser: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#061B5A',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    shadowColor: '#061B5A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },

  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 11,
    gap: 5,
  },
  bubbleUser: {
    borderBottomRightRadius: 6,
    shadowColor: '#061B5A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  bubbleBot: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: '#E4EEFC',
    shadowColor: '#0B3B91',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20.5,
    fontWeight: '500',
  },
  bubbleTextLead: {
    fontWeight: '800',
    color: '#061B5A',
  },

  // Rich AI Response Card (holds assistant copy + Document Verification / Loan cards)
  richCardWrap: {
    width: '100%',
  },
  richCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 15,
    gap: 13,
    borderWidth: 1,
    borderColor: '#E1ECFA',
    shadowColor: '#0B3B91',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
  richCardTextRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  richSparkleIcon: {
    marginTop: 2,
  },
  dynamicStack: { gap: 10 },

  actionsList: { gap: 6, marginTop: 4 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF5FF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D4E6FF',
    gap: 8,
  },
  actionLabel: { color: DS.navy, fontSize: 13, fontWeight: '700' },
  actionSub: { color: DS.textMuted, fontSize: 11 },

  timeLabel: { fontSize: 10.5, alignSelf: 'flex-end', fontWeight: '500' },

  // Per-message AI footer (timestamp + subtle speaker button, zero overlap)
  aiFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 4,
    paddingTop: 2,
  },
  msgSpeakerBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F1F6FE',
    borderWidth: 1,
    borderColor: '#E1ECFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgSpeakerBtnPlaying: {
    backgroundColor: '#FFF1F4',
    borderColor: 'rgba(217, 38, 78, 0.35)',
  },

  // Bottom dock (Compact Quick Actions + Floating Input)
  bottomDock: {
    flexShrink: 0,
    paddingTop: 4,
  },
});
