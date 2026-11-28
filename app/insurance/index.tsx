import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  Car,
  HeartPulse,
  Plane,
  Shield,
  ShieldCheck,
} from 'lucide-react-native';
import {
  AppHeader,
  Card,
  PrimaryButton,
  PromotionalCard,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { gradients, radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';

export default function InsuranceHubScreen() {
  const { colors } = useThemeColors();
  const insuranceApps = useAppStore((s) => s.insuranceApplications);

  const categories = [
    {
      id: 'health',
      title: 'Health Insurance',
      subtitle: 'Individual & Family Floater • Cashless hospitals',
      price: 'From ₹640/mo',
      icon: HeartPulse,
      tint: colors.roseTint,
      color: colors.rose,
      route: '/insurance/health' as const,
    },
    {
      id: 'life',
      title: 'Life & Term Insurance',
      subtitle: 'Pure protection up to ₹2 Cr • Tax benefits',
      price: 'From ₹840/mo',
      icon: Shield,
      tint: colors.indigoTint,
      color: colors.indigo,
      route: '/insurance/life' as const,
    },
    {
      id: 'car',
      title: 'Car Insurance',
      subtitle: 'Comprehensive, Own Damage & Third-Party',
      price: 'From ₹2,094/yr',
      icon: Car,
      tint: colors.surfaceTint,
      color: colors.primary,
      route: '/insurance/motor?vehicle=car' as const,
    },
    {
      id: 'bike',
      title: 'Bike Insurance',
      subtitle: 'Instant two-wheeler renewal • Zero paperwork',
      price: 'From ₹499/yr',
      icon: ShieldCheck,
      tint: colors.emeraldTint,
      color: colors.emerald,
      route: '/insurance/motor?vehicle=bike' as const,
    },
    {
      id: 'travel',
      title: 'Travel Insurance',
      subtitle: 'Flight delay, baggage & trip cancellation cover',
      price: 'Explore Travel',
      icon: Plane,
      tint: colors.amberTint,
      color: colors.amber,
      route: '/travel' as const,
    },
  ];

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title="Paytm Insurance"
        subtitle="Compare Health, Term, Car & Bike (Demo)"
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <PromotionalCard
          badge="PAYTM INSURANCE BROKING • DEMO"
          title="Compare & Buy Insurance in Minutes"
          subtitle="Explore simulated quotes from Care Health, HDFC ERGO, HDFC Life, ICICI Lombard & more."
          ctaLabel="Compare Health Plans"
          gradientColors={gradients.navyPromo}
          icon={<ShieldCheck size={26} color="#FFFFFF" />}
          onPress={() => router.push('/insurance/health')}
          style={styles.cardGap}
        />

        <SectionHeader
          title="Insurance Categories"
          subtitle="Select a product to launch the full demo journey"
        />

        <View style={styles.list}>
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Card key={cat.id} padding="md" onPress={() => router.push(cat.route)}>
                <View style={styles.row}>
                  <View style={[styles.iconBox, { backgroundColor: cat.tint }]}>
                    <Icon size={22} color={cat.color} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                      {cat.title}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      {cat.subtitle}
                    </Text>
                    <Text style={[typography.metadata, { color: colors.deepBlue, fontWeight: '700' }]}>
                      {cat.price}
                    </Text>
                  </View>
                  <PrimaryButton
                    label="Explore"
                    size="sm"
                    fullWidth={false}
                    onPress={() => router.push(cat.route)}
                  />
                </View>
              </Card>
            );
          })}
        </View>

        {insuranceApps.length > 0 && (
          <Card padding="lg" style={styles.appsCard}>
            <SectionHeader
              title={`My Policy Applications (${insuranceApps.length})`}
              subtitle="Submitted in this demo session"
            />
            {insuranceApps.map((app) => (
              <View key={app.id} style={[styles.appRow, { borderBottomColor: colors.divider }]}>
                <View style={styles.flex}>
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                    {app.insurer} — {app.planName}
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {app.id} • {app.coverageLabel} • {app.status}
                  </Text>
                </View>
                <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                  {formatINR(app.premium)}
                </Text>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  cardGap: { marginBottom: spacing.md },
  list: { gap: spacing.sm + 2, marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  appsCard: { gap: spacing.sm },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
});
