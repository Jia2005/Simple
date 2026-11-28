import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Bus, Hotel, Plane, TrainFront } from 'lucide-react-native';
import { Card } from '@/components/cards/Card';
import { PaytmDuotoneIcon } from '@/components/common/PaytmDuotoneIcon';
import { radius, spacing, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

const TRAVEL_ITEMS: {
  id: string;
  label: string;
  route: Href;
  Icon: typeof Plane;
}[] = [
  { id: 'flight', label: 'Flight', route: '/travel?mode=flights', Icon: Plane },
  { id: 'bus', label: 'Bus', route: '/travel?mode=bus', Icon: Bus },
  { id: 'train', label: 'Train', route: '/travel?mode=trains', Icon: TrainFront },
  { id: 'hotels', label: 'Hotels', route: '/travel?mode=hotels', Icon: Hotel },
];

export function TravelBookingSection() {
  const { colors } = useThemeColors();

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(160)}>
      <Card padding="lg" style={styles.card}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          Travel & Tickets
        </Text>

        <View style={styles.grid}>
          {TRAVEL_ITEMS.map((item) => (
            <PaytmDuotoneIcon
              key={item.id}
              Icon={item.Icon}
              label={item.label}
              onPress={() => router.push(item.route)}
            />
          ))}
        </View>

        <View style={styles.pillsRow}>
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/travel?mode=flights');
            }}
            style={({ pressed }) => [
              styles.dealPill,
              { backgroundColor: colors.surfaceSubtle },
              pressed && styles.pressed,
            ]}
          >
            <Plane size={14} color={colors.deepBlue} />
            <Text
              style={[styles.dealText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              ₹1200 OFF* on Flights
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/travel?mode=bus');
            }}
            style={({ pressed }) => [
              styles.dealPill,
              { backgroundColor: colors.surfaceSubtle },
              pressed && styles.pressed,
            ]}
          >
            <Bus size={14} color={colors.deepBlue} />
            <Text
              style={[styles.dealText, { color: colors.textPrimary }]}
              numberOfLines={1}
            >
              15% OFF* on Bus
            </Text>
          </Pressable>
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dealPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  dealText: {
    fontSize: 11.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
