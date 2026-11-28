import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Copy, Eye, EyeOff, QrCode, ShieldCheck } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

interface UpiSummaryCardProps {
  onShowQr: () => void;
}

export function UpiSummaryCard({ onShowQr }: UpiSummaryCardProps) {
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const balanceVisible = useAppStore((s) => s.balanceVisible);
  const toggleBalanceVisibility = useAppStore((s) => s.toggleBalanceVisibility);
  const showToast = useAppStore((s) => s.showToast);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const handleCopyUpi = () => {
    haptics.light();
    showToast('UPI ID copied', 'success', user.upiId);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.bankInfo}>
          <View style={styles.upiBadge}>
            <ShieldCheck size={12} strokeWidth={2.2} color={colors.success} />
            <Text style={styles.upiBadgeText}>UPI Active</Text>
          </View>
          <Text style={styles.bankName} numberOfLines={1}>
            {primaryBank.bankName} {primaryBank.maskedNumber}
          </Text>
        </View>

        <Pressable
          onPress={() => {
            haptics.light();
            onShowQr();
          }}
          style={({ pressed }) => [styles.qrBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Show My UPI QR"
        >
          <QrCode size={16} strokeWidth={2} color={colors.deepBlue} />
          <Text style={styles.qrBtnText}>My QR</Text>
        </Pressable>
      </View>

      <View style={styles.balanceRow}>
        <View>
          <Text style={typography.metadata}>Primary Account Balance</Text>
          <Text style={[typography.currencyLarge, styles.balanceValue]}>
            {balanceVisible ? formatINR(primaryBank.balance, true) : '₹ ••••••'}
          </Text>
        </View>
        <Pressable
          onPress={() => {
            haptics.selection();
            toggleBalanceVisibility();
          }}
          style={({ pressed }) => [styles.eyeBtn, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={balanceVisible ? 'Hide balance' : 'Check balance'}
        >
          {balanceVisible ? (
            <EyeOff size={16} color={colors.deepBlue} />
          ) : (
            <Eye size={16} color={colors.deepBlue} />
          )}
          <Text style={styles.eyeBtnText}>
            {balanceVisible ? 'Hide' : 'Check Balance'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.footerRow}>
        <Pressable
          onPress={handleCopyUpi}
          style={({ pressed }) => [styles.upiChip, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Copy UPI ID"
        >
          <Text style={styles.upiIdText} numberOfLines={1}>
            UPI ID: {user.upiId}
          </Text>
          <Copy size={12} color={colors.deepBlue} />
        </Pressable>

        <Pressable
          onPress={() => {
            haptics.light();
            router.push('/bank');
          }}
          style={({ pressed }) => [styles.liteChip, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Open UPI Lite"
        >
          <Text style={styles.liteText}>
            UPI Lite: {formatINR(user.upiLiteBalance)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(0, 186, 242, 0.24)',
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  bankInfo: {
    flex: 1,
    gap: 4,
  },
  upiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  upiBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.success,
  },
  bankName: {
    ...typography.bodySemibold,
    color: colors.deepBlue,
  },
  qrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qrBtnText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  balanceValue: {
    marginTop: 2,
  },
  eyeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(0, 186, 242, 0.35)',
  },
  eyeBtnText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 41, 112, 0.08)',
  },
  upiChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  upiIdText: {
    ...typography.metadata,
    color: colors.deepBlue,
    fontWeight: '600',
    flexShrink: 1,
  },
  liteChip: {
    backgroundColor: colors.surfaceBlueLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  liteText: {
    ...typography.metadata,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  pressed: {
    opacity: 0.75,
  },
});
