import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import { colors, gradients, radius, shadows, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

interface PromotionalCardProps {
  badge?: string;
  title: string;
  subtitle: string;
  ctaLabel?: string;
  gradientColors?: readonly [string, string, ...string[]];
  icon?: React.ReactNode;
  onPress: () => void;
  style?: ViewStyle;
}

export function PromotionalCard({
  badge,
  title,
  subtitle,
  ctaLabel = 'Explore',
  gradientColors = gradients.navyPromo,
  icon,
  onPress,
  style,
}: PromotionalCardProps) {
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
      accessibilityLabel={title}
    >
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.contentRow}>
          <View style={styles.textBlock}>
            {badge && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{badge}</Text>
              </View>
            )}
            <Text style={styles.title} numberOfLines={2}>
              {title}
            </Text>
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
            <View style={styles.ctaRow}>
              <Text style={styles.ctaText}>{ctaLabel}</Text>
              <ArrowRight size={14} strokeWidth={2.4} color={colors.white} />
            </View>
          </View>
          {icon && <View style={styles.iconSlot}>{icon}</View>}
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...shadows.card,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  gradient: {
    padding: spacing.lg,
    borderRadius: radius.lg,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  textBlock: {
    flex: 1,
    gap: spacing.xs + 1,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    marginBottom: 2,
  },
  badgeText: {
    ...typography.badge,
    color: colors.white,
    fontSize: 10,
  },
  title: {
    ...typography.sectionTitle,
    color: colors.white,
    fontSize: 16,
  },
  subtitle: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.84)',
    lineHeight: 17,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.xs,
  },
  ctaText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
  iconSlot: {
    width: 52,
    height: 52,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
