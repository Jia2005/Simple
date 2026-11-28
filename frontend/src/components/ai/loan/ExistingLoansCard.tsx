import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BadgeIndianRupee, Calendar, CheckCircle2 } from 'lucide-react-native';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';

const FOLLOW_UP_PROMPTS = [
  'What is my next EMI?',
  'How much do I owe overall?',
  'Which loan will finish first?',
  'What happens if I repay extra?',
  'Show my previous repayments.',
];

export function ExistingLoansCard({
  props,
  onAskFollowUp,
}: {
  props: Record<string, any>;
  onAskFollowUp?: (query: string) => void;
}) {
  const { colors } = useThemeColors();
  const loans: any[] = props.loans || (props.lender_name ? [props] : []);
  const totals = props.totals;

  return (
    <View style={[styles.card, { backgroundColor: colors.white, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <BadgeIndianRupee size={18} color={colors.deepBlue} />
        <Text style={[typography.bodySemibold, { color: colors.deepBlue, flex: 1 }]}>
          Connected Demo Profile Loans
        </Text>
      </View>

      {totals && (
        <View style={[styles.totalsBox, { backgroundColor: colors.surfaceSubtle }]}>
          <View>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>Total Outstanding</Text>
            <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
              {formatINR(Number(totals.total_outstanding_principal || 0))}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>Combined EMI/mo</Text>
            <Text style={[typography.currencySmall, { color: colors.primary }]}>
              {formatINR(Number(totals.total_monthly_emi || 0))}
            </Text>
          </View>
        </View>
      )}

      {loans.map((loan) => (
        <View
          key={loan.id || loan.loan_account_no}
          style={[styles.loanItem, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}
        >
          <View style={styles.loanTop}>
            <View style={{ flex: 1 }}>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {loan.lender_name}
              </Text>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                {loan.loan_type} • A/c {loan.loan_account_no}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: colors.successLight }]}>
              <Text style={[styles.statusText, { color: colors.success }]}>{loan.status}</Text>
            </View>
          </View>

          <View style={styles.grid}>
            <Metric label="Original" val={formatINR(Number(loan.original_amount || 0))} />
            <Metric label="Outstanding" val={formatINR(Number(loan.outstanding_principal || 0))} />
            <Metric label="Monthly EMI" val={formatINR(Number(loan.monthly_emi || 0))} />
            <Metric label="Rate" val={`${loan.interest_rate}% p.a.`} />
          </View>

          <View style={styles.dueRow}>
            <Calendar size={13} color={colors.amber} />
            <Text style={[typography.metadata, { color: colors.textSecondary }]}>
              Next EMI: {loan.next_emi_date} • {loan.remaining_tenure_months} of {loan.original_tenure_months} months left
            </Text>
          </View>

          {Array.isArray(loan.repayments) && loan.repayments.length > 0 && (
            <View style={styles.repList}>
              {loan.repayments.slice(0, 3).map((r: any) => (
                <View key={r.id} style={styles.repRow}>
                  <CheckCircle2 size={12} color={colors.success} />
                  <Text style={[typography.metadata, { color: colors.textSecondary, flex: 1 }]}>
                    {r.paid_date} ({r.status})
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textPrimary, fontWeight: '700' }]}>
                    {formatINR(Number(r.amount || 0))}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}

      {onAskFollowUp && (
        <View style={styles.chipsWrap}>
          {FOLLOW_UP_PROMPTS.map((q) => (
            <Pressable
              key={q}
              onPress={() => onAskFollowUp(q)}
              style={[styles.chip, { backgroundColor: colors.surfaceTint, borderColor: colors.border }]}
            >
              <Text style={[styles.chipText, { color: colors.deepBlue }]}>{q}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function Metric({ label, val }: { label: string; val: string }) {
  const { colors } = useThemeColors();
  return (
    <View style={{ width: '48%' }}>
      <Text style={[typography.metadata, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: '700' }]}>{val}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  totalsBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.sm + 2,
    borderRadius: radius.sm,
  },
  loanItem: {
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: spacing.sm + 2,
    gap: spacing.xs + 2,
  },
  loanTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  statusText: { fontSize: 10, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  repList: { gap: 3, marginTop: 2 },
  repRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 11, fontWeight: '600' },
});
