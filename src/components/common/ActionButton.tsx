import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

interface ActionButtonProps {
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  variant?: 'pill' | 'chip' | 'compact';
  active?: boolean;
  style?: ViewStyle;
}

export function ActionButton({
  label,
  icon,
  onPress,
  variant = 'pill',
  active = false,
  style,
}: ActionButtonProps) {
  const handlePress = () => {
    haptics.light();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        variant === 'pill' && styles.pill,
        variant === 'chip' && styles.chip,
        variant === 'compact' && styles.compact,
        active && styles.active,
        pressed && styles.pressed,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.iconWrap}>{icon}</View>
      <Text
        style={[
          styles.label,
          active && styles.activeLabel,
          variant === 'compact' && styles.compactLabel,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.md,
  },
  compact: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceSubtle,
    borderColor: 'transparent',
  },
  active: {
    backgroundColor: colors.deepBlue,
    borderColor: colors.deepBlue,
  },
  pressed: {
    opacity: 0.78,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  compactLabel: {
    color: colors.deepBlue,
    fontSize: 12,
  },
  activeLabel: {
    color: colors.white,
  },
});
