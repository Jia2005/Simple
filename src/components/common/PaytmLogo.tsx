import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useThemeColors } from '@/theme';

interface PaytmLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function PaytmLogo({ size = 'md' }: PaytmLogoProps) {
  const { colors, isDark } = useThemeColors();
  const fontSize = size === 'sm' ? 18 : size === 'lg' ? 28 : 22;

  return (
    <View style={styles.container} accessibilityRole="header" accessibilityLabel="Paytm">
      <Text
        style={[
          styles.pay,
          { fontSize, color: isDark ? '#FFFFFF' : colors.deepBlue },
        ]}
      >
        Pay
      </Text>
      <Text style={[styles.tm, { fontSize, color: colors.primary }]}>tm</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  pay: {
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  tm: {
    fontWeight: '900',
    letterSpacing: -0.8,
  },
});
