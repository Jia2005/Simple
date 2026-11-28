import React from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { radius, shadows, spacing, useThemeColors } from '@/theme';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  variant?: 'default' | 'tinted' | 'outlined';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export function Card({
  children,
  onPress,
  variant = 'default',
  padding = 'md',
  style,
}: CardProps) {
  const { colors } = useThemeColors();

  const paddingStyle =
    padding === 'none'
      ? styles.padNone
      : padding === 'sm'
        ? styles.padSm
        : padding === 'lg'
          ? styles.padLg
          : styles.padMd;

  const variantStyle: ViewStyle =
    variant === 'tinted'
      ? {
          backgroundColor: colors.surfaceSubtle,
          borderWidth: 1,
          borderColor: 'rgba(0, 186, 242, 0.24)',
        }
      : variant === 'outlined'
        ? {
            backgroundColor: colors.white,
            borderWidth: 1,
            borderColor: colors.borderStrong,
          }
        : {
            backgroundColor: colors.white,
            borderWidth: 1,
            borderColor: colors.border,
            ...shadows.card,
          };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.base,
          variantStyle,
          paddingStyle,
          pressed && styles.pressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.base, variantStyle, paddingStyle, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  padNone: {
    padding: 0,
  },
  padSm: {
    padding: spacing.md,
  },
  padMd: {
    padding: spacing.lg,
  },
  padLg: {
    padding: spacing.xl,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.992 }],
  },
});
