import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, Tv } from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  BankAccountPicker,
  Card,
  PaymentConfirmSheet,
  PaymentProcessingOverlay,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import { DTH_PLANS, DTH_PROVIDERS } from '@/data/serviceCatalog';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function DthRechargeScreen() {
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [provider, setProvider] = useState<(typeof DTH_PROVIDERS)[number]>(DTH_PROVIDERS[0]);
  const [subscriberId, setSubscriberId] = useState('1094827361');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(DTH_PLANS[1].id);
  const [amountStr, setAmountStr] = useState(String(DTH_PLANS[1].price));
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;
  const amountNum = Number(amountStr);

  const handleContinue = () => {
    if (subscriberId.replace(/\D/g, '').length < 8) {
      haptics.error();
      setErrorMsg('Enter a valid Subscriber / Customer ID (at least 8 digits)');
      return;
    }
    if (!amountStr || Number.isNaN(amountNum) || amountNum < 50) {
      haptics.error();
      setErrorMsg('Minimum DTH recharge amount is ₹50');
      return;
    }
    setErrorMsg(null);
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    setConfirmOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = executeDemoPayment({
        recipientName: `${provider} DTH`,
        recipientSubtitle: `Subscriber ID ${subscriberId}`,
        amount: amountNum,
        bankId: selectedBank.id,
        category: 'recharge',
        avatarColor: colors.indigo,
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
            recipient: `${provider} DTH`,
            recipientUpi: `Subscriber ID • ${subscriberId}`,
            bankName: result.transaction.bankName,
            date: `${result.transaction.date}, ${result.transaction.time}`,
          },
        });
      } else {
        haptics.error();
        router.replace({
          pathname: '/payments/failure',
          params: {
            amount: String(amountNum),
            recipient: `${provider} DTH`,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason: result.failureReason || 'DTH recharge declined.',
          },
        });
      }
    }, 1100);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white} keyboardAvoiding>
      <AppHeader title="DTH Recharge" subtitle="Instant channel refresh" showBack />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card padding="lg" style={styles.card}>
          <SectionHeader title="Select DTH Operator" />
          <View style={styles.chips}>
            {DTH_PROVIDERS.map((p) => (
              <ActionButton
                key={p}
                label={p}
                icon={<Tv size={13} color={provider === p ? colors.white : colors.indigo} />}
                active={provider === p}
                onPress={() => setProvider(p)}
              />
            ))}
          </View>

          <Text style={styles.label}>Subscriber / Viewing Card ID</Text>
          <TextInput
            value={subscriberId}
            onChangeText={(t) => {
              setSubscriberId(t.replace(/\D/g, '').slice(0, 12));
              setErrorMsg(null);
            }}
            keyboardType="numeric"
            placeholder="10-digit Subscriber ID"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
        </Card>

        <Card padding="lg" style={styles.card}>
          <SectionHeader title="Select Demo DTH Pack" />
          <View style={styles.planList}>
            {DTH_PLANS.map((plan) => {
              const active = selectedPlanId === plan.id;
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => {
                    haptics.selection();
                    setSelectedPlanId(plan.id);
                    setAmountStr(String(plan.price));
                    setErrorMsg(null);
                  }}
                  style={[styles.planRow, active && styles.planActive]}
                >
                  <View style={styles.flex}>
                    <Text style={typography.cardTitle}>{plan.name}</Text>
                    <Text style={typography.caption}>{plan.validity}</Text>
                  </View>
                  <Text style={typography.currencySmall}>{formatINR(plan.price)}</Text>
                  {active && <CheckCircle2 size={18} color={colors.primary} />}
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Recharge Amount (₹)</Text>
          <TextInput
            value={amountStr}
            onChangeText={(t) => {
              setAmountStr(t.replace(/\D/g, '').slice(0, 5));
              setSelectedPlanId('');
              setErrorMsg(null);
            }}
            keyboardType="numeric"
            style={styles.amountInput}
          />
          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <View style={styles.bankWrap}>
            <BankAccountPicker
              selectedBankId={selectedBank.id}
              onSelect={(b) => setSelectedBankId(b.id)}
              title="Pay From"
            />
          </View>

          <PrimaryButton
            label={`Proceed to Pay ${amountNum >= 50 ? formatINR(amountNum) : ''}`}
            onPress={handleContinue}
          />
        </Card>
      </ScrollView>

      <PaymentConfirmSheet
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        recipientName={`${provider} DTH`}
        recipientUpi={`Subscriber ID ${subscriberId}`}
        amount={amountNum || 0}
        bank={selectedBank}
        note="DTH Pack Recharge"
        simulateFailure={simulateFailure}
        onToggleSimulateFailure={setSimulateFailure}
        onConfirm={handleConfirm}
      />

      <PaymentProcessingOverlay
        visible={processing}
        amount={amountNum || 0}
        recipientName={`${provider} DTH`}
        bankName={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  label: { ...typography.caption, fontWeight: '700', color: colors.textPrimary, marginTop: 6 },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.bodySemibold,
    backgroundColor: colors.white,
  },
  planList: { gap: spacing.sm },
  planRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  planActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceSubtle,
  },
  flex: { flex: 1, gap: 2 },
  amountInput: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.currencyMedium,
    backgroundColor: colors.white,
  },
  errorText: { ...typography.metadata, color: colors.error, fontWeight: '600' },
  bankWrap: { marginVertical: spacing.md },
});
