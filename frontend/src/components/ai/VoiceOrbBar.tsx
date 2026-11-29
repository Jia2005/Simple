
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
        withSequence(
          withTiming(1.6, { duration: 600 }),
          withTiming(1, { duration: 600 })
        ),
        -1,
        false
      );

      ring2.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 600 }),
          withTiming(1.5, { duration: 600 })
        ),
        -1,
        false
      );

      orbScale.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 500 }),
          withTiming(1, { duration: 500 })
        ),
        -1,
        true
      );
    } else if (orbState === 'speaking') {
      ring1.value = withRepeat(
        withSequence(
          withTiming(1.4, { duration: 400 }),
          withTiming(1, { duration: 400 })
        ),
        -1,
        true
      );

      ring2.value = withTiming(1, { duration: 200 });

      orbScale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 300 }),
          withTiming(1, { duration: 300 })
        ),
        -1,
        true
      );
    } else {
      ring1.value = withTiming(1, { duration: 300 });
      ring2.value = withTiming(1, { duration: 300 });
      orbScale.value = withTiming(1, { duration: 200 });
    }
  }, [orbState, ring1, ring2, orbScale]);

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1.value }],
    opacity:
      orbState === 'listening'
        ? 0.4
        : orbState === 'speaking'
          ? 0.3
          : 0,
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2.value }],
    opacity: orbState === 'listening' ? 0.25 : 0,
  }));

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));

  // Voice recording and transcription
  const toggleRecording = async () => {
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

        if (!uri) {
          setOrbState('idle');
          onError?.('Recording was empty. Please try again.');
          return;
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
      const permission =
        await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        onError?.('Microphone permission denied.');
        return;
      }

      await AudioModule.setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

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
    if (!lastAssistantText?.trim()) return;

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
    orbState === 'listening'
      ? DS.error
      : orbState === 'speaking'
        ? DS.success
        : orbState === 'processing'
          ? DS.amber
          : DS.blue;

  const statusText =
    orbState === 'listening'
      ? 'Listening… HI / MR / EN · Tap to send'
      : orbState === 'processing'
        ? 'Processing voice…'
        : orbState === 'speaking'
          ? 'Speaking… Tap to interrupt'
          : 'Tap mic to speak in Hindi, Marathi or English';

  return (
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
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: DS.surface,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(79,142,247,0.1)',
  },
  orbWrap: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderRadius: 100,
    borderWidth: 2,
  },
  ring1: {
    width: 46,
    height: 46,
  },
  ring2: {
    width: 56,
    height: 56,
  },
  orb: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  status: {
    flex: 1,
    color: DS.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  speakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(79,142,247,0.25)',
    backgroundColor: 'rgba(79,142,247,0.06)',
  },
  speakBtnText: {
    color: DS.blue,
    fontSize: 11,
    fontWeight: '700',
  },
});
