import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, Clock } from 'lucide-react-native';
import {
  AppHeader,
  Card,
  EmptyState,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import { MERCHANT_TIMELINE_STEPS } from '@/data/financialJourneys';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';

export default function LoanStatusTrackerScreen() {
  const { colors } = useThemeColors();
  const loanApplications = useAppStore((s) => s.loanApplications);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title="Loan Application Status"
        subtitle="Track Personal & Merchant Applications"
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        {loanApplications.length === 0 ? (
          <EmptyState
            title="No submitted loan applications"
            description="Complete a Personal Loan or Merchant Business Loan demo journey to track its progress timeline here."
            icon={<Clock size={26} color={colors.primary} />}
            actionLabel="Explore Loans"
            onActionPress={() => router.replace('/loans')}
          />
        ) : (
          loanApplications.map((app) => (
            <Card key={app.id} padding="lg" style={styles.card}>
              <View style={styles.headerRow}>
                <View style={styles.flex}>
                  <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                    {app.lenderName}
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {app.id} • {app.type === 'merchant' ? 'Merchant Business Loan' : 'Personal Loan'}
                  </Text>
                </View>
                <View style={[styles.badge, { backgroundColor: colors.surfaceTint }]}>
                  <Text style={[styles.badgeText, { color: colors.deepBlue }]}>
                    {app.status}
                  </Text>
                </View>
              </View>

              <View style={[styles.summary, { backgroundColor: colors.surfaceSubtle }]}>
                <View>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>Requested</Text>
                  <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                    {formatINR(app.amount)}
                  </Text>
                </View>
                <View>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>Installment</Text>
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                    {app.installmentLabel}
                  </Text>
                </View>
                <View>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>Submitted</Text>
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                    {app.submittedDate}
                  </Text>
                </View>
              </View>

              <SectionHeader title="Progress Timeline (Demo)" />
              <View style={styles.timeline}>
                {MERCHANT_TIMELINE_STEPS.map((stage) => (
                  <View key={stage} style={styles.stepRow}>
                    <CheckCircle2 size={14} color={colors.success} />
                    <Text style={[typography.caption, { color: colors.textPrimary }]}>
                      {stage}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, gap: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  badgeText: { fontSize: 11, fontWeight: '700' },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
  },
  timeline: { gap: spacing.xs + 2 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
