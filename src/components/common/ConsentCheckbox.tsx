import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

interface ConsentCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
  description?: string;
}

export function ConsentCheckbox({
  checked,
  onToggle,
  label,
  description,
}: ConsentCheckboxProps) {
  const { colors } = useThemeColors();

  return (
    <Pressable
      onPress={() => {
        haptics.selection();
        onToggle();
      }}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: checked ? colors.surfaceSubtle : colors.white,
          borderColor: checked ? colors.primary : colors.border,
        },
        pressed && styles.pressed,
      ]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <View
        style={[
          styles.box,
          {
            backgroundColor: checked ? colors.primary : 'transparent',
            borderColor: checked ? colors.primary : colors.borderStrong,
          },
        ]}
      >
        {checked && <Check size={14} strokeWidth={3} color="#FFFFFF" />}
      </View>
      <View style={styles.textCol}>
        <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
          {label}
        </Text>
        {description && (
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            {description}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  pressed: {
    opacity: 0.8,
  },
});
