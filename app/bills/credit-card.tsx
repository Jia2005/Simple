import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, CreditCard } from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  BankAccountPicker,
  Card,
  MockUpiPinModal,
  PaymentConfirmSheet,
  PaymentProcessingOverlay,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import { DEMO_CREDIT_CARDS, type DemoCreditCard } from '@/data/serviceCatalog';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

type PayOption = 'full' | 'minimum' | 'custom';

export default function CreditCardBillScreen() {
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [selectedCard, setSelectedCard] = useState<DemoCreditCard>(DEMO_CREDIT_CARDS[0]);
  const [payOption, setPayOption] = useState<PayOption>('full');
  const [customAmount, setCustomAmount] = useState(String(DEMO_CREDIT_CARDS[0].totalDue));
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;

  const activeAmount =
    payOption === 'full'
      ? selectedCard.totalDue
      : payOption === 'minimum'
        ? selectedCard.minimumDue
        : Number(customAmount);

  const handleSelectCard = (card: DemoCreditCard) => {
    haptics.selection();
    setSelectedCard(card);
    setPayOption('full');
    setCustomAmount(String(card.totalDue));
    setErrorMsg(null);
  };

  const handleProceed = () => {
    if (Number.isNaN(activeAmount) || activeAmount < 100) {
      haptics.error();
      setErrorMsg('Enter a payment amount of at least ₹100');
      return;
    }
    setErrorMsg(null);
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    setConfirmOpen(false);
    setPinOpen(true);
  };

  const handlePinVerified = () => {
    setPinOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = executeDemoPayment({
        recipientName: `${selectedCard.bank} Credit Card`,
        recipientSubtitle: `${selectedCard.cardName} (${selectedCard.maskedNumber.slice(-9)})`,
        amount: activeAmount,
        bankId: selectedBank.id,
        category: 'bills',
        avatarColor: colors.deepBlue,
        simulateFailure,
      });

      setProcessing(false);

      if (result.success) {
        haptics.success();
        router.replace({
          pathname: '/payments/success',
          params: {
            txnId: result.transaction.id,
            upiRef: result.transaction.upiRef,
            amount: String(result.transaction.amount),
            recipient: `${selectedCard.bank} Credit Card`,
            recipientUpi: selectedCard.maskedNumber,
            bankName: result.transaction.bankName,
            date: `${result.transaction.date}, ${result.transaction.time}`,
          },
        });
      } else {
        haptics.error();
        router.replace({
          pathname: '/payments/failure',
          params: {
            amount: String(activeAmount),
            recipient: `${selectedCard.bank} Credit Card`,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason: result.failureReason || 'Credit card bill payment failed.',
          },
        });
      }
    }, 1100);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white} keyboardAvoiding>
      <AppHeader
        title="Credit Card Bill"
        subtitle="Instant BBPS Credit Card Settlement"
        showBack
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SectionHeader title="Your Saved Credit Cards (Demo)" />
        <View style={styles.cardList}>
          {DEMO_CREDIT_CARDS.map((cc) => {
            const active = selectedCard.id === cc.id;
            return (
              <Pressable
                key={cc.id}
                onPress={() => handleSelectCard(cc)}
                style={[styles.ccItem, active && styles.ccActive]}
              >
                <View style={styles.ccTop}>
                  <View style={styles.ccIcon}>
                    <CreditCard size={18} color={colors.deepBlue} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={typography.cardTitle}>{cc.bank}</Text>
                    <Text style={typography.caption}>
                      {cc.cardName} • {cc.maskedNumber}
                    </Text>
                  </View>
                  {active && <CheckCircle2 size={20} color={colors.primary} />}
                </View>

                <View style={styles.dueRow}>
                  <View>
                    <Text style={typography.metadata}>Total Outstanding</Text>
                    <Text style={typography.currencySmall}>
                      {formatINR(cc.totalDue)}
                    </Text>
                  </View>
                  <View>
                    <Text style={typography.metadata}>Minimum Due</Text>
                    <Text style={typography.bodySemibold}>
                      {formatINR(cc.minimumDue)}
                    </Text>
                  </View>
                  <View style={styles.alignRight}>
                    <Text style={typography.metadata}>Due Date</Text>
                    <Text style={[typography.caption, { color: colors.amber }]}>
                      {cc.dueDate}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Card padding="lg" style={styles.payCard}>
          <SectionHeader title="Choose Payment Amount" />
          <View style={styles.optionRow}>
            <ActionButton
              label={`Total (${formatINR(selectedCard.totalDue)})`}
              icon={<CreditCard size={12} color={payOption === 'full' ? colors.white : colors.deepBlue} />}
              active={payOption === 'full'}
              onPress={() => {
                setPayOption('full');
                setErrorMsg(null);
              }}
            />
            <ActionButton
              label={`Min (${formatINR(selectedCard.minimumDue)})`}
              icon={<CreditCard size={12} color={payOption === 'minimum' ? colors.white : colors.deepBlue} />}
              active={payOption === 'minimum'}
              onPress={() => {
                setPayOption('minimum');
                setErrorMsg(null);
              }}
            />
            <ActionButton
              label="Custom"
              icon={<CreditCard size={12} color={payOption === 'custom' ? colors.white : colors.deepBlue} />}
              active={payOption === 'custom'}
              onPress={() => {
                setPayOption('custom');
                setErrorMsg(null);
              }}
            />
          </View>

          {payOption === 'custom' && (
            <TextInput
              value={customAmount}
              onChangeText={(t) => {
                setCustomAmount(t.replace(/\D/g, '').slice(0, 6));
                setErrorMsg(null);
              }}
              keyboardType="numeric"
              placeholder="Enter custom amount (₹)"
              placeholderTextColor={colors.textMuted}
              style={styles.amountInput}
            />
          )}

          {errorMsg && <Text style={styles.errText}>{errorMsg}</Text>}

          <View style={styles.bankWrap}>
            <BankAccountPicker
              selectedBankId={selectedBank.id}
              onSelect={(b) => setSelectedBankId(b.id)}
              title="Pay From"
            />
          </View>

          <PrimaryButton
            label={`Pay ${!Number.isNaN(activeAmount) && activeAmount > 0 ? formatINR(activeAmount) : 'Card Bill'}`}
            variant="navy"
            onPress={handleProceed}
          />
        </Card>
      </ScrollView>

      <PaymentConfirmSheet
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        recipientName={`${selectedCard.bank} Credit Card`}
        recipientUpi={selectedCard.maskedNumber}
        amount={activeAmount || 0}
        bank={selectedBank}
        note={
          payOption === 'full'
            ? 'Total Outstanding Settlement'
            : payOption === 'minimum'
              ? 'Minimum Due Payment'
              : 'Custom Credit Card Payment'
        }
        simulateFailure={simulateFailure}
        onToggleSimulateFailure={setSimulateFailure}
        onConfirm={handleConfirm}
      />

      <MockUpiPinModal
        visible={pinOpen}
        onClose={() => setPinOpen(false)}
        onVerified={handlePinVerified}
        amount={activeAmount || 0}
        recipientName={`${selectedCard.bank} Credit Card`}
        bankLabel={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
      />

      <PaymentProcessingOverlay
        visible={processing}
        amount={activeAmount || 0}
        recipientName={`${selectedCard.bank} Credit Card`}
        bankName={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  cardList: { gap: spacing.sm, marginBottom: spacing.md },
  ccItem: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  ccActive: { borderColor: colors.primary, backgroundColor: colors.surfaceSubtle },
  ccTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  ccIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  dueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  alignRight: { alignItems: 'flex-end' },
  payCard: { gap: spacing.sm },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  amountInput: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.currencyMedium,
    backgroundColor: colors.white,
    marginTop: spacing.xs,
  },
  errText: { ...typography.metadata, color: colors.error, fontWeight: '600' },
  bankWrap: { marginVertical: spacing.md },
});
