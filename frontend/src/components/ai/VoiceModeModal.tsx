import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  AudioLines,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Sparkles,
} from 'lucide-react-native';
import type { AppLanguage } from '@/i18n';
import {
  synthesizeVoiceSpeech,
  transcribeVoiceAudio,
  type UiComponentPayload,
  type VoiceTurnResult,
} from '@/services/loanApi';
import { haptics } from '@/utils/haptics';
import { DynamicComponentRegistry, type RegistryCallbacks } from './DynamicComponentRegistry';
import { LoanMitraDynamicComponents } from './LoanMitraDynamicComponents';
import type { DynamicComponentItem } from '@/services/loanMitraApi';

type LiveVoiceState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'muted';

interface VoiceModeModalProps {
  visible: boolean;
  language: AppLanguage;
  onChangeLanguage?: (lang: AppLanguage) => void;
  onClose: () => void;
  onProcessVoiceTurn: (
    spokenText: string,
    language: AppLanguage
  ) => Promise<VoiceTurnResult | null>;
  assistantMessage: { id: string; text: string } | null;
  components: UiComponentPayload[];
  dynamicComponents?: DynamicComponentItem[];
  onDynamicAction?: (actionId: string, label: string) => Promise<string | null> | void;
  onSelectOfferAudit?: (offerId: string) => Promise<string | null> | void;
  registryCallbacks: RegistryCallbacks;
  componentsDisabled?: boolean;
  onError?: (msg: string) => void;
}

const LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'mr', label: 'मरा' },
];

function getDetectedLanguage(
  code: string | undefined,
  text: string,
  fallback: AppLanguage
): AppLanguage {
  const normalized = code?.toLowerCase();
  if (normalized === 'eng' || normalized?.startsWith('en')) return 'en';
  if (normalized === 'hin' || normalized?.startsWith('hi')) return 'hi';
  if (normalized === 'mar' || normalized?.startsWith('mr')) return 'mr';
  return getTextLanguage(text, fallback);
}

function getTextLanguage(text: string, fallback: AppLanguage): AppLanguage {
  if (/[\u0900-\u097f]/.test(text)) {
    if (/(आहे|नाही|मला|माझा|माझी|तुम्ही|काय|करते|करतो)/u.test(text)) return 'mr';
    if (/(है|नहीं|मुझे|मेरा|मेरी|आपका|क्या|करूँ|करना)/u.test(text)) return 'hi';
    return fallback === 'mr' ? 'mr' : 'hi';
  }

  const latinText = text.toLowerCase();
  if (/\b(mujhe|mera|meri|hai|nahi|chahiye|kya|aap|karna)\b/.test(latinText)) return 'hi';
  if (/\b(mala|majha|maza|majhi|aahe|pahije|tumhi|karaycha)\b/.test(latinText)) return 'mr';
  if (/[a-z]/i.test(text)) return 'en';
  return fallback;
}

