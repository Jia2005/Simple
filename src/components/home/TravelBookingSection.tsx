import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { Card } from '@/components/cards/Card';
import { SectionHeader } from '@/components/common/SectionHeader';
import { ServiceIcon } from '@/components/common/ServiceIcon';
import { TRAVEL_SERVICES } from '@/constants/services';
import { colors, radius, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

export function TravelBookingSection() {
  return (
    <Card padding="md" style={styles.card}>
      <SectionHeader
        title="Travel & Bookings"
        subtitle="Flights, IRCTC trains, buses & hotels"
        actionLabel="Explore"
        onActionPress={() => {
          haptics.light();
          router.push('/travel');
        }}
      />

      <View style={styles.grid}>
        {TRAVEL_SERVICES.map((service) => (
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

      <Pressable
        onPress={() => {
          haptics.light();
          router.push('/travel?mode=flights');
        }}
        style={({ pressed }) => [styles.dealStrip, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <Sparkles size={14} color={colors.deepBlue} />
        <Text style={styles.dealText} numberOfLines={1}>
          Free Cancellation Protect on Flights & Trains — Zero Fee
        </Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dealStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  dealText: {
    flex: 1,
    ...typography.metadata,
    fontWeight: '600',
    color: colors.deepBlue,
  },
  pressed: {
    opacity: 0.78,
  },
});
