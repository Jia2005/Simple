import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { CheckCircle2, Eye, EyeOff, Landmark, Plus, Wallet } from 'lucide-react-native';
import {
  AppHeader,
  Card,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function BankScreen() {
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const balanceVisible = useAppStore((s) => s.balanceVisible);
  const upiLiteEnabled = useAppStore((s) => s.upiLiteEnabled);
  const toggleBalanceVisibility = useAppStore((s) => s.toggleBalanceVisibility);
  const toggleUpiLite = useAppStore((s) => s.toggleUpiLite);
  const setPrimaryBank = useAppStore((s) => s.setPrimaryBank);
  const showToast = useAppStore((s) => s.showToast);

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white}>
      <AppHeader title="Bank Accounts & UPI" subtitle="Manage linked accounts" showBack />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Card variant="tinted" padding="lg" style={styles.card}>
          <View style={styles.liteRow}>
            <View style={styles.liteIcon}>
              <Wallet size={22} color={colors.deepBlue} />
            </View>
            <View style={styles.flex}>
              <Text style={typography.cardTitle}>UPI Lite</Text>
              <Text style={typography.caption}>
                PIN-free instant payments up to ₹500
              </Text>
              <Text style={[typography.currencyMedium, styles.liteBalance]}>
                {formatINR(user.upiLiteBalance)}
              </Text>
            </View>
            <Switch
              value={upiLiteEnabled}
              onValueChange={() => {
                haptics.selection();
                toggleUpiLite();
                showToast(
                  upiLiteEnabled ? 'UPI Lite paused' : 'UPI Lite active',
                  'info'
                );
              }}
              trackColor={{ false: colors.borderStrong, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>
        </Card>

        <SectionHeader
          title="Linked Bank Accounts"
          actionLabel={balanceVisible ? 'Hide All' : 'Show Balances'}
          onActionPress={() => {
            haptics.selection();
            toggleBalanceVisibility();
          }}
        />

        <View style={styles.bankList}>
          {banks.map((bank) => (
            <Card key={bank.id} padding="lg">
              <View style={styles.bankTop}>
                <View style={styles.bankIcon}>
                  <Landmark size={20} color={colors.deepBlue} />
                </View>
                <View style={styles.flex}>
                  <Text style={typography.cardTitle}>{bank.bankName}</Text>
                  <Text style={typography.caption}>
                    {bank.accountType} • {bank.maskedNumber}
                  </Text>
                  <Text style={typography.metadata}>IFSC: {bank.ifsc}</Text>
                </View>
                {bank.isPrimary && (
                  <View style={styles.primaryBadge}>
                    <CheckCircle2 size={12} color={colors.success} />
                    <Text style={styles.primaryText}>Primary</Text>
                  </View>
                )}
              </View>

              <View style={styles.bankBottom}>
                <View>
                  <Text style={typography.metadata}>Available Balance</Text>
                  <Text style={typography.currencyMedium}>
                    {balanceVisible ? formatINR(bank.balance, true) : '₹ ••••••'}
                  </Text>
                </View>
                {!bank.isPrimary ? (
                  <SecondaryButton
                    label="Set Primary"
                    size="sm"
                    fullWidth={false}
                    onPress={() => {
                      haptics.success();
                      setPrimaryBank(bank.id);
                      showToast(`${bank.bankName} set as primary`, 'success');
                    }}
                  />
                ) : (
                  <SecondaryButton
                    label={balanceVisible ? 'Hide' : 'Check'}
                    icon={
                      balanceVisible ? (
                        <EyeOff size={14} color={colors.deepBlue} />
                      ) : (
                        <Eye size={14} color={colors.deepBlue} />
                      )
                    }
                    size="sm"
                    fullWidth={false}
                    onPress={toggleBalanceVisibility}
                  />
                )}
              </View>
            </Card>
          ))}
        </View>

        <PrimaryButton
          label="Link Another Bank Account"
          icon={<Plus size={16} color={colors.white} />}
          onPress={() =>
            showToast(
              'Bank discovery ready',
              'info',
              'All 3 demo accounts are already linked to your mobile number'
            )
          }
          style={styles.addBtn}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.lg },
  liteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  liteIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liteBalance: { marginTop: 4, color: colors.deepBlue },
  flex: { flex: 1, gap: 2 },
  bankList: { gap: spacing.md },
  bankTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  bankIcon: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  primaryText: { fontSize: 11, fontWeight: '700', color: colors.success },
  bankBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  addBtn: { marginTop: spacing.lg },
});
