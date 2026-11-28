import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ArrowRight } from 'lucide-react-native';
import { Card } from '@/components/cards/Card';
import { PaytmServiceTile, type PaytmIconName } from '@/components/common/PaytmIcon';
import { spacing, useThemeColors } from '@/theme';
import { haptics } from '@/utils/haptics';

const SHORTCUTS: {
  id: string;
  label: string;
  route: Href;
  icon: PaytmIconName;
}[] = [
  { id: 'mob', label: 'Mobile\nRecharge', route: '/recharge', icon: 'mobile-recharge' },
  { id: 'ft', label: 'FASTag\nRecharge', route: '/recharge/fastag', icon: 'fastag' },
  { id: 'el', label: 'Electricity\nBill', route: '/bills/electricity', icon: 'electricity' },
  { id: 'dth', label: 'DTH\nRecharge', route: '/recharge/dth', icon: 'dth' },
  { id: 'cc', label: 'Credit Card\nBill', route: '/bills/credit-card', icon: 'credit-card' },
  { id: 'postpaid', label: 'Mobile\nPostpaid', route: '/bills/mobile-postpaid', icon: 'mobile-postpaid' },
  { id: 'emi', label: 'Loan EMI\nPayment', route: '/bills/loan-emi', icon: 'loan-emi' },
  { id: 'broad', label: 'Broadband\n& Bills', route: '/bills', icon: 'broadband' },
];

export function RechargeBillsSection() {
  const { colors } = useThemeColors();

  return (
    <Animated.View entering={FadeInDown.duration(380).delay(90)}>
      <Card padding="lg" style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={[styles.heading, { color: colors.textPrimary }]}>
            Recharge & Bills
          </Text>
          <Pressable
            onPress={() => {
              haptics.light();
              router.push('/services');
            }}
            style={({ pressed }) => [styles.viewAllBtn, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.viewAllText}>View All</Text>
            <ArrowRight size={15} strokeWidth={2.2} color="#1565C0" />
          </Pressable>
        </View>

        <View style={styles.grid}>
          {SHORTCUTS.map((item) => (
            <PaytmServiceTile
              key={item.id}
              icon={item.icon}
              label={item.label}
              onPress={() => router.push(item.route)}
            />
          ))}
        </View>

        <View style={styles.indicatorTrack}>
          <View style={styles.indicatorActive} />
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1565C0',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.lg,
  },
  indicatorTrack: {
    alignSelf: 'center',
    width: 34,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    marginTop: spacing.lg,
    overflow: 'hidden',
  },
  indicatorActive: {
    width: 16,
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#6B7280',
  },
  pressed: {
    opacity: 0.72,
  },
});
