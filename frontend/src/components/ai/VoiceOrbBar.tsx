
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AudioModule,
  RecordingPresets,
  useAudioPlayer,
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
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react-native';
import type { AppLanguage } from '@/i18n';
<<<<<<< HEAD
import { synthesizeVoiceSpeech, transcribeVoiceAudio } from '@/services/loanApi';
import { haptics } from '@/utils/haptics';
=======
import {
  synthesizeVoiceSpeech,
  transcribeVoiceAudio,
} from '@/services/loanApi';

const DS = {
  navy: '#001F5B',
  blue: '#4F8EF7',
  blueLight: '#7AABFF',
  success: '#00C896',
  error: '#FF4B6E',
  amber: '#F59E0B',
  white: '#FFFFFF',
  surface: '#F0F4FF',
  textMuted: 'rgba(13,27,62,0.5)',
};
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac

export type VoiceOrbState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'speaking';

export function VoiceOrbBar({
  language,
  lastAssistantText,
  onTranscribedText,
  onError,
}: {
  language: AppLanguage;
  lastAssistantText?: string;
  onTranscribedText: (text: string) => void;
  onError?: (msg: string) => void;
}) {
  const [orbState, setOrbState] = useState<VoiceOrbState>('idle');
  const [audioSource, setAudioSource] = useState<string | null>(null);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  const player = useAudioPlayer(audioSource);

  const ring1 = useSharedValue(1);
  const ring2 = useSharedValue(1);
  const orbScale = useSharedValue(1);

  // Animation
  useEffect(() => {
    if (orbState === 'listening') {
      ring1.value = withRepeat(
<<<<<<< HEAD
        withSequence(withTiming(1.55, { duration: 600 }), withTiming(1, { duration: 600 })),
=======
        withSequence(
          withTiming(1.6, { duration: 600 }),
          withTiming(1, { duration: 600 })
        ),
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
        -1,
        false
      );

      ring2.value = withRepeat(
<<<<<<< HEAD
        withSequence(withTiming(1, { duration: 600 }), withTiming(1.45, { duration: 600 })),
=======
        withSequence(
          withTiming(1, { duration: 600 }),
          withTiming(1.5, { duration: 600 })
        ),
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
        -1,
        false
      );

      orbScale.value = withRepeat(
<<<<<<< HEAD
        withSequence(withTiming(1.07, { duration: 500 }), withTiming(1, { duration: 500 })),
=======
        withSequence(
          withTiming(1.08, { duration: 500 }),
          withTiming(1, { duration: 500 })
        ),
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
        -1,
        true
      );
    } else if (orbState === 'speaking') {
      ring1.value = withRepeat(
<<<<<<< HEAD
        withSequence(withTiming(1.38, { duration: 420 }), withTiming(1, { duration: 420 })),
=======
        withSequence(
          withTiming(1.4, { duration: 400 }),
          withTiming(1, { duration: 400 })
        ),
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
        -1,
        true
      );

      ring2.value = withTiming(1, { duration: 200 });

      orbScale.value = withRepeat(
<<<<<<< HEAD
        withSequence(withTiming(1.05, { duration: 320 }), withTiming(1, { duration: 320 })),
=======
        withSequence(
          withTiming(1.05, { duration: 300 }),
          withTiming(1, { duration: 300 })
        ),
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
        -1,
        true
      );
    } else {
      ring1.value = withTiming(1, { duration: 260 });
      ring2.value = withTiming(1, { duration: 260 });
      orbScale.value = withTiming(1, { duration: 200 });
    }
  }, [orbState, ring1, ring2, orbScale]);

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1.value }],
<<<<<<< HEAD
    opacity: orbState === 'listening' ? 0.42 : orbState === 'speaking' ? 0.32 : 0,
