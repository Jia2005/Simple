import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Delete } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

interface NumericKeypadProps {
  value: string;
  onChange: (nextValue: string) => void;
  presets?: number[];
}

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'backspace'],
] as const;

export function NumericKeypad({
  value,
  onChange,
  presets = [100, 200, 500, 1000],
}: NumericKeypadProps) {
  const handleKeyPress = (key: string) => {
    haptics.selection();
    if (key === 'backspace') {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === '.') {
      if (value.includes('.')) return;
      onChange(value === '' ? '0.' : `${value}.`);
      return;
    }
    // Limit to 2 decimal places & 6 integer digits
    if (value.includes('.')) {
      const [, dec] = value.split('.');
      if (dec && dec.length >= 2) return;
    } else if (value.length >= 6) {
      return;
    }
    if (value === '0') {
      onChange(key);
      return;
    }
    onChange(`${value}${key}`);
  };

  const handlePreset = (amount: number) => {
    haptics.light();
    onChange(String(amount));
  };

  return (
    <View style={styles.container}>
      <View style={styles.presetsRow}>
        {presets.map((amt) => (
          <Pressable
            key={amt}
            onPress={() => handlePreset(amt)}
            style={({ pressed }) => [
              styles.presetChip,
              pressed && styles.presetPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Set amount ${amt} rupees`}
          >
            <Text style={styles.presetText}>₹{amt.toLocaleString('en-IN')}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.grid}>
        {KEYS.map((row, rIdx) => (
          <View key={rIdx} style={styles.row}>
            {row.map((key) => {
              const isBack = key === 'backspace';
              return (
                <Pressable
                  key={key}
                  onPress={() => handleKeyPress(key)}
                  style={({ pressed }) => [
                    styles.key,
                    pressed && styles.keyPressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={isBack ? 'Delete digit' : `Digit ${key}`}
                >
                  {isBack ? (
                    <Delete size={22} strokeWidth={2} color={colors.deepBlue} />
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
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: 'rgba(0, 186, 242, 0.28)',
  },
  presetPressed: {
    backgroundColor: colors.surfaceBlueLight,
  },
  presetText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  grid: {
    gap: spacing.xs + 2,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  key: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: colors.surfaceTint,
    borderColor: colors.primary,
  },
  keyText: {
    fontSize: 21,
    fontWeight: '700',
    color: colors.textPrimary,
  },
});