export function VoiceModeModal({
  visible,
  language,
  onChangeLanguage,
  onClose,
  onProcessVoiceTurn,
  assistantMessage,
  components,
  dynamicComponents = [],
  onDynamicAction,
  onSelectOfferAudit,
  registryCallbacks,
  componentsDisabled = false,
  onError,
}: VoiceModeModalProps) {
  const [state, setState] = useState<LiveVoiceState>('idle');
  const [muted, setMuted] = useState(false);
  const [userCaption, setUserCaption] = useState('');
  const [aiCaption, setAiCaption] = useState('Hi! I’m LoanSaathi. What can I help you with today?');
  const [displayedAiCaption, setDisplayedAiCaption] = useState('Hi! I’m LoanSaathi. What can I help you with today?');
  const [statusNote, setStatusNote] = useState('Tap the orb or start speaking');
  const [pendingPlayback, setPendingPlayback] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [manualInput, setManualInput] = useState('');

  const activeSessionRef = useRef(false);
  const mutedRef = useRef(false);
  const autoMutedForResponseRef = useRef(false);
  const stateRef = useRef<LiveVoiceState>('idle');
  const silenceTicksRef = useRef(0);
  const heardSpeechRef = useRef(false);
  const speechPlaybackStartedRef = useRef(false);
  const playbackFinishedRef = useRef<(() => void) | null>(null);
  const voiceTurnIndexRef = useRef(0);
  const turnGenerationRef = useRef(0);
  const voiceTurnInProgressRef = useRef(false);
  const voiceLanguageLockedRef = useRef(false);
  const lastAssistantMessageIdRef = useRef<string | null>(null);
  const wasVisibleRef = useRef(false);
  const onErrorRef = useRef(onError);
  const onProcessVoiceTurnRef = useRef(onProcessVoiceTurn);
  const onChangeLanguageRef = useRef(onChangeLanguage);
  const onCloseRef = useRef(onClose);
  const languageRef = useRef(language);

  useEffect(() => {
    onErrorRef.current = onError;
    onProcessVoiceTurnRef.current = onProcessVoiceTurn;
    onChangeLanguageRef.current = onChangeLanguage;
    onCloseRef.current = onClose;
    languageRef.current = language;
  }, [language, onChangeLanguage, onClose, onError, onProcessVoiceTurn]);

  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(recorder, 250);
  const player = useAudioPlayer(null);
  const playerStatus = useAudioPlayerStatus(player);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!visible) {
      wasVisibleRef.current = false;
      return;
    }
    if (!wasVisibleRef.current) {
      wasVisibleRef.current = true;
      lastAssistantMessageIdRef.current = assistantMessage?.id ?? null;
    }
  }, [assistantMessage?.id, visible]);

  useEffect(() => {
    if (!pendingPlayback || !playerStatus.isLoaded || !activeSessionRef.current) return;
    speechPlaybackStartedRef.current = false;
    player.play();
    setPendingPlayback(false);
    setState('speaking');
    setStatusNote('LoanSaathi AI is speaking… Tap the orb to interrupt');
  }, [pendingPlayback, player, playerStatus.isLoaded]);

  useEffect(() => {
    if (state === 'speaking' && playerStatus.playing) {
      speechPlaybackStartedRef.current = true;
    }
  }, [playerStatus.playing, state]);

  // Word-by-word ChatGPT-style streaming subtitles
  useEffect(() => {
    const words = aiCaption.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 1) {
      setDisplayedAiCaption(aiCaption);
      return;
    }
    setDisplayedAiCaption(words[0]);
    let idx = 1;
    const timer = setInterval(() => {
      idx += 1;
      if (idx >= words.length) {
        setDisplayedAiCaption(aiCaption);
        clearInterval(timer);
      } else {
        setDisplayedAiCaption(words.slice(0, idx).join(' '));
      }
    }, 48);
    return () => clearInterval(timer);
  }, [aiCaption]);

  // Orb animations
  const orbScale = useSharedValue(1);
  const ring1Scale = useSharedValue(1);
  const ring2Scale = useSharedValue(1);

  useEffect(() => {
    if (state === 'listening') {
      orbScale.value = withRepeat(
        withSequence(withTiming(1.07, { duration: 700 }), withTiming(0.97, { duration: 700 })),
        -1,
        true
      );
      ring1Scale.value = withRepeat(
        withSequence(withTiming(1.36, { duration: 1100 }), withTiming(1, { duration: 1100 })),
        -1,
        false
      );
      ring2Scale.value = withRepeat(
        withSequence(withTiming(1.62, { duration: 1400 }), withTiming(1.05, { duration: 1400 })),
        -1,
        false
      );
    } else if (state === 'speaking') {
      orbScale.value = withRepeat(
        withSequence(withTiming(1.1, { duration: 360 }), withTiming(0.95, { duration: 360 })),
        -1,
        true
      );
      ring1Scale.value = withRepeat(
        withSequence(withTiming(1.42, { duration: 520 }), withTiming(1.04, { duration: 520 })),
        -1,
        true
      );
      ring2Scale.value = withTiming(1.15, { duration: 300 });
    } else if (state === 'thinking') {
      orbScale.value = withRepeat(
        withSequence(withTiming(1.04, { duration: 480 }), withTiming(0.96, { duration: 480 })),
        -1,
        true
      );
      ring1Scale.value = withTiming(1.15, { duration: 300 });
      ring2Scale.value = withTiming(1, { duration: 300 });
    } else {
      orbScale.value = withTiming(1, { duration: 250 });
      ring1Scale.value = withTiming(1, { duration: 250 });
      ring2Scale.value = withTiming(1, { duration: 250 });
    }
  }, [state, orbScale, ring1Scale, ring2Scale]);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));
  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1Scale.value }],
    opacity: state === 'listening' || state === 'speaking' ? 0.35 : 0.12,
  }));
  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2Scale.value }],
    opacity: state === 'listening' ? 0.2 : 0.06,
  }));

  // Elapsed timer while listening
  useEffect(() => {
    if (state !== 'listening') return;
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [state]);

  const startListening = useCallback(async () => {
    if (!activeSessionRef.current || mutedRef.current) return;
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setStatusNote('Microphone permission is required for Voice Mode.');
        setState('muted');
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        shouldRouteThroughEarpiece: false,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      silenceTicksRef.current = 0;
      heardSpeechRef.current = false;
      setElapsedSec(0);
      stateRef.current = 'listening';
      setState('listening');
      setStatusNote('Listening… Just pause when you’re finished');
    } catch {
      setState('idle');
      setStatusNote('Tap the orb to start speaking');
      onErrorRef.current?.('Could not start microphone in Voice Mode.');
    }
  }, [recorder]);

  const playAssistantSpeech = useCallback(async (
    text: string,
    speechLanguage: AppLanguage = language
  ) => {
    const tts = await synthesizeVoiceSpeech(text, speechLanguage);
    if (!activeSessionRef.current) return;
    if (!tts.audio_base64) throw new Error('Voice service returned empty audio data.');
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
      shouldRouteThroughEarpiece: false,
    });
    speechPlaybackStartedRef.current = false;
    player.replace(`data:${tts.content_type};base64,${tts.audio_base64}`);
    setPendingPlayback(true);
  }, [language, player]);

  const startListeningRef = useRef(startListening);
  const playAssistantSpeechRef = useRef(playAssistantSpeech);
  useEffect(() => {
    startListeningRef.current = startListening;
    playAssistantSpeechRef.current = playAssistantSpeech;
  }, [playAssistantSpeech, startListening]);

  const speakExternalAssistantMessage = useCallback(async (text: string) => {
    if (!activeSessionRef.current || !text.trim()) return;
    turnGenerationRef.current += 1;
    playbackFinishedRef.current?.();
    playbackFinishedRef.current = null;
    if (recorderState.isRecording) {
      await recorder.stop();
    }
    try {
      player.pause();
    } catch {
      // The player may already be stopped.
    }
    setPendingPlayback(false);
    const speechLanguage = languageRef.current;
    languageRef.current = speechLanguage;
    autoMutedForResponseRef.current = true;
    setMuted(true);
    mutedRef.current = true;
    setAiCaption(text);
    stateRef.current = 'thinking';
    setState('thinking');
    setStatusNote('One moment — let me guide you through this step…');
    await playAssistantSpeechRef.current(text, speechLanguage);
  }, [player, recorder, recorderState.isRecording]);

  useEffect(() => {
    if (!visible || !activeSessionRef.current || !assistantMessage) return;
    if (assistantMessage.id === lastAssistantMessageIdRef.current) return;
    lastAssistantMessageIdRef.current = assistantMessage.id;
    const text = assistantMessage.text.trim();
    if (
      !text ||
      voiceTurnInProgressRef.current ||
      text === aiCaption.trim()
    ) return;
    void speakExternalAssistantMessage(text).catch((error) => {
      if (!activeSessionRef.current) return;
      const message = error instanceof Error ? error.message : 'Voice response failed.';
      stateRef.current = 'idle';
      setState('idle');
      setStatusNote(message);
      onErrorRef.current?.(message);
    });
  }, [aiCaption, assistantMessage, speakExternalAssistantMessage, visible]);

  const getNaturalLeadIn = useCallback((
    spoken: string,
    turnIndex: number,
    turnLanguage: AppLanguage
  ) => {
    const text = spoken.toLowerCase();
    const choose = (phrases: string[]) => phrases[turnIndex % phrases.length];
    if (turnLanguage === 'hi') {
      if (/\b(emi|interest|rate|tenure|monthly|repayment|calculate)\b/.test(text)) {
        return choose([
          'बिल्कुल, मैं आपके लिए इसका हिसाब लगा देती हूँ। ',
          'हाँ, चलिए इसका हिसाब देखते हैं। ',
        ]);
      }
      if (/\b(pan|aadhaar|aadhar|kyc|document|upload)\b/.test(text)) {
        return choose([
          'समझ गई। मैं दस्तावेज़ और सत्यापन देखती हूँ। ',
          'ठीक है, मैं इसकी जानकारी देख लेती हूँ। ',
        ]);
      }
      return choose([
        'हाँ, समझ गई। मैं आपकी मदद करती हूँ। ',
        'बिल्कुल, चलिए देखते हैं। ',
      ]);
    }
    if (turnLanguage === 'mr') {
      if (/\b(emi|interest|rate|tenure|monthly|repayment|calculate)\b/.test(text)) {
        return choose([
          'नक्की, मी याचा हिशोब करून सांगते. ',
          'हो, चला याचा हिशोब पाहूया. ',
        ]);
      }
      if (/\b(pan|aadhaar|aadhar|kyc|document|upload)\b/.test(text)) {
        return choose([
          'समजलं. मी कागदपत्रं आणि पडताळणी तपासते. ',
          'ठीक आहे, मी याची माहिती पाहते. ',
        ]);
      }
      return choose([
        'हो, समजलं. मी मदत करते. ',
        'नक्की, चला पाहूया. ',
      ]);
    }
    if (/\b(pan|aadhaar|aadhar|kyc|document|upload|digilocker)\b/.test(text)) {
      return choose([
        'Got it. Let me check the document and verification details. ',
        'Sure, I’ll take a look at those details. ',
      ]);
    }
    if (/\b(emi|interest|rate|tenure|monthly|repayment|calculate|calculation)\b/.test(text)) {
      return choose([
        'Sure, let me work that out for you. ',
        'I’ve got you. Let me run through the numbers. ',
      ]);
    }
    if (/\b(apply|application|loan|eligible|eligibility|amount|borrow)\b/.test(text)) {
      return choose([
        'Absolutely. Let’s work through that together. ',
        'I can help with that. Let me check your options. ',
      ]);
    }
    if (/\b(hello|hi|hey|good morning|good evening)\b/.test(text)) {
      return 'Hey! Good to hear from you. ';
    }
    return choose([
      'Got you. Let me think that through. ',
      'Okay, let me work through that with you. ',
    ]);
  }, []);

  const processUserTurn = useCallback(async (
    text: string,
    turnLanguage: AppLanguage
  ) => {
    if (!activeSessionRef.current) return;

    const turnGeneration = ++turnGenerationRef.current;
    stateRef.current = 'thinking';
    setState('thinking');
    setStatusNote('I’m on it…');
    const leadIn = getNaturalLeadIn(text, voiceTurnIndexRef.current++, turnLanguage);
    setAiCaption(leadIn.trim());
    voiceTurnInProgressRef.current = true;

    try {
      let replyFailed = false;
      let replyFailure: unknown;
      const replyPromise = onProcessVoiceTurnRef.current(text, turnLanguage).catch((error) => {
        replyFailed = true;
        replyFailure = error;
        return null;
      });
      let leadInFailed = false;
      await new Promise<void>((resolve) => {
        playbackFinishedRef.current = resolve;
        void playAssistantSpeechRef.current(leadIn.trim(), turnLanguage).catch((error) => {
          playbackFinishedRef.current = null;
          leadInFailed = true;
          onErrorRef.current?.(
            error instanceof Error ? error.message : 'Could not play the voice acknowledgement.'
          );
          resolve();
        });
      });
      if (!activeSessionRef.current || turnGeneration !== turnGenerationRef.current) return;

      stateRef.current = 'thinking';
      setState('thinking');
      setStatusNote(leadInFailed ? 'Preparing your answer…' : 'Putting that together…');
      const reply = await replyPromise;
      if (replyFailed) throw replyFailure;
      if (!activeSessionRef.current || turnGeneration !== turnGenerationRef.current) return;
      if (!reply?.text) {
        setStatusNote('Ready — speak or type whenever you’re ready');
        if (!mutedRef.current) void startListeningRef.current();
        return;
      }

      setAiCaption(reply.text);
      const isFarewell = /you'?re welcome|best of luck|take care/i.test(reply.text);
      if (isFarewell) {
        autoMutedForResponseRef.current = false;
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 6000);
          playbackFinishedRef.current = () => {
            clearTimeout(timer);
            resolve();
          };
          void playAssistantSpeechRef.current(reply.text, turnLanguage).catch(() => {
            clearTimeout(timer);
            playbackFinishedRef.current = null;
            resolve();
          });
        });
        if (activeSessionRef.current) {
          onCloseRef.current();
        }
        return;
      }
      await playAssistantSpeechRef.current(reply.text, turnLanguage);
    } catch (error) {
      if (!activeSessionRef.current) return;
      playbackFinishedRef.current = null;
      setPendingPlayback(false);
      setStatusNote(error instanceof Error ? error.message : 'Voice response failed.');
      stateRef.current = 'idle';
      setState('idle');
      onErrorRef.current?.(error instanceof Error ? error.message : 'Voice response failed.');
    } finally {
      voiceTurnInProgressRef.current = false;
    }
  }, [getNaturalLeadIn]);

  const stopAndRespond = useCallback(async () => {
    if (stateRef.current !== 'listening') return;
    stateRef.current = 'thinking';
    setState('thinking');
    setStatusNote('Processing your voice…');
    // Dynamically mute mic while AI response is loading & speaking
    autoMutedForResponseRef.current = true;
    setMuted(true);
    mutedRef.current = true;
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri || !activeSessionRef.current) {
        if (activeSessionRef.current && !mutedRef.current) {
          void startListeningRef.current();
        }
        return;
      }

      const stt = await transcribeVoiceAudio(uri, languageRef.current);
      if (!activeSessionRef.current) return;

      const spoken = stt.text?.trim();
      if (!spoken) {
        setStatusNote('Didn’t catch that — listening again…');
        if (!mutedRef.current) {
          void startListeningRef.current();
        } else {
          setState('muted');
        }
        return;
      }

      // Stick strictly to the user-selected language unless the user taps a language pill
      const turnLanguage = languageRef.current;
      setUserCaption(spoken);
      await processUserTurn(spoken, turnLanguage);
    } catch (error) {
      if (!activeSessionRef.current) return;
      setStatusNote(error instanceof Error ? error.message : 'Voice transcription failed. Check your backend connection.');
      stateRef.current = 'idle';
      setState('idle');
      onErrorRef.current?.(error instanceof Error ? error.message : 'Voice transcription failed. Check your backend connection.');
    }
  }, [processUserTurn, recorder]);

  const handleComposerFocus = useCallback(() => {
    if (stateRef.current === 'speaking') {
      turnGenerationRef.current += 1;
      playbackFinishedRef.current?.();
      playbackFinishedRef.current = null;
      player.pause();
      setPendingPlayback(false);
    }

    if (stateRef.current === 'listening' && recorderState.isRecording) {
      silenceTicksRef.current = 0;
      heardSpeechRef.current = false;
      void recorder.stop().catch((error) => {
        onErrorRef.current?.(
          error instanceof Error ? error.message : 'Could not pause microphone for typing.'
        );
      });
    }

    stateRef.current = 'idle';
    setState('idle');
    setStatusNote('Type a message — your call stays active');
  }, [player, recorder, recorderState.isRecording]);

  const handleSendText = useCallback(() => {
    const text = manualInput.trim();
    if (!text || state === 'thinking') return;

    let turnLanguage = languageRef.current;
    if (!voiceLanguageLockedRef.current) {
      const preferredLanguage = languageRef.current;
      turnLanguage = getTextLanguage(text, preferredLanguage);
      languageRef.current = turnLanguage;
      voiceLanguageLockedRef.current = true;
      if (turnLanguage !== preferredLanguage) {
        onChangeLanguageRef.current?.(turnLanguage);
      }
    }
    Keyboard.dismiss();
    setManualInput('');
    setUserCaption(text);
    void processUserTurn(text, turnLanguage);
  }, [manualInput, processUserTurn, state]);

  // Auto end-of-speech detection via audio metering (when device provides metering dB)
  useEffect(() => {
    if (state !== 'listening' || !recorderState.isRecording) return;
    const db = recorderState.metering;
    if (typeof db !== 'number') return;

    if (db > -34) {
      heardSpeechRef.current = true;
      silenceTicksRef.current = 0;
    } else if (heardSpeechRef.current) {
      silenceTicksRef.current += 1;
      // ~1.25s of quiet after speech -> automatically process turn
      if (silenceTicksRef.current >= 5) {
        void stopAndRespond();
      }
    }
  }, [recorderState.isRecording, recorderState.metering, state, stopAndRespond]);

  // When AI finishes speaking, automatically resume listening for continuous conversation
  useEffect(() => {
    if (
      state !== 'speaking' ||
      !playerStatus.didJustFinish ||
      playerStatus.playing ||
      !speechPlaybackStartedRef.current ||
      !activeSessionRef.current
    ) return;
    speechPlaybackStartedRef.current = false;
    if (playbackFinishedRef.current) {
      const resolve = playbackFinishedRef.current;
      playbackFinishedRef.current = null;
      resolve();
      return;
    }
    if (autoMutedForResponseRef.current) {
      autoMutedForResponseRef.current = false;
      setMuted(false);
      mutedRef.current = false;
    }
    if (!mutedRef.current) {
      void startListening();
    } else {
      setState('muted');
      setStatusNote('Microphone muted');
    }
  }, [playerStatus.didJustFinish, playerStatus.playing, startListening, state]);

  // Lifecycle when modal opens/closes
  useEffect(() => {
    if (!visible) {
      activeSessionRef.current = false;
      return;
    }

    activeSessionRef.current = true;
    mutedRef.current = false;
    voiceLanguageLockedRef.current = false;
    voiceTurnIndexRef.current = 0;
    const timer = setTimeout(() => {
      if (activeSessionRef.current) {
        setMuted(false);
        setUserCaption('');
        const greetingLanguage = languageRef.current;
        const greeting = greetingLanguage === 'hi'
          ? 'नमस्ते! मैं LoanSaathi हूँ। आज मैं आपकी किस तरह मदद कर सकती हूँ?'
          : greetingLanguage === 'mr'
            ? 'नमस्कार! मी LoanSaathi आहे. आज मी तुमची कशी मदत करू शकते?'
            : 'Hi! I’m LoanSaathi. What can I help you with today?';
        setAiCaption(greeting);
        setStatusNote('Starting your conversation…');
        void playAssistantSpeechRef.current(greeting).catch(() => {
          if (activeSessionRef.current && !mutedRef.current) {
            void startListeningRef.current();
          }
        });
      }
    }, 60);

    return () => {
      clearTimeout(timer);
      activeSessionRef.current = false;
      setPendingPlayback(false);
      try {
        player.pause();
      } catch {
        // ignore
      }
      void recorder.stop().catch(() => undefined);
    };
  }, [player, recorder, visible]);

  const handleOrbTap = () => {
    haptics.medium();
    if (state === 'speaking') {
      turnGenerationRef.current += 1;
      playbackFinishedRef.current?.();
      playbackFinishedRef.current = null;
      setPendingPlayback(false);
      player.pause();
      if (!muted) {
        void startListening();
      } else {
        setState('muted');
      }
      return;
    }
    if (state === 'listening') {
      void stopAndRespond();
      return;
    }
    if (state === 'idle' || state === 'muted') {
      Keyboard.dismiss();
      setMuted(false);
      mutedRef.current = false;
      void startListening();
    }
  };

  const handleToggleMute = async () => {
    haptics.light();
    const nextMuted = !muted;
    setMuted(nextMuted);
    mutedRef.current = nextMuted;
    if (nextMuted) {
      autoMutedForResponseRef.current = false;
      if (recorderState.isRecording) {
        await recorder.stop().catch(() => undefined);
      }
      setState('muted');
      setStatusNote('Microphone muted');
    } else {
      // Unmuting interrupts any in-flight loading/streaming/speech and listens for new request
      autoMutedForResponseRef.current = false;
      turnGenerationRef.current += 1;
      playbackFinishedRef.current?.();
      playbackFinishedRef.current = null;
      setPendingPlayback(false);
      try {
        player.pause();
      } catch {
        // ignore
      }
      void startListening();
    }
  };

  const handleEndSession = () => {
    haptics.medium();
    turnGenerationRef.current += 1;
    playbackFinishedRef.current?.();
    playbackFinishedRef.current = null;
    activeSessionRef.current = false;
    setPendingPlayback(false);
    try {
      player.pause();
    } catch {
      // ignore
    }
    if (recorderState.isRecording) {
      void recorder.stop().catch(() => undefined);
    }
    onClose();
  };

  const orbGradient: [string, string, string] =
    state === 'speaking'
      ? ['#00D9A6', '#00A8E8', '#0052CC']
      : state === 'thinking'
        ? ['#60A5FA', '#2563EB', '#1E3A8A']
        : state === 'muted'
          ? ['#64748B', '#475569', '#334155']
          : ['#38BDF8', '#0077FF', '#062068'];

  const stateBadgeLabel =
    state === 'listening'
      ? `Listening · 0:${elapsedSec < 10 ? '0' : ''}${elapsedSec}`
      : state === 'thinking'
        ? 'Thinking…'
        : state === 'speaking'
          ? 'LoanSaathi Speaking'
          : state === 'muted'
            ? 'Muted'
            : 'Ready';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleEndSession}
    >
      <LinearGradient
        colors={['#04123E', '#07226B', '#0B3B91']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.root}
      >
        <KeyboardAvoidingView
          style={styles.keyboardSafe}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView style={styles.safe}>
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <Pressable
                  onPress={handleOrbTap}
                  style={styles.miniOrbContainer}
                  accessibilityRole="button"
                  accessibilityLabel="Voice orb. Tap to speak or interrupt"
                >
                  <Animated.View style={[styles.ring, styles.miniRing2, ring2Style]} />
                  <Animated.View style={[styles.ring, styles.miniRing1, ring1Style]} />
                  <Animated.View style={orbStyle}>
                    <LinearGradient
                      colors={orbGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.miniOrb}
                    >
                      {state === 'thinking' ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <AudioLines size={24} color="#FFFFFF" strokeWidth={2} />
                      )}
                    </LinearGradient>
                  </Animated.View>
                </Pressable>

                <View style={styles.headerCopy}>
                  <View style={styles.brandTitleRow}>
                    <View style={styles.brandIcon}>
                      <Sparkles size={14} color="#38BDF8" strokeWidth={2.2} />
                    </View>
                    <Text style={styles.brandTitle}>
                      LoanSaathi <Text style={{ color: '#60C5FF' }}>Voice</Text>
                    </Text>
                  </View>
                  <Text style={styles.brandSub}>Live conversation</Text>
                  <Text style={styles.statusHint} numberOfLines={1}>
                    {statusNote}
                  </Text>
                  <View style={styles.headerStatus}>
                    <View
                      style={[
                        styles.stateDot,
                        {
                          backgroundColor:
                            state === 'listening'
                              ? '#38BDF8'
                              : state === 'speaking'
                                ? '#00E5A3'
                                : state === 'thinking'
                                  ? '#FBBF24'
                                  : '#94A3B8',
                        },
                      ]}
                    />
                    <Text style={styles.statePillText}>{stateBadgeLabel}</Text>
                  </View>
                </View>
              </View>

              <Pressable
                onPress={handleEndSession}
                style={({ pressed }) => [styles.textChatBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="End voice call and return to chat"
              >
                <MessageSquare size={14} color="#E0F2FE" strokeWidth={2.1} />
                <Text style={styles.textChatLabel}>End</Text>
              </Pressable>
            </View>

            {onChangeLanguage && (
              <View style={styles.langRow}>
                {LANGUAGES.map((item) => {
                  const active = item.code === language;
                  return (
                    <Pressable
                      key={item.code}
                      onPress={() => {
                        haptics.selection();
                        languageRef.current = item.code;
                        voiceLanguageLockedRef.current = true;
                        onChangeLanguage(item.code);
                      }}
                      style={[styles.langPill, active && styles.langPillActive]}
                      accessibilityRole="button"
                      accessibilityLabel={`Voice language ${item.label}`}
                    >
                      <Text style={[styles.langText, active && styles.langTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <ScrollView
              style={styles.conversationScroll}
              contentContainerStyle={styles.conversationContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator
            >
              <View style={styles.captionsCard}>
                {Boolean(userCaption) && (
                  <View style={styles.captionBlock}>
                    <Text style={styles.captionRole}>You</Text>
                    <Text style={styles.captionUser}>{userCaption}</Text>
                  </View>
                )}
                <View style={styles.captionBlock}>
                  <Text style={styles.captionRoleAi}>LoanSaathi AI</Text>
                  <Text style={styles.captionAi}>{displayedAiCaption}</Text>
                </View>
              </View>

              {dynamicComponents.length > 0 && (
                <Animated.View entering={FadeInUp.duration(320)} style={styles.inCallComponent}>
                  <LoanMitraDynamicComponents
                    components={dynamicComponents}
                    disabled={componentsDisabled || state === 'thinking'}
                    onUploadFile={registryCallbacks.onUploadFile}
                    onAction={(actionId, label) => {
                      if (!onDynamicAction) return;
                      setUserCaption(label);
                      void Promise.resolve(onDynamicAction(actionId, label)).then((replyText) => {
                        if (replyText && activeSessionRef.current) {
                          void speakExternalAssistantMessage(replyText);
                        }
                      });
                    }}
                    onSimulateChange={() => undefined}
                    onSelectOfferAudit={(oid) => {
                      if (!onSelectOfferAudit) return;
                      void Promise.resolve(onSelectOfferAudit(oid)).then((replyText) => {
                        if (replyText && activeSessionRef.current) {
                          void speakExternalAssistantMessage(replyText);
                        }
                      });
                    }}
                  />
                </Animated.View>
              )}

              {components.map((component) => (
                <Animated.View key={component.id} entering={FadeInUp.duration(320)} style={styles.inCallComponent}>
                  <DynamicComponentRegistry
                    component={component}
                    callbacks={registryCallbacks}
                    disabled={componentsDisabled || state === 'thinking'}
                  />
                </Animated.View>
              ))}
            </ScrollView>

            <View style={styles.bottomControls}>
              <Pressable
                onPress={() => void handleToggleMute()}
                style={({ pressed }) => [
                  styles.ctrlBtn,
                  muted && styles.ctrlBtnMuted,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={muted ? 'Unmute microphone' : 'Mute microphone'}
              >
                {muted ? (
                  <MicOff size={22} color="#FCA5A5" strokeWidth={2.2} />
                ) : (
                  <Mic size={22} color="#FFFFFF" strokeWidth={2.2} />
                )}
                <Text style={styles.ctrlLabel}>{muted ? 'Unmute' : 'Mute'}</Text>
              </Pressable>

              <Pressable
                onPress={handleEndSession}
                style={({ pressed }) => [styles.endBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="End live voice conversation"
              >
                <PhoneOff size={22} color="#FFFFFF" strokeWidth={2.2} />
                <Text style={styles.endLabel}>End call</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  keyboardSafe: { flex: 1 },
  safe: {
    flex: 1,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 8,
    gap: 10,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  miniOrbContainer: {
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniRing1: { width: 56, height: 56 },
  miniRing2: { width: 66, height: 66 },
  miniOrb: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 12,
    elevation: 8,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  brandSub: {
    color: 'rgba(191, 219, 254, 0.8)',
    fontSize: 10.5,
    fontWeight: '500',
  },
  statusHint: {
    color: 'rgba(219, 234, 254, 0.85)',
    fontSize: 10.5,
    fontWeight: '500',
  },
  headerStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  textChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  textChatLabel: {
    color: '#E0F2FE',
    fontSize: 12,
    fontWeight: '700',
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 8,
    paddingLeft: 4,
  },
  langPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  langPillActive: {
    backgroundColor: '#EBF4FF',
    borderColor: '#FFFFFF',
  },
  langText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 12,
    fontWeight: '700',
  },
  langTextActive: {
    color: '#061B5A',
  },
  conversationScroll: {
    flex: 1,
    minHeight: 0,
  },
  conversationContent: {
    gap: 10,
    paddingBottom: 8,
  },
  stateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statePillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#38BDF8',
  },
  captionsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 18,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  inCallComponent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 8,
  },
  captionBlock: { gap: 2 },
  captionRole: {
    color: '#93C5FD',
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  captionUser: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  captionRoleAi: {
    color: '#38BDF8',
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  captionAi: {
    color: 'rgba(241, 245, 249, 0.94)',
    fontSize: 13.5,
    fontWeight: '500',
    lineHeight: 19,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingLeft: 16,
    paddingRight: 5,
    minHeight: 52,
    borderWidth: 1,
    borderColor: 'rgba(219, 234, 254, 0.8)',
  },
  composerInput: {
    flex: 1,
    color: '#061B5A',
    fontSize: 15,
    paddingVertical: 12,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#0077FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
  bottomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
    paddingTop: 2,
    paddingBottom: 2,
  },
  ctrlBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ctrlBtnMuted: {
    backgroundColor: 'rgba(225, 29, 72, 0.22)',
    borderColor: 'rgba(252, 165, 165, 0.45)',
  },
  ctrlLabel: {
    color: '#E2E8F0',
    fontSize: 11,
    fontWeight: '600',
  },
  endBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#E11D48',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  endLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },
});
