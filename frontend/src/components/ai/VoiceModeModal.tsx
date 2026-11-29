import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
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
  Sparkles,
} from 'lucide-react-native';
import type { AppLanguage } from '@/i18n';
import { synthesizeVoiceSpeech, transcribeVoiceAudio } from '@/services/loanApi';
import { haptics } from '@/utils/haptics';

type LiveVoiceState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'muted';

interface VoiceModeModalProps {
  visible: boolean;
  language: AppLanguage;
  onChangeLanguage?: (lang: AppLanguage) => void;
  onClose: () => void;
  /** Sends a spoken user turn through the real AI pipeline and returns the AI's reply text */
  onProcessVoiceTurn: (spokenText: string) => Promise<string | null>;
  onError?: (msg: string) => void;
}

const LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hi', label: 'हिं' },
  { code: 'mr', label: 'मरा' },
];

export function VoiceModeModal({
  visible,
  language,
  onChangeLanguage,
  onClose,
  onProcessVoiceTurn,
  onError,
}: VoiceModeModalProps) {
  const [state, setState] = useState<LiveVoiceState>('idle');
  const [muted, setMuted] = useState(false);
  const [userCaption, setUserCaption] = useState('');
  const [aiCaption, setAiCaption] = useState('Hi! I’m LoanSaathi. What can I help you with today?');
  const [statusNote, setStatusNote] = useState('Tap the orb or start speaking');
  const [pendingPlayback, setPendingPlayback] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const activeSessionRef = useRef(false);
  const mutedRef = useRef(false);
  const stateRef = useRef<LiveVoiceState>('idle');
  const silenceTicksRef = useRef(0);
  const heardSpeechRef = useRef(false);
  const playbackFinishedRef = useRef<(() => void) | null>(null);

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
    if (!pendingPlayback || !playerStatus.isLoaded || !activeSessionRef.current) return;
    player.play();
    setPendingPlayback(false);
    setState('speaking');
    setStatusNote('LoanSaathi AI is speaking… Tap the orb to interrupt');
  }, [pendingPlayback, player, playerStatus.isLoaded]);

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
      setState('listening');
      setStatusNote('Listening… Just pause when you’re finished');
    } catch {
      setState('idle');
      setStatusNote('Tap the orb to start speaking');
      onError?.('Could not start microphone in Voice Mode.');
    }
  }, [onError, recorder]);

  const playAssistantSpeech = useCallback(async (text: string) => {
    const tts = await synthesizeVoiceSpeech(text, language);
    if (!activeSessionRef.current) return;
    if (!tts.audio_base64) throw new Error('Voice service returned empty audio data.');
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
      shouldRouteThroughEarpiece: false,
    });
    player.replace(`data:${tts.content_type};base64,${tts.audio_base64}`);
    setPendingPlayback(true);
  }, [language, player]);

  const getNaturalLeadIn = (spoken: string) => {
    const text = spoken.toLowerCase();
    if (language === 'hi') {
      if (/\b(emi|interest|rate|tenure|monthly|repayment|calculate)\b/.test(text)) return 'Bilkul, main aapke liye iska hisaab lagaati hoon. ';
      if (/\b(pan|aadhaar|aadhar|kyc|document|upload)\b/.test(text)) return 'Samajh gayi. Main documents aur verification check karti hoon. ';
      return 'Haan, samajh gayi. Main aapki madad karti hoon. ';
    }
    if (language === 'mr') {
      if (/\b(emi|interest|rate|tenure|monthly|repayment|calculate)\b/.test(text)) return 'नक्की, मी याचा हिशोब करून सांगते. ';
      if (/\b(pan|aadhaar|aadhar|kyc|document|upload)\b/.test(text)) return 'समजलं. मी कागदपत्रं आणि पडताळणी तपासते. ';
      return 'हो, समजलं. मी मदत करते. ';
    }
    if (/\b(pan|aadhaar|aadhar|kyc|document|upload|digilocker)\b/.test(text)) {
      return 'Got it. Let me check the document and verification details. ';
    }
    if (/\b(emi|interest|rate|tenure|monthly|repayment|calculate|calculation)\b/.test(text)) {
      return 'Sure, let me work that out for you. ';
    }
    if (/\b(apply|application|loan|eligible|eligibility|amount|borrow)\b/.test(text)) {
      return 'Absolutely. Let’s work through that together. ';
    }
    if (/\b(hello|hi|hey|good morning|good evening)\b/.test(text)) {
      return 'Hey! Good to hear from you. ';
    }
    return 'Got you. Let me think that through. ';
  };

  const stopAndRespond = useCallback(async () => {
    if (stateRef.current !== 'listening') return;
    setState('thinking');
    setStatusNote('Processing your voice…');
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri || !activeSessionRef.current) {
        if (activeSessionRef.current && !mutedRef.current) {
          void startListening();
        }
        return;
      }

      const stt = await transcribeVoiceAudio(uri, language);
      if (!activeSessionRef.current) return;

      const spoken = stt.text?.trim();
      if (!spoken) {
        setStatusNote('Didn’t catch that — listening again…');
        if (!mutedRef.current) {
          void startListening();
        } else {
          setState('muted');
        }
        return;
      }

      setUserCaption(spoken);
      const leadIn = getNaturalLeadIn(spoken);
      setAiCaption(leadIn.trim());
      setStatusNote('I’m on it…');

      try {
        const replyPromise = onProcessVoiceTurn(spoken);
        await new Promise<void>(async (resolve, reject) => {
          playbackFinishedRef.current = resolve;
          try {
            await playAssistantSpeech(leadIn.trim());
          } catch (error) {
            playbackFinishedRef.current = null;
            reject(error);
          }
        });
        if (!activeSessionRef.current) return;

        const replyText = await replyPromise;
        if (!activeSessionRef.current) return;
        if (!replyText) {
          setStatusNote('Ready — speak whenever you’re ready');
          if (!mutedRef.current) void startListening();
          return;
        }

        setAiCaption(`${leadIn}${replyText}`);
        await playAssistantSpeech(replyText);
      } catch (error) {
        setPendingPlayback(false);
        playbackFinishedRef.current = null;
        setStatusNote(error instanceof Error ? error.message : 'Voice playback failed.');
        setState('idle');
      }
    } catch (error) {
      if (!activeSessionRef.current) return;
      setStatusNote(error instanceof Error ? error.message : 'Voice transcription failed. Check your backend connection.');
      setState('idle');
    }
  }, [language, onProcessVoiceTurn, playAssistantSpeech, recorder, startListening]);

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
    if (state !== 'speaking' || !playerStatus.didJustFinish || !activeSessionRef.current) return;
    if (playbackFinishedRef.current) {
      const resolve = playbackFinishedRef.current;
      playbackFinishedRef.current = null;
      resolve();
      return;
    }
    if (!mutedRef.current) {
      void startListening();
    } else {
      setState('muted');
      setStatusNote('Microphone muted');
    }
  }, [playerStatus.didJustFinish, startListening, state]);

  // Lifecycle when modal opens/closes
  useEffect(() => {
    if (!visible) {
      activeSessionRef.current = false;
      setPendingPlayback(false);
      return;
    }

    activeSessionRef.current = true;
    mutedRef.current = false;
    const timer = setTimeout(() => {
      if (activeSessionRef.current) {
        setMuted(false);
        setUserCaption('');
        const greeting = language === 'hi'
          ? 'Namaste! Main LoanSaathi hoon. Aaj main aapki kis tarah madad kar sakti hoon?'
          : language === 'mr'
            ? 'नमस्कार! मी LoanSaathi आहे. आज मी तुमची कशी मदत करू शकते?'
            : 'Hi! I’m LoanSaathi. What can I help you with today?';
        setAiCaption(greeting);
        setStatusNote('Starting your conversation…');
        void playAssistantSpeech(greeting).catch(() => {
          if (activeSessionRef.current && !mutedRef.current) void startListening();
        });
      }
    }, 60);

    return () => {
      clearTimeout(timer);
      activeSessionRef.current = false;
      try {
        player.pause();
      } catch {
        // ignore
      }
      void recorder.stop().catch(() => undefined);
    };
  }, [language, player, playAssistantSpeech, recorder, startListening, visible]);

  const handleOrbTap = () => {
    haptics.medium();
    if (state === 'speaking') {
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
      if (recorderState.isRecording) {
        await recorder.stop().catch(() => undefined);
      }
      setState('muted');
      setStatusNote('Microphone muted');
    } else {
      void startListening();
    }
  };

  const handleEndSession = () => {
    haptics.medium();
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
        <SafeAreaView style={styles.safe}>
          {/* Top Header */}
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <View style={styles.brandIcon}>
                <Sparkles size={16} color="#38BDF8" strokeWidth={2.2} />
              </View>
              <View>
                <Text style={styles.brandTitle}>
                  LoanSaathi <Text style={{ color: '#60C5FF' }}>Voice</Text>
                </Text>
                <Text style={styles.brandSub}>Paytm AI Live Conversation</Text>
              </View>
            </View>

            <Pressable
              onPress={handleEndSession}
              style={({ pressed }) => [styles.textChatBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Switch back to text chat"
            >
              <MessageSquare size={14} color="#E0F2FE" strokeWidth={2.1} />
              <Text style={styles.textChatLabel}>Text Chat</Text>
            </Pressable>
          </View>

          {/* Language Pills */}
          {onChangeLanguage && (
            <View style={styles.langRow}>
              {LANGUAGES.map((item) => {
                const active = item.code === language;
                return (
                  <Pressable
                    key={item.code}
                    onPress={() => {
                      haptics.selection();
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

          {/* Center Animated Voice Orb */}
          <View style={styles.centerStage}>
            <View style={styles.statePill}>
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

            <Pressable
              onPress={handleOrbTap}
              style={styles.orbContainer}
              accessibilityRole="button"
              accessibilityLabel="Voice orb. Tap to finish speaking or interrupt AI"
            >
              <Animated.View style={[styles.ring, styles.ring2, ring2Style]} />
              <Animated.View style={[styles.ring, styles.ring1, ring1Style]} />
              <Animated.View style={orbStyle}>
                <LinearGradient
                  colors={orbGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.orb}
                >
                  {state === 'thinking' ? (
                    <ActivityIndicator size="large" color="#FFFFFF" />
                  ) : (
                    <AudioLines size={44} color="#FFFFFF" strokeWidth={2} />
                  )}
                </LinearGradient>
              </Animated.View>
            </Pressable>

            <Text style={styles.statusHint}>{statusNote}</Text>
          </View>

          {/* Live Captions Card */}
          <View style={styles.captionsCard}>
            {Boolean(userCaption) && (
              <View style={styles.captionBlock}>
                <Text style={styles.captionRole}>You</Text>
                <Text style={styles.captionUser} numberOfLines={2}>
                  {userCaption}
                </Text>
              </View>
            )}
            <View style={styles.captionBlock}>
              <Text style={styles.captionRoleAi}>LoanSaathi AI</Text>
              <Text style={styles.captionAi} numberOfLines={4}>
                {aiCaption}
              </Text>
            </View>
          </View>

          {/* Bottom Controls: Mute / End Call */}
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
              <Text style={styles.endLabel}>End</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: {
    flex: 1,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  brandSub: {
    color: 'rgba(191, 219, 254, 0.8)',
    fontSize: 11.5,
    fontWeight: '500',
  },
  textChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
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
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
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
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    flex: 1,
  },
  statePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  stateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statePillText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  orbContainer: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#38BDF8',
  },
  ring1: { width: 152, height: 152 },
  ring2: { width: 186, height: 186 },
  orb: {
    width: 132,
    height: 132,
    borderRadius: 66,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 10,
  },
  statusHint: {
    color: 'rgba(219, 234, 254, 0.85)',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  captionsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 18,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    marginBottom: 16,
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
  bottomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingBottom: 10,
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
