import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Car, HeartPulse, ShieldCheck } from 'lucide-react-native';
import {
  AppHeader,
  Card,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';

const PLANS = [
  {
    id: 'ins-1',
    title: 'Two-Wheeler Insurance',
    subtitle: 'Instant policy in 2 minutes • Cashless garages',
    priceLabel: 'From ₹499/yr',
    icon: Car,
    tint: colors.surfaceTint,
    color: colors.primary,
  },
  {
    id: 'ins-2',
    title: 'Family Health Cover',
    subtitle: '₹10 Lakh cover • 10,000+ cashless hospitals',
    priceLabel: 'From ₹640/mo',
    icon: HeartPulse,
    tint: colors.roseTint,
    color: colors.rose,
  },
  {
    id: 'ins-3',
    title: 'Comprehensive Car Protect',
    subtitle: 'Zero-depreciation & roadside assistance',
    priceLabel: 'From ₹2,499/yr',
    icon: ShieldCheck,
    tint: colors.emeraldTint,
    color: colors.emerald,
  },
];

export default function InsuranceScreen() {
  const showToast = useAppStore((s) => s.showToast);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white}>
      <AppHeader title="Paytm Insurance" subtitle="IRDAI Licensed Brokers" showBack />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <SectionHeader
          title="Protect What Matters"
          subtitle="Paperless quotes & instant policy issuance"
        />

        <View style={styles.list}>
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            return (
              <Card key={plan.id} padding="lg">
                <View style={styles.row}>
                  <View style={[styles.iconBox, { backgroundColor: plan.tint }]}>
                    <Icon size={22} color={plan.color} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={typography.cardTitle}>{plan.title}</Text>
                    <Text style={typography.caption}>{plan.subtitle}</Text>
                    <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>
                      {plan.priceLabel}
                    </Text>
                  </View>
                </View>
                <PrimaryButton
                  label="Get Instant Quote"
                  size="sm"
                  onPress={() =>
                    showToast(
                      'Quote Prepared',
                      'info',
                      `${plan.title} estimate ready (${plan.priceLabel})`
                    )
                  }
                  style={styles.btn}
                />
              </Card>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  list: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 3 },
  btn: { marginTop: spacing.md },
});
