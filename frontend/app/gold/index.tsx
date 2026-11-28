import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Coins, ShieldCheck, TrendingUp } from 'lucide-react-native';
import {
  ActionButton,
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

const PRESET_AMOUNTS = [101, 501, 1001, 2501];
const LIVE_RATE_PER_GRAM = 7920;

export default function GoldScreen() {
  const user = useAppStore((s) => s.user);
  const addDemoTransaction = useAppStore((s) => s.addDemoTransaction);
  const showToast = useAppStore((s) => s.showToast);
  const [selectedAmount, setSelectedAmount] = useState(501);

  const grams = (selectedAmount / LIVE_RATE_PER_GRAM).toFixed(4);

  const handleBuyGold = () => {
    haptics.success();
    addDemoTransaction({
      title: 'Paytm Gold Purchase',
      subtitle: `${grams}g • 24K 99.9% Pure MMTC-PAMP`,
      amount: selectedAmount,
      type: 'debit',
      status: 'completed',
      category: 'gold',
      bankName: 'HDFC Bank ••4821',
      avatarInitials: 'AU',
      avatarColor: colors.amber,
    });
    showToast(
      `Bought ${grams}g 24K Gold`,
      'success',
      `Added to your secure MMTC-PAMP locker`
    );
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white}>
      <AppHeader title="Paytm Gold" subtitle="24K 99.9% Pure • MMTC-PAMP" showBack />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Card variant="tinted" padding="lg" style={styles.card}>
          <View style={styles.rateRow}>
            <View style={styles.badge}>
              <TrendingUp size={12} color={colors.success} />
              <Text style={styles.badgeText}>LIVE BUY PRICE</Text>
            </View>
            <Text style={typography.metadata}>24K • 999.9 Purity</Text>
          </View>
          <Text style={typography.currencyLarge}>
            {formatINR(LIVE_RATE_PER_GRAM)}
            <Text style={typography.caption}> / gram</Text>
          </Text>
          <View style={styles.lockerBar}>
            <Coins size={16} color={colors.amber} />
            <Text style={typography.bodyMedium}>
              Your Gold Locker: {user.goldGrams}g ({formatINR(user.goldValue)})
            </Text>
          </View>
        </Card>

        <Card padding="lg" style={styles.card}>
          <SectionHeader
            title="Buy 24K Digital Gold"
            subtitle="Start saving from ₹10 • Sell anytime 24x7"
          />
          <View style={styles.amountChips}>
            {PRESET_AMOUNTS.map((amt) => (
              <ActionButton
                key={amt}
                label={formatINR(amt)}
                icon={
                  <Coins
                    size={13}
                    color={selectedAmount === amt ? colors.white : colors.amber}
                  />
                }
                active={selectedAmount === amt}
                onPress={() => setSelectedAmount(amt)}
              />
            ))}
          </View>

          <View style={styles.previewRow}>
            <Text style={typography.caption}>Estimated Weight</Text>
            <Text style={typography.cardTitle}>{grams} grams</Text>
          </View>

          <PrimaryButton
            label={`Buy Gold for ${formatINR(selectedAmount)}`}
            onPress={handleBuyGold}
          />

          <View style={styles.trustRow}>
            <ShieldCheck size={14} color={colors.success} />
            <Text style={typography.metadata}>
              100% insured vault storage • Zero making charges
            </Text>
          </View>
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.md },
  rateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  badgeText: { fontSize: 10.5, fontWeight: '700', color: colors.success },
  lockerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  amountChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.divider,
  },
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
