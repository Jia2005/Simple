import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BadgeIndianRupee, Calendar, ShieldCheck } from 'lucide-react-native';
import {
  AppHeader,
  Card,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function PostpaidScreen() {
  const user = useAppStore((s) => s.user);
  const addDemoTransaction = useAppStore((s) => s.addDemoTransaction);
  const showToast = useAppStore((s) => s.showToast);

  const available = Math.max(0, user.postpaidLimit - user.postpaidUsed);
  const usedRatio = Math.min(1, user.postpaidUsed / user.postpaidLimit);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white}>
      <AppHeader title="Paytm Postpaid" subtitle="Spend now, pay next month" showBack />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Card variant="tinted" padding="lg" style={styles.card}>
          <View style={styles.headerRow}>
            <BadgeIndianRupee size={22} color={colors.deepBlue} />
            <Text style={typography.cardTitle}>Postpaid Lite Credit Line</Text>
          </View>
          <Text style={typography.metadata}>Available Limit</Text>
          <Text style={typography.currencyLarge}>{formatINR(available)}</Text>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(usedRatio * 100)}%` }]} />
          </View>

          <View style={styles.limitRow}>
            <Text style={typography.caption}>
              Used: {formatINR(user.postpaidUsed)}
            </Text>
            <Text style={typography.caption}>
              Total Limit: {formatINR(user.postpaidLimit)}
            </Text>
          </View>
        </Card>

        <Card padding="lg" style={styles.card}>
          <SectionHeader title="Current Statement" subtitle="0% interest if paid by 7th" />
          <View style={styles.row}>
            <Calendar size={16} color={colors.primary} />
            <Text style={typography.bodyMedium}>Next Bill Due: 07 Dec 2026</Text>
          </View>
          <View style={styles.row}>
            <ShieldCheck size={16} color={colors.success} />
            <Text style={typography.bodyMedium}>
              Accepted at 1 Cr+ merchants & billers
            </Text>
          </View>

          <PrimaryButton
            label={`Repay ${formatINR(user.postpaidUsed)} Now`}
            onPress={() => {
              haptics.success();
              addDemoTransaction({
                title: 'Paytm Postpaid Repayment',
                subtitle: 'Monthly Credit Line Settlement',
                amount: user.postpaidUsed,
                type: 'debit',
                status: 'completed',
                category: 'bills',
                bankName: 'HDFC Bank ••4821',
                avatarInitials: 'PP',
                avatarColor: colors.deepBlue,
              });
              showToast(
                'Postpaid bill repaid',
                'success',
                `${formatINR(user.postpaidUsed)} recorded in demo history`
              );
            }}
            style={styles.cta}
          />
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  progressTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    overflow: 'hidden',
    marginTop: spacing.xs,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  limitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cta: { marginTop: spacing.md },
});
