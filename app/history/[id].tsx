import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  HelpCircle,
  Send,
  Share2,
  XCircle,
} from 'lucide-react-native';
import {
  AppHeader,
  Avatar,
  Card,
  EmptyState,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { formatSignedINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function TransactionDetailScreen() {
  const { colors } = useThemeColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAppStore((s) => s.user);
  const transactions = useAppStore((s) => s.transactions);
  const hiddenIds = useAppStore((s) => s.hiddenTransactionIds);
  const toggleHideTransaction = useAppStore((s) => s.toggleHideTransaction);
  const showToast = useAppStore((s) => s.showToast);

  const transaction = transactions.find((t) => t.id === id);

  if (!transaction) {
    return (
      <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
        <AppHeader title="Transaction Details" showBack />
        <EmptyState
          title="Transaction not found"
          description="This receipt could not be located in your demo passbook."
          actionLabel="Back to History"
          onActionPress={() => router.replace('/history')}
        />
      </ScreenContainer>
    );
  }

  const isCredit = transaction.type === 'credit';
  const isHidden = hiddenIds.includes(transaction.id);
  const StatusIcon =
    transaction.status === 'completed'
      ? CheckCircle2
      : transaction.status === 'pending'
        ? Clock
        : XCircle;
  const statusColor =
    transaction.status === 'completed'
      ? colors.success
      : transaction.status === 'pending'
        ? colors.warning
        : colors.error;

  const senderLabel = isCredit
    ? transaction.title
    : `${user.name} (${user.upiId})`;
  const recipientLabel = isCredit
    ? `${user.name} (${user.upiId})`
    : transaction.title;

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF">
      <AppHeader
        title="Transaction Details"
        subtitle={`ID: ${transaction.id.toUpperCase()}`}
        showBack
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <Card variant="tinted" padding="lg" style={styles.heroCard}>
          <Avatar
            initials={transaction.avatarInitials}
            size={56}
            backgroundColor={transaction.avatarColor ?? '#002970'}
          />
          <Text
            style={[
              typography.sectionTitle,
              styles.merchantName,
              { color: colors.textPrimary },
            ]}
          >
            {transaction.title}
          </Text>

          <Text
            style={[
              typography.currencyLarge,
              styles.amount,
              { color: isCredit ? colors.success : colors.deepBlue },
            ]}
          >
            {formatSignedINR(transaction.amount, transaction.type)}
          </Text>

          <View style={[styles.statusPill, { backgroundColor: colors.white }]}>
            <StatusIcon size={14} color={statusColor} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {transaction.status.toUpperCase()}
            </Text>
          </View>
        </Card>

        <Card padding="lg" style={styles.detailsCard}>
          <DetailRow label="Recipient" value={recipientLabel} />
          <DetailRow label="Sender" value={senderLabel} />
          <DetailRow label="Date" value={transaction.date} />
          <DetailRow label="Time" value={transaction.time} />
          <DetailRow label="Transaction ID" value={transaction.id.toUpperCase()} />
          <DetailRow label="Payment Method" value={transaction.bankName} />
          <DetailRow label="UPI Reference" value={transaction.upiRef} />
          <DetailRow label="Notes" value={transaction.subtitle} isLast />
        </Card>

        <View style={styles.actionsRow}>
          <SecondaryButton
            label="Share Receipt"
            icon={<Share2 size={15} color={colors.deepBlue} />}
            onPress={() => {
              haptics.light();
              showToast('Receipt shared', 'info', `${transaction.title} • ${transaction.upiRef}`);
            }}
            style={styles.flexBtn}
          />
          <SecondaryButton
            label="Download"
            icon={<Download size={15} color={colors.deepBlue} />}
            onPress={() => {
              haptics.success();
              showToast('Receipt downloaded', 'success', `Ref ${transaction.upiRef}.pdf`);
            }}
            style={styles.flexBtn}
          />
        </View>

        <PrimaryButton
          label={isCredit ? 'Send Money Back' : 'Pay Again'}
          icon={<Send size={16} color="#FFFFFF" />}
          onPress={() => router.push('/payments/contacts')}
          style={styles.primaryCta}
        />

        <View style={styles.actionsRow}>
          <SecondaryButton
            label="Copy UPI Ref"
            icon={<Copy size={15} color={colors.deepBlue} />}
            onPress={() => {
              haptics.light();
              showToast('UPI Reference copied', 'success', transaction.upiRef);
            }}
            style={styles.flexBtn}
          />
          <SecondaryButton
            label={isHidden ? 'Unhide (Demo)' : 'Hide (Demo)'}
            icon={
              isHidden ? (
                <Eye size={15} color={colors.deepBlue} />
              ) : (
                <EyeOff size={15} color={colors.deepBlue} />
              )
            }
            onPress={() => {
              haptics.selection();
              toggleHideTransaction(transaction.id);
              showToast(
                isHidden ? 'Transaction visible again' : 'Transaction hidden from Home & History',
                'info'
              );
            }}
            style={styles.flexBtn}
          />
        </View>

        <SecondaryButton
          label="Need Help with this Payment?"
          icon={<HelpCircle size={15} color={colors.deepBlue} />}
          onPress={() =>
            showToast(
              '24x7 Help Desk',
              'info',
              `Support inquiry preview opened for Ref ${transaction.upiRef}`
            )
          }
          style={styles.helpBtn}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

function DetailRow({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: string;
  isLast?: boolean;
}) {
  const { colors } = useThemeColors();
  return (
    <View
      style={[
        styles.detailRow,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.divider },
      ]}
    >
      <Text style={[typography.caption, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text
        style={[
          typography.bodySemibold,
          styles.detailValue,
          { color: colors.textPrimary },
        ]}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  heroCard: {
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.md,
  },
  merchantName: { marginTop: spacing.xs },
  amount: { marginTop: spacing.xs },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
    marginTop: spacing.xs,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  detailsCard: { marginBottom: spacing.md },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  detailValue: { flex: 1, textAlign: 'right' },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  flexBtn: { flex: 1 },
  primaryCta: { marginBottom: spacing.md },
  helpBtn: { marginTop: 0 },
});
