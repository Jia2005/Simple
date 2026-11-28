import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Lock, ShieldCheck } from 'lucide-react-native';
import { BottomSheet } from '@/components/common/BottomSheet';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { useTranslation } from '@/hooks/useTranslation';
import { colors, radius, spacing, typography } from '@/theme';
import type { BankAccount } from '@/types';
import { formatINR } from '@/utils/formatters';

interface PaymentConfirmSheetProps {
  visible: boolean;
  onClose: () => void;
  recipientName: string;
  recipientUpi: string;
  amount: number;
  bank: BankAccount;
  note?: string;
  simulateFailure: boolean;
  onToggleSimulateFailure: (val: boolean) => void;
  onConfirm: () => void;
  loading?: boolean;
}

export function PaymentConfirmSheet({
  visible,
  onClose,
  recipientName,
  recipientUpi,
  amount,
  bank,
  note,
  simulateFailure,
  onToggleSimulateFailure,
  onConfirm,
  loading = false,
}: PaymentConfirmSheetProps) {
  const { t } = useTranslation();
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('transfer.confirmPayment')}
      subtitle={t('transfer.reviewDetails')}
    >
      <View style={styles.body}>
        <View style={styles.amountHero}>
          <Text style={typography.metadata}>{t('transfer.payingTo')} {recipientName}</Text>
          <Text style={typography.currencyLarge}>{formatINR(amount, true)}</Text>
          <Text style={typography.caption}>{recipientUpi}</Text>
        </View>

        <View style={styles.rowsBox}>
          <View style={styles.row}>
            <Text style={typography.caption}>{t('history.paymentMethod')}</Text>
            <Text style={typography.bodySemibold}>
              {bank.bankName} {bank.maskedNumber}
            </Text>
          </View>
          {note ? (
            <View style={styles.row}>
              <Text style={typography.caption}>{t('transfer.note')}</Text>
              <Text style={typography.bodySemibold} numberOfLines={1}>
                {note}
              </Text>
            </View>
          ) : null}
          <View style={[styles.row, styles.noBorder]}>
            <Text style={typography.caption}>{t('transfer.convenienceFee')}</Text>
            <Text style={[typography.bodySemibold, { color: colors.success }]}>
              ₹0 ({t('common.free')})
            </Text>
          </View>
        </View>

        <View style={styles.demoToggleRow}>
          <View style={styles.flex}>
            <Text style={typography.caption}>{t('transfer.simulateDecline')}</Text>
            <Text style={typography.metadata}>
              {t('transfer.simulateDeclineSub')}
            </Text>
          </View>
          <Switch
            value={simulateFailure}
            onValueChange={onToggleSimulateFailure}
            trackColor={{ false: colors.borderStrong, true: colors.error }}
            thumbColor={colors.white}
          />
        </View>

        <PrimaryButton
          label={`${t('common.confirm')} • ${formatINR(amount)}`}
          icon={<Lock size={15} color={colors.white} />}
          onPress={onConfirm}
          loading={loading}
          variant="navy"
        />

        <View style={styles.trustRow}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={typography.metadata}>
            {t('home.securedByPaytm')}
          </Text>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: spacing.md,
  },
  amountHero: {
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: 4,
  },
  rowsBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    gap: spacing.md,
  },
  noBorder: {
    borderBottomWidth: 0,
  },
  demoToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
