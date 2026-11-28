import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import {
  ArrowUpRight,
  BadgeIndianRupee,
  Briefcase,
  Building2,
  Bus,
  CalendarDays,
  Car,
  Clapperboard,
  Coins,
  CreditCard,
  Droplets,
  FileText,
  Flame,
  Gift,
  HeartPulse,
  History,
  Hotel,
  Landmark,
  Phone,
  Plane,
  ScanLine,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Ticket,
  TrainFront,
  TrendingUp,
  Tv,
  UserCheck,
  Wallet,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { colors, iconSizes, radius, spacing, typography } from '@/theme';
import type { ServiceIconName } from '@/types';
import { haptics } from '@/utils/haptics';

export const SERVICE_ICON_MAP: Record<ServiceIconName, LucideIcon> = {
  ScanLine,
  Smartphone,
  Landmark,
  UserCheck,
  Wallet,
  Zap,
  Tv,
  CreditCard,
  Flame,
  Wifi,
  Droplets,
  Plane,
  TrainFront,
  Bus,
  Coins,
  ShieldCheck,
  BadgeIndianRupee,
  FileText,
  ArrowUpRight,
  Building2,
  Gift,
  Ticket,
  Car,
  HeartPulse,
  History,
  Settings,
  TrendingUp,
  Hotel,
  Briefcase,
  Phone,
  Clapperboard,
  CalendarDays,
  ShoppingBag,
};

interface ServiceIconProps {
  icon: ServiceIconName;
  label: string;
  onPress: () => void;
  tintBg?: string;
  iconColor?: string;
  badge?: string;
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
}

export function ServiceIcon({
  icon,
  label,
  onPress,
  tintBg = colors.surfaceTint,
  iconColor = colors.deepBlue,
  badge,
  size = 'md',
  style,
}: ServiceIconProps) {
  const IconComponent = SERVICE_ICON_MAP[icon] ?? Wallet;
  const boxSize = size === 'sm' ? 42 : size === 'lg' ? 54 : 48;
  const glyphSize = size === 'sm' ? 19 : size === 'lg' ? 25 : iconSizes.md;

  const handlePress = () => {
    haptics.light();
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.wrapper,
        pressed && styles.pressed,
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label.replace('\n', ' ')}
    >
      <View style={styles.iconSlot}>
        <View
          style={[
            styles.iconContainer,
            {
              width: boxSize,
              height: boxSize,
              borderRadius: boxSize / 2,
              backgroundColor: tintBg,
            },
          ]}
        >
          <IconComponent
            size={glyphSize}
            strokeWidth={iconSizes.strokeWidth}
            color={iconColor}
          />
        </View>
        {badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText} numberOfLines={1}>
              {badge}
            </Text>
          </View>
        )}
      </View>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    width: '25%',
    paddingVertical: spacing.xs,
    paddingHorizontal: 2,
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.96 }],
  },
  iconSlot: {
    position: 'relative',
    marginBottom: spacing.xs + 2,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 186, 242, 0.14)',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    backgroundColor: colors.deepBlue,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: radius.xs,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  badgeText: {
    ...typography.badge,
    fontSize: 8.5,
    lineHeight: 11,
    color: colors.white,
  },
  label: {
    ...typography.metadata,
    color: colors.textPrimary,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 14,
  },
});
