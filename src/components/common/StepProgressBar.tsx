import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from '@/hooks/useTranslation';
import { radius, spacing, typography, useThemeColors } from '@/theme';

interface StepProgressBarProps {
  currentStep: number;
  totalSteps: number;
  stepTitle: string;
}

export function StepProgressBar({
  currentStep,
  totalSteps,
  stepTitle,
}: StepProgressBarProps) {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const pct = Math.min(100, Math.max(8, Math.round((currentStep / totalSteps) * 100)));

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.white, borderBottomColor: colors.border },
      ]}
    >
      <View style={styles.labelRow}>
        <Text style={[typography.metadata, { color: colors.deepBlue, fontWeight: '700' }]}>
          {t('common.stepOf', { current: currentStep, total: totalSteps })}
        </Text>
        <Text
          style={[typography.metadata, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {stepTitle}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceSubtle }]}>
        <View
          style={[
            styles.fill,
            { width: `${pct}%`, backgroundColor: colors.primary },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  track: {
    height: 6,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
