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
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { gradients, radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';

export default function InsuranceHubScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const insuranceApps = useAppStore((s) => s.insuranceApplications);

  const categories = [
    {
      id: 'health',
      title: t('insurance.healthInsurance'),
      subtitle: t('insurance.healthSub'),
      price: `${t('common.from')} ₹640/mo`,
      icon: HeartPulse,
      tint: colors.roseTint,
      color: colors.rose,
      route: '/insurance/health' as const,
    },
    {
      id: 'life',
      title: t('insurance.lifeInsurance'),
      subtitle: t('insurance.termLifeSub'),
      price: `${t('common.from')} ₹840/mo`,
      icon: Shield,
      tint: colors.indigoTint,
      color: colors.indigo,
      route: '/insurance/life' as const,
    },
    {
      id: 'car',
      title: t('insurance.carInsurance'),
      subtitle: t('insurance.carSub'),
      price: `${t('common.from')} ₹2,094/yr`,
      icon: Car,
      tint: colors.surfaceTint,
      color: colors.primary,
      route: '/insurance/motor?vehicle=car' as const,
    },
    {
      id: 'bike',
      title: t('insurance.bikeInsurance'),
      subtitle: t('insurance.bikeSub'),
      price: `${t('common.from')} ₹499/yr`,
      icon: ShieldCheck,
      tint: colors.emeraldTint,
      color: colors.emerald,
      route: '/insurance/motor?vehicle=bike' as const,
    },
    {
      id: 'travel',
      title: t('insurance.travelInsurance'),
      subtitle: t('insurance.travelSub'),
      price: t('common.explore'),
      icon: Plane,
      tint: colors.amberTint,
      color: colors.amber,
      route: '/travel' as const,
    },
  ];

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title={t('insurance.insuranceHub')}
        subtitle={t('insurance.hubSubtitle')}
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <PromotionalCard
          badge={t('insurance.brokingBadge')}
          title={t('insurance.heroTitle')}
          subtitle={t('insurance.heroSub')}
          ctaLabel={t('ai.actionCompareHealth')}
          gradientColors={gradients.navyPromo}
          icon={<ShieldCheck size={26} color="#FFFFFF" />}
          onPress={() => router.push('/insurance/health')}
          style={styles.cardGap}
        />

        <SectionHeader
          title={t('insurance.categories')}
          subtitle={t('insurance.categoriesSub')}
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
                    label={t('common.explore')}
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
              title={`${t('insurance.myPolicyApps')} (${insuranceApps.length})`}
              subtitle={t('insurance.submittedInDemo')}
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
