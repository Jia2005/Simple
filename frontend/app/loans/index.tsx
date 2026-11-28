import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  BadgeIndianRupee,
  Briefcase,
  Building2,
  ClipboardList,
  Clock,
  ShieldCheck,
  Wallet,
} from 'lucide-react-native';
import {
  AppHeader,
  Card,
  PrimaryButton,
  PromotionalCard,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { gradients, radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';

export default function LoansHubScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const activeLoans = useAppStore((s) => s.activeLoans);
  const loanApplications = useAppStore((s) => s.loanApplications);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title={t('loans.hubTitle')}
        subtitle={t('loans.hubSubtitle')}
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <PromotionalCard
          badge={t('loans.personalLoanBadge')}
          title={t('loans.personalLoanHeroTitle')}
          subtitle={t('loans.personalLoanHeroSub')}
          ctaLabel={t('ai.actionApplyPersonalLoan')}
          gradientColors={gradients.navyPromo}
          icon={<BadgeIndianRupee size={26} color="#FFFFFF" />}
          onPress={() => router.push('/loans/personal')}
          style={styles.cardGap}
        />

        <PromotionalCard
          badge={t('loans.merchantLoanBadge')}
          title={t('loans.merchantLoanHeroTitle')}
          subtitle={t('loans.merchantLoanHeroSub')}
          ctaLabel={t('loans.exploreMerchantLoan')}
          gradientColors={gradients.paytmBlue}
          icon={<Briefcase size={26} color="#FFFFFF" />}
          onPress={() => router.push('/loans/merchant')}
          style={styles.cardGap}
        />

        <SectionHeader
          title={t('loans.manageCredit')}
          subtitle={t('loans.manageCreditSub')}
        />

        <View style={styles.grid}>
          <Card padding="md" style={styles.gridCard} onPress={() => router.push('/loans/my-loans')}>
            <View style={[styles.iconBox, { backgroundColor: colors.surfaceTint }]}>
              <ClipboardList size={20} color={colors.deepBlue} />
            </View>
            <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
              {t('loans.myLoans')}
            </Text>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              {activeLoans.length} •{' '}
              {formatINR(
                activeLoans.reduce((s, l) => s + l.outstandingAmount, 0)
              )}{' '}
              {t('loans.outstanding')}
            </Text>
            <SecondaryButton
              label={t('loans.openDashboard')}
              size="sm"
              onPress={() => router.push('/loans/my-loans')}
              style={styles.smallCta}
            />
          </Card>

          <Card padding="md" style={styles.gridCard} onPress={() => router.push('/loans/status')}>
            <View style={[styles.iconBox, { backgroundColor: colors.amberTint }]}>
              <Clock size={20} color={colors.amber} />
            </View>
            <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
              {t('loans.trackStatus')}
            </Text>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              {t('loans.submittedCount', { count: loanApplications.length })}
            </Text>
            <SecondaryButton
              label={t('loans.trackNow')}
              size="sm"
              onPress={() => router.push('/loans/status')}
              style={styles.smallCta}
            />
          </Card>
        </View>

        <Card padding="lg" style={styles.cardGap}>
          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: colors.surfaceNavyTint }]}>
              <Wallet size={20} color={colors.deepBlue} />
            </View>
            <View style={styles.flex}>
              <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                {t('loans.postpaidCreditLine')}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('loans.postpaidSub')}
              </Text>
            </View>
          </View>
          <PrimaryButton
            label={t('loans.viewPostpaidLimit')}
            size="sm"
            onPress={() => router.push('/postpaid')}
            style={styles.smallCta}
          />
        </Card>

        <Card variant="tinted" padding="md" style={styles.cardGap}>
          <View style={styles.partnerHeader}>
            <Building2 size={16} color={colors.deepBlue} />
            <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>
              {t('loans.lendingPartners')}
            </Text>
          </View>
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            Aditya Birla Capital • Hero FinCorp • Clix Capital • Credit Saison India
          </Text>
        </Card>

        <View style={styles.trust}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            {t('common.demoDisclaimer')}
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  cardGap: { marginBottom: spacing.md },
  grid: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  gridCard: { flex: 1, gap: spacing.xs + 2 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallCta: { marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
  partnerHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  trust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
  },
});