=======
    opacity:
      orbState === 'listening'
        ? 0.4
        : orbState === 'speaking'
          ? 0.3
          : 0,
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2.value }],
    opacity: orbState === 'listening' ? 0.24 : 0,
  }));

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));

  // Voice recording and transcription
  const toggleRecording = async () => {
    haptics.light();
    if (orbState === 'speaking') {
      player.pause();
      setOrbState('idle');
      return;
    }

    if (orbState === 'processing') return;

    if (recorderState.isRecording) {
      setOrbState('processing');

      try {
        await recorder.stop();

        const uri = recorder.uri;
<<<<<<< HEAD
        if (!uri) {
          setOrbState('idle');
          return;
        }
        const stt = await transcribeVoiceAudio(uri, language);
        setOrbState('idle');
        if (stt.text) {
          onTranscribedText(stt.text);
        } else {
          onError?.('Could not hear speech clearly. Try again or type below.');
=======

        if (!uri) {
          setOrbState('idle');
          onError?.('Recording was empty. Please try again.');
          return;
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
        }

        const stt = await transcribeVoiceAudio(uri, language);

        setOrbState('idle');

        if (stt.text?.trim()) {
          onTranscribedText(stt.text.trim());
        } else {
          onError?.(
            'Could not hear speech clearly. Try again or type below.'
          );
        }
      } catch (error) {
        console.error('VOICE TRANSCRIPTION ERROR:', error);

        setOrbState('idle');

        onError?.(
          error instanceof Error
            ? error.message
            : 'Voice transcription failed. Check your backend connection.'
        );
      }

      return;
    }

    try {
<<<<<<< HEAD
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        onError?.('Microphone permission denied.');
        return;
      }
=======
      const permission =
        await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        onError?.('Microphone permission denied.');
        return;
      }

>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
      await AudioModule.setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
<<<<<<< HEAD
=======

>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
      await recorder.prepareToRecordAsync();
      recorder.record();

      setOrbState('listening');
    } catch (error) {
      console.error('RECORDING ERROR:', error);

      setOrbState('idle');

      onError?.(
        error instanceof Error
          ? error.message
          : 'Could not start voice recording on this device.'
      );
    }
  };

  // Text-to-speech playback
  const handleSpeakOrInterrupt = async () => {
<<<<<<< HEAD
    if (!lastAssistantText) return;
    haptics.light();
=======
    if (!lastAssistantText?.trim()) return;

>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
    if (orbState === 'speaking') {
      player.pause();
      setOrbState('idle');
      return;
    }

    if (orbState === 'processing') return;

    setOrbState('processing');

    try {
      console.log('Requesting ElevenLabs speech synthesis...');

      const tts = await synthesizeVoiceSpeech(
        lastAssistantText,
        language
      );

      if (!tts.audio_base64) {
        throw new Error('ElevenLabs returned empty audio data.');
      }

      console.log(
        'TTS audio received:',
        tts.content_type,
        'Base64 length:',
        tts.audio_base64.length
      );

      const dataUri =
        `data:${tts.content_type};base64,${tts.audio_base64}`;

      // Update the audio source first.
      setAudioSource(dataUri);

    } catch (error) {
      console.error('VOICE PLAYBACK API ERROR:', error);

      setOrbState('idle');

      onError?.(
        error instanceof Error
          ? error.message
          : 'Voice synthesis failed. Check the backend connection.'
      );
    }
  };

<<<<<<< HEAD
  const orbColors: [string, string] =
