import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '@/theme';

interface AvatarProps {
  initials: string;
  size?: number;
  backgroundColor?: string;
  textColor?: string;
  verified?: boolean;
  style?: ViewStyle;
}

export function Avatar({
  initials,
  size = 40,
  backgroundColor = colors.deepBlue,
  textColor = colors.white,
  verified = false,
  style,
}: AvatarProps) {
  const fontSize = Math.round(size * 0.36);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        },
        style,
      ]}
    >
      <Text style={[styles.initials, { fontSize, color: textColor }]} numberOfLines={1}>
        {initials.slice(0, 2).toUpperCase()}
      </Text>
      {verified && (
        <View
          style={[
            styles.verifiedDot,
            {
              width: Math.max(10, size * 0.26),
              height: Math.max(10, size * 0.26),
              borderRadius: size * 0.15,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  initials: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  verifiedDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
});
