import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

interface AmountSliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  presets: number[];
  onChange: (next: number) => void;
}

export function AmountSliderControl({
  label,
  value,
  min,
  max,
  step,
  presets,
  onChange,
}: AmountSliderControlProps) {
  const { colors } = useThemeColors();
  const clamped = Math.min(max, Math.max(min, value));
  const pct = Math.round(((clamped - min) / (max - min)) * 100);

  const update = (next: number) => {
    const safe = Math.min(max, Math.max(min, next));
    haptics.selection();
    onChange(safe);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>
          {label}
        </Text>
        <View
          style={[
            styles.inputPill,
            { backgroundColor: colors.surfaceSubtle, borderColor: colors.primary },
          ]}
        >
          <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>₹</Text>
          <TextInput
            value={String(clamped)}
            onChangeText={(txt) => {
              const num = Number(txt.replace(/\D/g, ''));
              if (!Number.isNaN(num)) {
                onChange(Math.min(max, num));
              }
            }}
            onBlur={() => {
              if (value < min) onChange(min);
            }}
            keyboardType="numeric"
            style={[typography.currencySmall, styles.numInput, { color: colors.deepBlue }]}
          />
        </View>
      </View>

      <View style={styles.sliderRow}>
        <Pressable
          onPress={() => update(clamped - step)}
          style={[styles.stepBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
        >
          <Minus size={16} color={colors.deepBlue} />
        </Pressable>

        <View style={styles.trackWrap}>
          <View style={[styles.track, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.trackFill,
                { width: `${pct}%`, backgroundColor: colors.primary },
              ]}
            />
          </View>
          <View style={styles.minMaxRow}>
            <Text style={[typography.metadata, { color: colors.textMuted }]}>
              {formatINR(min)}
            </Text>
            <Text style={[typography.metadata, { color: colors.textMuted }]}>
              {formatINR(max)}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => update(clamped + step)}
          style={[styles.stepBtn, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
        >
          <Plus size={16} color={colors.deepBlue} />
        </Pressable>
      </View>

      <View style={styles.presetRow}>
        {presets.map((p) => {
          const active = clamped === p;
          return (
            <Pressable
              key={p}
              onPress={() => update(p)}
              style={[
                styles.presetChip,
                {
                  backgroundColor: active ? colors.deepBlue : colors.surfaceSubtle,
                  borderColor: active ? colors.deepBlue : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: active ? '#FFFFFF' : colors.deepBlue },
                ]}
              >
                {formatINR(p)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    height: 36,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  numInput: {
    minWidth: 74,
    textAlign: 'right',
    paddingVertical: 0,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackWrap: {
    flex: 1,
    gap: 4,
  },
  track: {
    height: 8,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  minMaxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    marginTop: 2,
  },
  presetChip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
