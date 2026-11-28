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
import { useAppStore } from '@/store/useAppStore';
import { gradients, radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';

export default function LoansHubScreen() {
  const { colors } = useThemeColors();
  const activeLoans = useAppStore((s) => s.activeLoans);
  const loanApplications = useAppStore((s) => s.loanApplications);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title="Loans & Credit"
        subtitle="Personal, Merchant & Postpaid (Demo)"
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <PromotionalCard
          badge="PERSONAL LOAN • DEMO"
          title="Instant Personal Loans up to ₹10 Lakh"
          subtitle="100% digital mock journey • Zero CIBIL impact eligibility check • Flexible 6–60 month tenure."
          ctaLabel="Apply for Personal Loan"
          gradientColors={gradients.navyPromo}
          icon={<BadgeIndianRupee size={26} color="#FFFFFF" />}
          onPress={() => router.push('/loans/personal')}
          style={styles.cardGap}
        />

        <PromotionalCard
          badge="PAYTM FOR BUSINESS"
          title="Merchant Business Loans up to ₹10 Lakh"
          subtitle="Working capital tailored for QR merchants with flexible daily/weekly repayment."
          ctaLabel="Explore Merchant Loan"
          gradientColors={gradients.paytmBlue}
          icon={<Briefcase size={26} color="#FFFFFF" />}
          onPress={() => router.push('/loans/merchant')}
          style={styles.cardGap}
        />

        <SectionHeader
          title="Manage Your Credit"
          subtitle="Active loans, applications & postpaid"
        />

        <View style={styles.grid}>
          <Card padding="md" style={styles.gridCard} onPress={() => router.push('/loans/my-loans')}>
            <View style={[styles.iconBox, { backgroundColor: colors.surfaceTint }]}>
              <ClipboardList size={20} color={colors.deepBlue} />
            </View>
            <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
              My Loans
            </Text>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              {activeLoans.length} Active •{' '}
              {formatINR(
                activeLoans.reduce((s, l) => s + l.outstandingAmount, 0)
              )}{' '}
              outstanding
            </Text>
            <SecondaryButton
              label="Open Dashboard"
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
              Track Status
            </Text>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              {loanApplications.length} submitted application(s)
            </Text>
            <SecondaryButton
              label="Track Now"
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
                Paytm Postpaid Credit Line
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Spend now, repay next month at 0% fee (Demo)
              </Text>
            </View>
          </View>
          <PrimaryButton
            label="View Postpaid Limit"
            size="sm"
            onPress={() => router.push('/postpaid')}
            style={styles.smallCta}
          />
        </Card>

        <Card variant="tinted" padding="md" style={styles.cardGap}>
          <View style={styles.partnerHeader}>
            <Building2 size={16} color={colors.deepBlue} />
            <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>
              Simulated NBFC Lending Partners
            </Text>
          </View>
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            Aditya Birla Capital • Hero FinCorp • Clix Capital • Credit Saison India
          </Text>
        </Card>

        <View style={styles.trust}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            Frontend Demo Only — No real credit checks or loan disbursals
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
