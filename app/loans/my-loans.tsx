import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  BadgeIndianRupee,
  Calendar,
  CheckCircle2,
  Download,
  HelpCircle,
} from 'lucide-react-native';
import {
  AppHeader,
  BottomSheet,
  Card,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { ActiveLoan } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function MyLoansScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const activeLoans = useAppStore((s) => s.activeLoans);
  const loanApplications = useAppStore((s) => s.loanApplications);
  const recordLoanRepayment = useAppStore((s) => s.recordLoanRepayment);
  const showToast = useAppStore((s) => s.showToast);

  const [repayTarget, setRepayTarget] = useState<{
    loan: ActiveLoan;
    isForeclosure: boolean;
  } | null>(null);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title={t('loans.myLoans')}
        subtitle={t('loans.activeLoans')}
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <SectionHeader
          title={`${t('loans.activeLoans')} (${activeLoans.length})`}
          actionLabel={t('loans.newLoan')}
          onActionPress={() => router.push('/loans')}
        />

        {activeLoans.length === 0 ? (
          <EmptyState
            title={t('loans.noActiveLoans')}
            description={t('loans.noActiveLoansDesc')}
            actionLabel={t('loans.exploreLoans')}
            onActionPress={() => router.push('/loans')}
          />
        ) : (
          activeLoans.map((loan) => (
            <Card key={loan.id} padding="lg" style={styles.card}>
              <View style={styles.topRow}>
                <View style={[styles.iconBox, { backgroundColor: colors.surfaceTint }]}>
                  <BadgeIndianRupee size={20} color={colors.deepBlue} />
                </View>
                <View style={styles.flex}>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                    {loan.lenderName}
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    A/c {loan.loanAccountNo} • {loan.tenureRemaining}
                  </Text>
                </View>
              </View>

              <View style={[styles.metrics, { backgroundColor: colors.surfaceSubtle }]}>
                <View>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {t('loans.outstanding')}
                  </Text>
                  <Text style={[typography.currencyMedium, { color: colors.deepBlue }]}>
                    {formatINR(loan.outstandingAmount)}
                  </Text>
                </View>
                <View style={styles.alignRight}>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {t('loans.monthlyEmi')}
                  </Text>
                  <Text style={[typography.currencySmall, { color: colors.textPrimary }]}>
                    {formatINR(loan.emiAmount)}
                  </Text>
                </View>
              </View>

              <View style={styles.dueRow}>
                <Calendar size={14} color={colors.amber} />
                <Text style={[typography.caption, { color: colors.textSecondary }]}>
                  {t('loans.nextEmiDue')}: {loan.nextEmiDate} • {t('loans.interestRate')} {loan.interestRate}% p.a.
                </Text>
              </View>

              <View style={styles.btnRow}>
                <PrimaryButton
                  label={t('loans.payEmi')}
                  size="sm"
                  onPress={() => setRepayTarget({ loan, isForeclosure: false })}
                  style={styles.flex}
                />
                <SecondaryButton
                  label={t('loans.foreclose')}
                  size="sm"
                  onPress={() => setRepayTarget({ loan, isForeclosure: true })}
                  style={styles.flex}
                />
              </View>

              <SecondaryButton
                label={t('loans.downloadStatement')}
                icon={<Download size={14} color={colors.deepBlue} />}
                size="sm"
                onPress={() => {
                  haptics.success();
                  showToast(t('loans.statementDownloaded'), 'success', `${loan.loanAccountNo}_Statement.pdf`);
                }}
              />

              <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: '700', marginTop: 4 }]}>
                {t('loans.recentRepayments')}
              </Text>
              {loan.repayments.slice(0, 3).map((rep) => (
                <View key={rep.id} style={styles.repRow}>
                  <CheckCircle2 size={14} color={colors.success} />
                  <Text style={[typography.caption, styles.flex, { color: colors.textPrimary }]}>
                    {t('loans.emiPaid')} • {rep.date}
                  </Text>
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                    {formatINR(rep.amount)}
                  </Text>
                </View>
              ))}
            </Card>
          ))
        )}

        <Card padding="lg" style={styles.card}>
          <SectionHeader
            title={`${t('loans.submittedApplications')} (${loanApplications.length})`}
            actionLabel={t('loans.trackAll')}
            onActionPress={() => router.push('/loans/status')}
          />
          {loanApplications.length === 0 ? (
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('loans.noSubmittedAppsDesc')}
            </Text>
          ) : (
            loanApplications.slice(0, 3).map((app) => (
              <View key={app.id} style={styles.appRow}>
                <View style={styles.flex}>
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                    {app.lenderName} ({app.type === 'merchant' ? t('loans.businessLoan') : t('loans.personalLoan')})
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {app.id} • {app.status}
                  </Text>
                </View>
                <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                  {formatINR(app.amount)}
                </Text>
              </View>
            ))
          )}
        </Card>

        <SecondaryButton
          label={t('loans.loanSupport')}
          icon={<HelpCircle size={15} color={colors.deepBlue} />}
          onPress={() =>
            showToast(t('loans.loanSupport'), 'info', '#LN-2026-104')
          }
        />
      </ScrollView>

      <BottomSheet
        visible={Boolean(repayTarget)}
        onClose={() => setRepayTarget(null)}
        title={repayTarget?.isForeclosure ? t('loans.foreclose') : t('loans.payEmi')}
        subtitle={repayTarget?.loan.lenderName}
      >
        {repayTarget && (
          <View style={styles.sheetBody}>
            <Text style={typography.body}>
              {repayTarget.isForeclosure
                ? t('loans.forecloseConfirmMsg', { amount: formatINR(repayTarget.loan.outstandingAmount) })
                : t('loans.payEmiConfirmMsg', { amount: formatINR(repayTarget.loan.emiAmount) })}
            </Text>
            <PrimaryButton
              label={`${t('common.confirm')} ${formatINR(
                repayTarget.isForeclosure
                  ? repayTarget.loan.outstandingAmount
                  : repayTarget.loan.emiAmount
              )}`}
              variant="navy"
              onPress={() => {
                const amt = repayTarget.isForeclosure
                  ? repayTarget.loan.outstandingAmount
                  : repayTarget.loan.emiAmount;
                haptics.success();
                recordLoanRepayment(repayTarget.loan.id, amt, repayTarget.isForeclosure);
                setRepayTarget(null);
                showToast(t('loans.paymentRecorded'), 'success');
              }}
            />
          </View>
        )}
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.sm + 2 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
  },
  alignRight: { alignItems: 'flex-end' },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  repRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 3 },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + 2,
  },
  sheetBody: { gap: spacing.md },
});
