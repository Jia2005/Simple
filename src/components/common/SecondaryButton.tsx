import React from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

interface SecondaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: React.ReactNode;
  size?: 'md' | 'sm';
  fullWidth?: boolean;
  style?: ViewStyle;
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  icon,
  size = 'md',
  fullWidth = true,
  style,
}: SecondaryButtonProps) {
  const handlePress = () => {
    if (disabled) return;
    haptics.light();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' ? styles.sm : styles.md,
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      {icon}
      <Text
        style={[
          typography.button,
          size === 'sm' && styles.smText,
          styles.label,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTint,
    borderWidth: 1,
    borderColor: 'rgba(0, 186, 242, 0.35)',
    gap: spacing.sm,
  },
  md: {
    height: 48,
    paddingHorizontal: spacing.xl,
  },
  sm: {
    height: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  fullWidth: {
    width: '100%',
  },
  label: {
    color: colors.deepBlue,
  },
  smText: {
    fontSize: 13,
  },
  pressed: {
    backgroundColor: colors.surfaceBlueLight,
  },
  disabled: {
    opacity: 0.5,
  },
});
