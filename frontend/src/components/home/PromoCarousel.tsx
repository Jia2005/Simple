import React, { useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, type Href } from 'expo-router';
import { BadgeIndianRupee, Coins, Gift, Plane } from 'lucide-react-native';
import { PromotionalCard } from '@/components/cards/PromotionalCard';
import { colors, gradients, spacing } from '@/theme';

interface HomePromo {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  gradient: readonly [string, string, ...string[]];
  route: Href;
  icon: React.ReactNode;
}

const HOME_PROMOS: HomePromo[] = [
  {
    id: 'promo-postpaid',
    badge: 'PAYTM POSTPAID',
    title: 'Get instant credit up to ₹25,000',
    subtitle: 'Spend across 1 Cr+ stores & bills now, repay next month at 0% fee.',
    ctaLabel: 'Check Limit',
    gradient: gradients.navyPromo,
    route: '/postpaid',
    icon: <BadgeIndianRupee size={26} strokeWidth={1.8} color={colors.white} />,
  },
  {
    id: 'promo-flights',
    badge: 'FLIGHT OFFERS',
    title: 'Zero Convenience Fee on Flights',
    subtitle: 'Save up to ₹750 instantly on domestic routes with code FLYFREE.',
    ctaLabel: 'Book Flight',
    gradient: gradients.paytmBlue,
    route: '/travel?mode=flights',
    icon: <Plane size={26} strokeWidth={1.8} color={colors.white} />,
  },
  {
    id: 'promo-gold',
    badge: 'GOLD PORTFOLIO',
    title: 'Build your 24K Gold Savings',
    subtitle: 'Your locker: 1.425g (₹11,286). Buy 99.9% pure MMTC-PAMP gold from ₹10.',
    ctaLabel: 'View Portfolio',
    gradient: gradients.goldPromo,
    route: '/gold',
    icon: <Coins size={26} strokeWidth={1.8} color={colors.warning} />,
  },
  {
    id: 'promo-cashback',
    badge: 'CASHBACK OFFERS',
    title: 'Flat ₹50 Cashback on UPI Scan & Pay',
    subtitle: 'Complete 3 merchant QR payments above ₹99 & unlock instant rewards.',
    ctaLabel: 'Claim Offer',
    gradient: gradients.cashbackPromo,
    route: '/(tabs)/offers',
    icon: <Gift size={26} strokeWidth={1.8} color={colors.white} />,
  },
];

export function PromoCarousel() {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);

  const cardWidth = Math.min(width - spacing.lg * 2 - 20, 340);
  const snapInterval = cardWidth + spacing.md;

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const idx = Math.round(offsetX / snapInterval);
    if (idx !== activeIndex && idx >= 0 && idx < HOME_PROMOS.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={snapInterval}
        snapToAlignment="start"
        onScroll={handleScroll}
        scrollEventThrottle={32}
        contentContainerStyle={styles.scrollContent}
      >
        {HOME_PROMOS.map((promo) => (
          <View key={promo.id} style={{ width: cardWidth }}>
            <PromotionalCard
              badge={promo.badge}
              title={promo.title}
              subtitle={promo.subtitle}
              ctaLabel={promo.ctaLabel}
              gradientColors={promo.gradient}
              icon={promo.icon}
              onPress={() => router.push(promo.route)}
            />
          </View>
        ))}
      </ScrollView>

      <View style={styles.dotsRow}>
        {HOME_PROMOS.map((promo, index) => (
          <View
            key={promo.id}
            style={[
              styles.dot,
              index === activeIndex && styles.dotActive,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
    marginHorizontal: -spacing.lg,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm + 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.primary,
  },
});
