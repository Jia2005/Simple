import React, { useEffect } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ShieldCheck } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';

interface PaymentProcessingOverlayProps {
  visible: boolean;
  amount: number;
  recipientName: string;
  bankName: string;
}

export function PaymentProcessingOverlay({
  visible,
  amount,
  recipientName,
  bankName,
}: PaymentProcessingOverlayProps) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!visible) return;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 550 }),
        withTiming(1, { duration: 550 })
      ),
      -1,
      false
    );
  }, [visible, pulse]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Animated.View style={[styles.iconRing, pulseStyle]}>
            <ShieldCheck size={34} strokeWidth={2} color={colors.white} />
          </Animated.View>

          <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />

          <Text style={typography.sectionTitle}>Processing UPI Payment</Text>
          <Text style={typography.currencyMedium}>{formatINR(amount, true)}</Text>
          <Text style={[typography.caption, styles.subtext]}>
            Paying {recipientName} via {bankName}
          </Text>
          <Text style={typography.metadata}>
            Please do not press back or close the app
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 41, 112, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.white,
    borderRadius: radius.xxl,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.deepBlue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.surfaceBlueLight,
  },
  spinner: {
    marginTop: spacing.xs,
  },
  subtext: {
    textAlign: 'center',
  },
});
