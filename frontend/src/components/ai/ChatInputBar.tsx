import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AudioModule,
  RecordingPresets,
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
  Mic,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react-native';
import type { AppLanguage } from '@/i18n';
import { transcribeVoiceAudio } from '@/services/loanApi';
import { haptics } from '@/utils/haptics';

type ComposerVoiceState = 'idle' | 'recording' | 'transcribing';

interface ChatInputBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  /** Places the one-tap voice transcription into the editable composer draft */
  onSendVoiceMessage: (text: string) => void;
  /** Opens the dedicated full-screen Live Voice Mode */
  onOpenVoiceMode: () => void;
  placeholder: string;
  disabled?: boolean;
  sendLabel: string;
  language: AppLanguage;
  onError?: (msg: string) => void;
}

export function ChatInputBar({
  value,
  onChangeText,
  onSend,
  onSendVoiceMessage,
  onOpenVoiceMode,
  placeholder,
  disabled = false,
  sendLabel,
  language,
  onError,
}: ChatInputBarProps) {
  const [focused, setFocused] = useState(false);
  const [voiceState, setVoiceState] = useState<ComposerVoiceState>('idle');
  const [durationSec, setDurationSec] = useState(0);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const silenceTicksRef = useRef(0);
  const heardSpeechRef = useRef(false);
  const finalizingVoiceRef = useRef(false);

  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const recorderState = useAudioRecorderState(recorder, 250);

  const pulse = useSharedValue(1);
  useEffect(() => {
    if (voiceState === 'recording') {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.35, { duration: 480 }),
          withTiming(0.85, { duration: 480 })
        ),
        -1,
        true
      );
    } else {
      pulse.value = withTiming(1, { duration: 180 });
    }
  }, [voiceState, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  useEffect(() => {
    if (voiceState !== 'recording') return;
    const id = setInterval(() => {
      setDurationSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [voiceState]);

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
  };

  // One-tap voice recording: stop -> transcribe -> populate the editable draft
  const handleStartVoiceMessage = useCallback(async () => {
    if (disabled || voiceState !== 'idle') return;
    haptics.light();
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        onError?.('Microphone permission denied.');
        return;
      }
      await AudioModule.setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      silenceTicksRef.current = 0;
      heardSpeechRef.current = false;
      finalizingVoiceRef.current = false;
      setDurationSec(0);
      setVoiceState('recording');
    } catch {
      setVoiceState('idle');
      onError?.('Could not start voice recording on this device.');
    }
  }, [disabled, onError, recorder, voiceState]);

  const handleCancelRecording = useCallback(async () => {
    haptics.light();
    try {
      if (recorderState.isRecording) {
        await recorder.stop();
      }
    } catch {
      // ignore
    }
    finalizingVoiceRef.current = false;
    setVoiceState('idle');
  }, [recorder, recorderState.isRecording]);

  const handleStopAndSendVoice = useCallback(async () => {
    if (finalizingVoiceRef.current || voiceState !== 'recording') return;
    finalizingVoiceRef.current = true;
    haptics.medium();
    setVoiceState('transcribing');
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) {
        setVoiceState('idle');
        return;
      }
      const stt = await transcribeVoiceAudio(uri, language);
      setVoiceState('idle');
      if (stt.text?.trim()) {
        const cleaned = stt.text
          .replace(/\[(?:background chatter|background noise|laughter|laughing|music|applause|silence|noise|coughing|breathing|sighing|inaudible)\]/gi, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (cleaned) onSendVoiceMessage(cleaned);
        else onError?.('No clear speech detected. Try recording again or type below.');
      } else {
        onError?.('Could not hear speech clearly. Try again or type below.');
      }
    } catch (error) {
      setVoiceState('idle');
      onError?.(error instanceof Error ? error.message : 'Voice transcription failed. Check your backend connection.');
    } finally {
      finalizingVoiceRef.current = false;
    }
  }, [language, onError, onSendVoiceMessage, recorder, voiceState]);

  useEffect(() => {
    if (voiceState !== 'recording' || !recorderState.isRecording) return;
    const db = recorderState.metering;
    if (typeof db !== 'number') return;

    if (db > -34) {
      heardSpeechRef.current = true;
      silenceTicksRef.current = 0;
    } else if (heardSpeechRef.current) {
      silenceTicksRef.current += 1;
      if (silenceTicksRef.current >= 5) {
        void handleStopAndSendVoice();
      }
    }
  }, [
    handleStopAndSendVoice,
    recorderState.isRecording,
    recorderState.metering,
    voiceState,
  ]);

  const hasText = Boolean(value.trim());
  const canSend = hasText && !disabled && voiceState === 'idle';

  return (
    <View style={styles.outer}>
      <View
        style={[
          styles.pill,
          focused && voiceState === 'idle' && styles.pillFocused,
          voiceState === 'recording' && styles.pillRecording,
          voiceState === 'transcribing' && styles.pillTranscribing,
        ]}
      >
        {voiceState === 'recording' ? (
          /* ── One-Shot Voice Message Recording State ──────────── */
          <View style={styles.recordingRow}>
            <Animated.View style={[styles.recDot, pulseStyle]} />
            <Text style={styles.recTime}>{formatDuration(durationSec)}</Text>
            <Text style={styles.recHint} numberOfLines={1}>
              Speak naturally — pause to finish
            </Text>

            <Pressable
              onPress={() => void handleCancelRecording()}
              style={({ pressed }) => [styles.cancelIconBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Cancel voice recording"
            >
              <X size={16} color="#D9264E" strokeWidth={2.4} />
            </Pressable>

            <Pressable
              onPress={() => void handleStopAndSendVoice()}
              style={({ pressed }) => [styles.stopWrap, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Finish voice recording now"
            >
              <LinearGradient
                colors={['#E11D48', '#BE123C']}
                style={styles.stopBtn}
              >
                <Square size={13} color="#FFFFFF" fill="#FFFFFF" />
              </LinearGradient>
            </Pressable>
          </View>
        ) : voiceState === 'transcribing' ? (
          /* ── Transcribing State ──────────────────────────────── */
          <View style={styles.transcribingRow}>
            <ActivityIndicator size="small" color="#0066E6" />
            <Text style={styles.transcribingText}>Processing voice message…</Text>
          </View>
        ) : (
          /* ── ChatGPT-Style Dynamic Composer ──────────────────── */
          <>
            <View style={styles.sparkleBox}>
              <Sparkles size={16} color="#0088FF" strokeWidth={2.2} />
            </View>

            <TextInput
              ref={inputRef}
              value={value}
              onChangeText={onChangeText}
              placeholder={placeholder}
              placeholderTextColor="#7D8CA8"
              onSubmitEditing={() => canSend && onSend()}
              returnKeyType="send"
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              style={styles.input}
              multiline={false}
              editable={!disabled}
              accessibilityLabel={placeholder}
            />

            {/* Feature A: One-Tap Voice Message Microphone */}
            <Pressable
              onPress={() => void handleStartVoiceMessage()}
              disabled={disabled}
              style={({ pressed }) => [
                styles.micBtn,
                disabled && styles.btnDisabled,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Record a voice message"
            >
              <Mic size={17} color="#0052CC" strokeWidth={2.2} />
            </Pressable>

            {/* Dynamic Primary Right Action: Send (when text entered) OR Live Voice Mode (when empty) */}
            {hasText || disabled ? (
              <Pressable
                onPress={() => canSend && onSend()}
                disabled={!canSend}
                style={({ pressed }) => [
                  styles.primaryWrap,
                  !canSend && styles.btnDisabled,
                  pressed && canSend && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={sendLabel}
              >
                <LinearGradient
                  colors={canSend ? ['#1D8CFF', '#0052CC'] : ['#A6C8FA', '#85B3F8']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryBtn}
                >
                  {disabled ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Send size={15} color="#FFFFFF" strokeWidth={2.2} />
                  )}
                </LinearGradient>
              </Pressable>
            ) : (
              /* Feature B: Live Voice Conversation Mode */
              <Pressable
                onPress={() => {
                  haptics.medium();
                  onOpenVoiceMode();
                }}
                style={({ pressed }) => [styles.primaryWrap, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Start live Voice Mode conversation"
              >
                <LinearGradient
                  colors={['#1D8CFF', '#0052CC']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryBtn}
                >
                  <AudioLines size={17} color="#FFFFFF" strokeWidth={2.3} />
                </LinearGradient>
              </Pressable>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 14,
    paddingBottom: Platform.OS === 'ios' ? 8 : 8,
    paddingTop: 0,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 1.2,
    borderColor: '#DCE8FA',
    paddingLeft: 10,
    paddingRight: 5,
    paddingVertical: 4,
    minHeight: 48,
    gap: 6,
    shadowColor: '#0B3B91',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.09,
    shadowRadius: 12,
    elevation: 4,
  },
  pillFocused: {
    borderColor: '#1D8CFF',
    shadowColor: '#0066E6',
    shadowOpacity: 0.18,
    shadowRadius: 14,
  },
  pillRecording: {
    borderColor: 'rgba(217, 38, 78, 0.5)',
    backgroundColor: '#FFF7F9',
    paddingLeft: 14,
  },
  pillTranscribing: {
    borderColor: '#99C7FF',
    backgroundColor: '#F4F9FF',
    paddingLeft: 14,
  },
  sparkleBox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    paddingVertical: 6,
    color: '#061B5A',
    fontSize: 13.5,
    fontWeight: '500',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  micBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EBF4FF',
    borderWidth: 1,
    borderColor: '#D0E4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryWrap: {
    borderRadius: 20,
    shadowColor: '#0052CC',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 6,
    elevation: 3,
  },
  primaryBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.55,
    shadowOpacity: 0.08,
  },
  recordingRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#E11D48',
  },
  recTime: {
    color: '#061B5A',
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  recHint: {
    flex: 1,
    color: '#647696',
    fontSize: 12,
    fontWeight: '600',
  },
  cancelIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFE8EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopWrap: {
    borderRadius: 19,
    overflow: 'hidden',
  },
  stopBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transcribingRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  transcribingText: {
    color: '#0052CC',
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
});