=======
  // Play audio after the player receives the new source.
  useEffect(() => {
    if (!audioSource || orbState !== 'processing') return;

    const startPlayback = async () => {
      try {
        await AudioModule.setAudioModeAsync({
          playsInSilentMode: true,
          allowsRecording: false,
        });

        player.play();
        setOrbState('speaking');
      } catch (error) {
        console.error('AUDIO PLAYER ERROR:', error);

        setOrbState('idle');

        onError?.(
          error instanceof Error
            ? error.message
            : 'Audio playback failed on this device.'
        );
      }
    };

    void startPlayback();
  }, [audioSource]);

  const orbColor =
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
    orbState === 'listening'
      ? ['#FF4B6E', '#D9264E']
      : orbState === 'speaking'
        ? ['#00C896', '#009E76']
        : orbState === 'processing'
          ? ['#F59E0B', '#D97706']
          : ['#1890FF', '#0052CC'];

  const ringColor = orbColors[0];

  const statusText =
    orbState === 'listening'
      ? 'Listening… HI / MR / EN · Tap to send'
      : orbState === 'processing'
        ? 'Processing voice…'
        : orbState === 'speaking'
          ? 'Speaking… Tap to stop'
          : 'Tap mic to speak in Hindi, Marathi or English';

  return (
<<<<<<< HEAD
    <View style={styles.row}>
      {/* Left: Rounded white voice input pill */}
      <Pressable
        onPress={() => void toggleRecording()}
        style={({ pressed }) => [
          styles.voicePill,
          orbState === 'listening' && styles.voicePillListening,
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Tap microphone to speak"
      >
        <View style={styles.orbWrap}>
          <Animated.View style={[styles.ring, styles.ring2, { borderColor: ringColor }, ring2Style]} />
          <Animated.View style={[styles.ring, styles.ring1, { borderColor: ringColor }, ring1Style]} />
          <Animated.View style={orbStyle}>
            <LinearGradient
              colors={orbColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.orb}
            >
              {orbState === 'listening' ? (
                <MicOff size={16} color="#FFFFFF" strokeWidth={2.2} />
              ) : (
                <Mic size={16} color="#FFFFFF" strokeWidth={2.2} />
              )}
            </LinearGradient>
          </Animated.View>
        </View>

        <Text
          style={[
            styles.statusText,
            orbState === 'listening' && styles.statusListening,
          ]}
          numberOfLines={1}
        >
          {statusText}
        </Text>
      </Pressable>

      {/* Right: Separate rounded Speak pill */}
      <Pressable
        onPress={() => void handleSpeakOrInterrupt()}
        disabled={!lastAssistantText}
        style={({ pressed }) => [
          styles.speakPill,
          orbState === 'speaking' && styles.speakPillActive,
          !lastAssistantText && styles.disabled,
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={orbState === 'speaking' ? 'Stop speaking' : 'Speak last response'}
      >
        {orbState === 'speaking' ? (
          <VolumeX size={15} color="#FF4B6E" strokeWidth={2.2} />
        ) : (
          <Volume2 size={15} color="#0066E6" strokeWidth={2.2} />
        )}
        <Text
          style={[
            styles.speakText,
            orbState === 'speaking' && { color: '#FF4B6E' },
          ]}
        >
          {orbState === 'speaking' ? 'Stop' : 'Speak'}
        </Text>
      </Pressable>
=======
    <View style={styles.bar}>
      <View style={styles.orbWrap}>
        <Animated.View
          style={[
            styles.ring,
            styles.ring2,
            { borderColor: orbColor },
            ring2Style,
          ]}
        />

        <Animated.View
          style={[
            styles.ring,
            styles.ring1,
            { borderColor: orbColor },
            ring1Style,
          ]}
        />

        <Animated.View style={orbStyle}>
          <Pressable
            onPress={() => void toggleRecording()}
            style={[styles.orb, { backgroundColor: orbColor }]}
            accessibilityRole="button"
            accessibilityLabel="Voice assistant"
            disabled={orbState === 'processing'}
          >
            {orbState === 'listening' ? (
              <MicOff size={15} color={DS.white} />
            ) : (
              <Mic size={15} color={DS.white} />
            )}
          </Pressable>
        </Animated.View>
      </View>

      <Text style={styles.status} numberOfLines={1}>
        {statusText}
      </Text>

      {Boolean(lastAssistantText) && (
        <Pressable
          onPress={() => void handleSpeakOrInterrupt()}
          style={[
            styles.speakBtn,
            orbState === 'speaking' && {
              backgroundColor: 'rgba(255,75,110,0.1)',
              borderColor: DS.error,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Replay or stop voice"
          disabled={orbState === 'processing'}
        >
          {orbState === 'speaking' ? (
            <VolumeX size={13} color={DS.error} />
          ) : (
            <Volume2 size={13} color={DS.blue} />
          )}

          <Text
            style={[
              styles.speakBtnText,
              orbState === 'speaking' && { color: DS.error },
            ]}
          >
            {orbState === 'speaking' ? 'Stop' : 'Speak'}
          </Text>
        </Pressable>
      )}
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  voicePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingLeft: 5,
    paddingRight: 14,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#DCE8FA',
    shadowColor: '#0B3B91',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  voicePillListening: {
    borderColor: 'rgba(255, 75, 110, 0.45)',
    backgroundColor: '#FFF7F9',
  },
  orbWrap: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderRadius: 100,
    borderWidth: 2,
  },
<<<<<<< HEAD
  ring1: { width: 44, height: 44 },
  ring2: { width: 52, height: 52 },
=======
  ring1: {
    width: 46,
    height: 46,
  },
  ring2: {
    width: 56,
    height: 56,
  },
>>>>>>> 454e248a06c051d36f7928e6f1e6d0d3303d0bac
  orb: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0052CC',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  statusText: {
    flex: 1,
    color: '#5B6B8A',
    fontSize: 12.5,
    fontWeight: '500',
  },
  statusListening: {
    color: '#D9264E',
    fontWeight: '600',
  },
  speakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#D6E6FF',
    shadowColor: '#0B3B91',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  speakPillActive: {
    borderColor: 'rgba(255, 75, 110, 0.45)',
    backgroundColor: '#FFF5F7',
  },
  speakText: {
    color: '#0052CC',
    fontSize: 13,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
});
