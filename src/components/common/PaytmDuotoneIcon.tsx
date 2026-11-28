import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

interface PaytmDuotoneIconProps {
  Icon: LucideIcon;
  label: string;
  onPress: () => void;
  badgeText?: string;
}

export function PaytmDuotoneIcon({
  Icon,
  label,
  onPress,
  badgeText,
}: PaytmDuotoneIconProps) {
  const { colors, isDark } = useThemeColors();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={() => {
        scale.value = withSpring(0.92, { damping: 14, stiffness: 260 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14, stiffness: 260 });
      }}
      onPress={() => {
        haptics.light();
        onPress();
      }}
      style={styles.item}
      accessibilityRole="button"
      accessibilityLabel={label.replace('\n', ' ')}
    >
      <Animated.View style={[styles.iconBox, animStyle]}>
        {/* Signature Paytm soft sky-blue duotone backing */}
        <View
          style={[
            styles.duotoneFill,
            { backgroundColor: isDark ? 'rgba(56, 189, 248, 0.18)' : '#D6EEFF' },
          ]}
        />
        <Icon
          size={25}
          strokeWidth={1.65}
          color={isDark ? '#E2E8F0' : '#0B3578'}
        />
        {badgeText && (
          <View style={styles.miniBadge}>
            <Text style={styles.miniBadgeText}>{badgeText}</Text>
          </View>
        )}
      </Animated.View>
      <Text
        style={[styles.label, { color: colors.textPrimary }]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    width: '24%',
    alignItems: 'center',
    gap: 7,
  },
  iconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  duotoneFill: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 10,
    bottom: 6,
    right: 6,
  },
  miniBadge: {
    position: 'absolute',
    top: -2,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  miniBadgeText: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  label: {
    fontSize: 11.8,
    lineHeight: 15.5,
    fontWeight: '500',
    textAlign: 'center',
  },
});
