import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Bus, Plane } from 'lucide-react-native';
import { Card } from '@/components/cards/Card';
import { PaytmServiceTile, type PaytmIconName } from '@/components/common/PaytmIcon';
import { useTranslation } from '@/hooks/useTranslation';
import { radius, spacing, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

const TRAVEL_ITEMS: {
  id: string;
  labelKey: string;
  route: Href;
  icon: PaytmIconName;
}[] = [
  { id: 'flight', labelKey: 'home.flight', route: '/travel?mode=flights', icon: 'flight' },
  { id: 'bus', labelKey: 'home.bus', route: '/travel?mode=bus', icon: 'bus' },
  { id: 'train', labelKey: 'home.train', route: '/travel?mode=trains', icon: 'train' },
  { id: 'hotels', labelKey: 'home.hotels', route: '/travel?mode=hotels', icon: 'hotel' },
];

export function TravelBookingSection() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(160)}>
      <Card padding="lg" style={styles.card}>
        <Text style={[styles.heading, { color: colors.textPrimary }]}>
          {t('home.travelTickets')}
        </Text>

        <View style={styles.grid}>
          {TRAVEL_ITEMS.map((item) => (
            <PaytmServiceTile
              key={item.id}
              icon={item.icon}
              label={t(item.labelKey)}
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
              {t('home.flightsOff')}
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
              {t('home.busOff')}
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
