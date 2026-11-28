import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight, Clock } from 'lucide-react-native';
import { Avatar } from '@/components/common/Avatar';
import { colors as staticColors, spacing, typography, useThemeColors } from '@/theme';
import type { Transaction } from '@/types';
import { formatSignedINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const CATEGORY_LABELS: Record<Transaction['category'], string> = {
  upi: 'UPI',
  recharge: 'Recharge',
  bills: 'Bills',
  merchant: 'Merchant',
  gold: 'Gold',
  travel: 'Travel',
  cashback: 'Cashback',
  bank: 'Bank Transfer',
  loan: 'Loan',
  insurance: 'Insurance',
};

interface TransactionRowProps {
  transaction: Transaction;
  onPress?: (transaction: Transaction) => void;
  showDivider?: boolean;
}

export function TransactionRow({
  transaction,
  onPress,
  showDivider = true,
}: TransactionRowProps) {
  const { colors } = useThemeColors();
  const isCredit = transaction.type === 'credit';
  const isPending = transaction.status === 'pending';
  const isFailed = transaction.status === 'failed';

  const handlePress = () => {
    if (!onPress) return;
    haptics.light();
    onPress(transaction);
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        showDivider && { borderBottomWidth: 1, borderBottomColor: colors.divider },
        pressed && onPress && styles.pressed,
      ]}
      accessibilityRole={onPress ? 'button' : 'summary'}
      accessibilityLabel={`${transaction.title} ${formatSignedINR(transaction.amount, transaction.type)}`}
    >
      <Avatar
        initials={transaction.avatarInitials}
        size={42}
        backgroundColor={transaction.avatarColor ?? colors.deepBlue}
      />

      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text
            style={[
              typography.bodySemibold,
              styles.titleText,
              { color: colors.textPrimary },
            ]}
            numberOfLines={1}
          >
            {transaction.title}
          </Text>
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: colors.surfaceSubtle },
            ]}
          >
            <Text style={[styles.categoryText, { color: colors.deepBlue }]}>
              {CATEGORY_LABELS[transaction.category]}
            </Text>
          </View>
        </View>
        <Text
          style={[typography.caption, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {transaction.subtitle}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            {transaction.date}, {transaction.time}
          </Text>
          {isPending && (
            <View style={styles.pendingChip}>
              <Clock size={10} color={colors.warning} />
              <Text style={styles.pendingText}>Pending</Text>
            </View>
          )}
          {isFailed && (
            <View style={styles.failedChip}>
              <Text style={styles.failedText}>Failed</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.amountCol}>
        <View style={styles.amountRow}>
          {isCredit ? (
            <ArrowDownLeft size={14} strokeWidth={2.4} color={colors.success} />
          ) : (
            <ArrowUpRight size={14} strokeWidth={2.2} color={colors.textSecondary} />
          )}
          <Text
            style={[
              typography.currencySmall,
              { color: isCredit ? colors.success : colors.textPrimary },
            ]}
          >
            {formatSignedINR(transaction.amount, transaction.type)}
          </Text>
        </View>
        <Text
          style={[
            typography.metadata,
            styles.bankLabel,
            { color: colors.textSecondary },
          ]}
          numberOfLines={1}
        >
          {transaction.bankName}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: staticColors.divider,
  },
  pressed: {
    opacity: 0.72,
  },
  details: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  titleText: {
    flexShrink: 1,
  },
  categoryBadge: {
    backgroundColor: staticColors.surfaceSubtle,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  categoryText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: staticColors.deepBlue,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  pendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: staticColors.warningLight,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  pendingText: {
    fontSize: 10,
    fontWeight: '600',
    color: staticColors.amber,
  },
  failedChip: {
    backgroundColor: staticColors.errorLight,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  failedText: {
    fontSize: 10,
    fontWeight: '600',
    color: staticColors.error,
  },
  amountCol: {
    alignItems: 'flex-end',
    gap: 3,
    maxWidth: 115,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  creditAmount: {
    color: staticColors.success,
  },
  debitAmount: {
    color: staticColors.textPrimary,
  },
  bankLabel: {
    fontSize: 10.5,
  },
});
