import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Delete, ShieldCheck, X } from 'lucide-react-native';
import { useTranslation } from '@/hooks/useTranslation';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

interface MockUpiPinModalProps {
  visible: boolean;
  onClose: () => void;
  onVerified: () => void;
  amount: number;
  recipientName: string;
  bankLabel: string;
}

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['back', '0', 'submit'],
] as const;

export function MockUpiPinModal({
  visible,
  onClose,
  onVerified,
  amount,
  recipientName,
  bankLabel,
}: MockUpiPinModalProps) {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [pin, setPin] = useState('');

  const handlePress = (key: string) => {
    haptics.selection();
    if (key === 'back') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (key === 'submit') {
      if (pin.length === 4) {
        haptics.success();
        setPin('');
        onVerified();
      } else {
        haptics.error();
      }
      return;
    }
    if (pin.length < 4) {
      setPin((p) => `${p}${key}`);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => {
        setPin('');
        onClose();
      }}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(insets.bottom, spacing.lg) },
          ]}
        >
          <View style={styles.topBar}>
            <View>
              <Text style={styles.bankTitle}>{bankLabel}</Text>
              <Text style={styles.recipientSub}>
                Paying {formatINR(amount, true)} to {recipientName}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setPin('');
                onClose();
              }}
              style={styles.closeBtn}
              accessibilityRole="button"
            >
              <X size={18} color={colors.white} />
            </Pressable>
          </View>

          <View style={styles.pinBody}>
            <View style={styles.demoNotice}>
              <ShieldCheck size={14} color={colors.success} />
              <Text style={styles.demoNoticeText}>
                {t('transfer.demoPinNotice')}
              </Text>
            </View>

            <Text style={typography.sectionTitle}>{t('transfer.enterUpiPin')}</Text>

            <View style={styles.dotsRow}>
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pin.length;
                return (
                  <View
                    key={idx}
                    style={[styles.dotBox, filled && styles.dotBoxFilled]}
                  >
                    {filled && <View style={styles.dotCircle} />}
                  </View>
                );
              })}
            </View>

            <View style={styles.keypad}>
              {KEYS.map((row, rIdx) => (
                <View key={rIdx} style={styles.keyRow}>
                  {row.map((key) => {
                    const isSubmit = key === 'submit';
                    const isBack = key === 'back';
                    return (
                      <Pressable
                        key={key}
                        onPress={() => handlePress(key)}
                        style={({ pressed }) => [
                          styles.key,
                          isSubmit && styles.submitKey,
                          isSubmit && pin.length < 4 && styles.submitDisabled,
                          pressed && styles.keyPressed,
                        ]}
                        accessibilityRole="button"
                      >
                        {isBack ? (
                          <Delete size={22} color={colors.deepBlue} />
                        ) : isSubmit ? (
                          <Check size={24} strokeWidth={2.6} color="#FFFFFF" />
                        ) : (
                          <Text style={styles.keyText}>{key}</Text>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    overflow: 'hidden',
  },
  topBar: {
    backgroundColor: colors.deepBlue,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bankTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  recipientSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinBody: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
  },
  demoNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    width: '100%',
  },
  demoNoticeText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: colors.success,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginVertical: spacing.xs,
  },
  dotBox: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  dotBoxFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceTint,
  },
  dotCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.deepBlue,
  },
  keypad: {
    width: '100%',
    gap: spacing.xs + 2,
    marginTop: spacing.xs,
  },
  keyRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  key: {
    flex: 1,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitKey: {
    backgroundColor: colors.deepBlue,
  },
  submitDisabled: {
    opacity: 0.4,
  },
  keyPressed: {
    opacity: 0.72,
  },
  keyText: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
