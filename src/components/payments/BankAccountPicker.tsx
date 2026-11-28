import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Eye, EyeOff, Landmark } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import type { BankAccount } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

interface BankAccountPickerProps {
  selectedBankId: string;
  onSelect: (bank: BankAccount) => void;
  excludeBankId?: string;
  title?: string;
}

export function BankAccountPicker({
  selectedBankId,
  onSelect,
  excludeBankId,
  title = 'Pay From',
}: BankAccountPickerProps) {
  const banks = useAppStore((s) => s.banks);
  const balanceVisible = useAppStore((s) => s.balanceVisible);
  const toggleBalanceVisibility = useAppStore((s) => s.toggleBalanceVisibility);

  const visibleBanks = excludeBankId
    ? banks.filter((b) => b.id !== excludeBankId)
    : banks;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={typography.cardTitle}>{title}</Text>
        <Pressable
          onPress={() => {
            haptics.selection();
            toggleBalanceVisibility();
          }}
          style={styles.eyeBtn}
          accessibilityRole="button"
        >
          {balanceVisible ? (
            <EyeOff size={13} color={colors.deepBlue} />
          ) : (
            <Eye size={13} color={colors.deepBlue} />
          )}
          <Text style={styles.eyeText}>
            {balanceVisible ? 'Hide Balance' : 'Check Balance'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.list}>
        {visibleBanks.map((bank) => {
          const selected = bank.id === selectedBankId;
          return (
            <Pressable
              key={bank.id}
              onPress={() => {
                haptics.selection();
                onSelect(bank);
              }}
              style={[styles.bankRow, selected && styles.bankRowSelected]}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <View style={styles.iconBox}>
                <Landmark size={18} color={colors.deepBlue} />
              </View>
              <View style={styles.bankInfo}>
                <View style={styles.nameRow}>
                  <Text style={typography.bodySemibold} numberOfLines={1}>
                    {bank.bankName}
                  </Text>
                  <Text style={typography.metadata}>{bank.maskedNumber}</Text>
                </View>
                <Text style={typography.metadata}>
                  {balanceVisible
                    ? `Balance: ${formatINR(bank.balance, true)}`
                    : `${bank.accountType}${bank.isPrimary ? ' • Primary' : ''}`}
                </Text>
              </View>
              {selected ? (
                <CheckCircle2 size={20} color={colors.primary} />
              ) : (
                <View style={styles.radioOuter} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSubtle,
  },
  eyeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.deepBlue,
  },
  list: {
    gap: spacing.sm,
  },
  bankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  bankRowSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceSubtle,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankInfo: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
});
