import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, ShieldCheck, Ticket } from 'lucide-react-native';
import { Card } from '@/components/cards/Card';
import { SectionHeader } from '@/components/common/SectionHeader';
import { ServiceIcon } from '@/components/common/ServiceIcon';
import { RECHARGE_BILL_SERVICES } from '@/constants/services';
import { colors, radius, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

export function RechargeBillsSection() {
  const primaryGrid = RECHARGE_BILL_SERVICES.slice(0, 8);

  return (
    <Card padding="md" style={styles.card}>
      <SectionHeader
        title="Recharge & Bills"
        subtitle="Instant BBPS payments • Zero hidden charges"
        actionLabel="View All"
        onActionPress={() => {
          haptics.light();
          router.push('/services');
        }}
      />

      <View style={styles.grid}>
        {primaryGrid.map((service) => (
          <ServiceIcon
            key={service.id}
            icon={service.icon}
            label={service.label}
            tintBg={service.tintBg}
            iconColor={service.iconColor}
            badge={service.badge}
            onPress={() => router.push(service.route)}
          />
        ))}
      </View>

      <View style={styles.moreRow}>
        <Pressable
          onPress={() => {
            haptics.light();
            router.push('/insurance');
          }}
          style={({ pressed }) => [styles.morePill, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Insurance"
        >
          <View style={[styles.miniIcon, { backgroundColor: colors.emeraldTint }]}>
            <ShieldCheck size={15} color={colors.emerald} />
          </View>
          <Text style={styles.moreLabel} numberOfLines={1}>
            Insurance
          </Text>
          <ChevronRight size={14} color={colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={() => {
            haptics.light();
            router.push('/travel?mode=metro');
          }}
          style={({ pressed }) => [styles.morePill, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Metro Recharge"
        >
          <View style={[styles.miniIcon, { backgroundColor: colors.purpleTint }]}>
            <Ticket size={15} color={colors.purple} />
          </View>
          <Text style={styles.moreLabel} numberOfLines={1}>
            Metro Recharge
          </Text>
          <ChevronRight size={14} color={colors.textMuted} />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.md,
  },
  moreRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  morePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  miniIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreLabel: {
    flex: 1,
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});
