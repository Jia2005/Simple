import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, FileText } from 'lucide-react-native';
import {
  AppHeader,
  BankAccountPicker,
  Card,
  LoadingSkeleton,
  PaymentConfirmSheet,
  PaymentProcessingOverlay,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
} from '@/components';
import {
  generateSimulatedBill,
  UTILITY_BILL_CONFIG,
  type SimulatedBill,
  type UtilityBillType,
} from '@/data/serviceCatalog';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const VALID_TYPES: UtilityBillType[] = ['gas', 'water', 'broadband', 'landline'];

export default function UtilityBillScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  const billType: UtilityBillType =
    type && VALID_TYPES.includes(type as UtilityBillType)
      ? (type as UtilityBillType)
      : 'gas';
  const config = UTILITY_BILL_CONFIG[billType];

  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [provider, setProvider] = useState(config.providers[0]);
  const [consumerId, setConsumerId] = useState('1100482910');
  const [fetching, setFetching] = useState(false);
  const [bill, setBill] = useState<SimulatedBill | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    setProvider(UTILITY_BILL_CONFIG[billType].providers[0]);
    setBill(null);
    setErrorMsg(null);
  }, [billType]);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;

  const handleFetch = () => {
    const clean = consumerId.trim();
    if (clean.length < 5) {
      haptics.error();
      setErrorMsg(`Enter a valid ${config.idLabel}`);
      return;
    }
    setErrorMsg(null);
    setFetching(true);
    setBill(null);

    setTimeout(() => {
      haptics.success();
      setBill(generateSimulatedBill(provider, clean, config.baseAmount));
      setFetching(false);
    }, 600);
  };

  const handleConfirm = () => {
    if (!bill) return;
    setConfirmOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = executeDemoPayment({
        recipientName: bill.provider,
        recipientSubtitle: `${bill.consumerId} • ${bill.billNumber}`,
        amount: bill.amount,
        bankId: selectedBank.id,
        category: 'bills',
        avatarColor: colors.primary,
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
            recipient: bill.provider,
            recipientUpi: `ID • ${bill.consumerId}`,
            bankName: result.transaction.bankName,
            date: `${result.transaction.date}, ${result.transaction.time}`,
          },
        });
      } else {
        haptics.error();
        router.replace({
          pathname: '/payments/failure',
          params: {
            amount: String(bill.amount),
            recipient: bill.provider,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason: result.failureReason || 'Utility bill payment failed.',
          },
        });
      }
    }, 1100);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white} keyboardAvoiding>
      <AppHeader title={config.title} subtitle={config.subtitle} showBack />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card padding="lg" style={styles.card}>
          <SectionHeader title="Select Provider" />
          <View style={styles.list}>
            {config.providers.map((p) => {
              const active = provider === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => {
                    haptics.selection();
                    setProvider(p);
                    setBill(null);
                  }}
                  style={[styles.providerRow, active && styles.providerActive]}
                >
                  <Text style={[typography.bodySemibold, styles.flex]}>{p}</Text>
                  {active && <CheckCircle2 size={18} color={colors.primary} />}
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>{config.idLabel}</Text>
          <TextInput
            value={consumerId}
            onChangeText={(t) => {
              setConsumerId(t);
              setErrorMsg(null);
              setBill(null);
            }}
            placeholder={config.idPlaceholder}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          {errorMsg && <Text style={styles.errText}>{errorMsg}</Text>}

          <PrimaryButton
            label="Fetch Bill"
            loading={fetching}
            onPress={handleFetch}
            style={styles.fetchBtn}
          />
        </Card>

        {fetching && (
          <Card padding="lg" style={styles.card}>
            <LoadingSkeleton width="55%" height={18} />
            <LoadingSkeleton width="80%" height={14} />
            <LoadingSkeleton width="35%" height={26} />
          </Card>
        )}

        {bill && (
          <Card variant="tinted" padding="lg" style={styles.card}>
            <View style={styles.billHeader}>
              <FileText size={20} color={colors.deepBlue} />
              <Text style={typography.sectionTitle}>Bill Summary (Demo)</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={typography.caption}>Customer Name</Text>
              <Text style={typography.bodySemibold}>{bill.customerName}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={typography.caption}>Bill Number</Text>
              <Text style={typography.bodySemibold}>{bill.billNumber}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={typography.caption}>Due Date</Text>
              <Text style={[typography.bodySemibold, { color: colors.amber }]}>
                {bill.dueDate}
              </Text>
            </View>
            <View style={[styles.billRow, styles.noBorder]}>
              <Text style={typography.cardTitle}>Amount Due</Text>
              <Text style={typography.currencyMedium}>{formatINR(bill.amount)}</Text>
            </View>

            <View style={styles.bankWrap}>
              <BankAccountPicker
                selectedBankId={selectedBank.id}
                onSelect={(b) => setSelectedBankId(b.id)}
                title="Pay From"
              />
            </View>

            <PrimaryButton
              label={`Pay Bill ${formatINR(bill.amount)}`}
              variant="navy"
              onPress={() => setConfirmOpen(true)}
            />
          </Card>
        )}
      </ScrollView>

      {bill && (
        <>
          <PaymentConfirmSheet
            visible={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            recipientName={bill.provider}
            recipientUpi={`ID ${bill.consumerId}`}
            amount={bill.amount}
            bank={selectedBank}
            note={`BBPS Bill #${bill.billNumber}`}
            simulateFailure={simulateFailure}
            onToggleSimulateFailure={setSimulateFailure}
            onConfirm={handleConfirm}
          />
          <PaymentProcessingOverlay
            visible={processing}
            amount={bill.amount}
            recipientName={bill.provider}
            bankName={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
          />
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.sm },
  list: { gap: spacing.xs + 2 },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  providerActive: { borderColor: colors.primary, backgroundColor: colors.surfaceSubtle },
  flex: { flex: 1 },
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
  errText: { ...typography.metadata, color: colors.error, fontWeight: '600' },
  fetchBtn: { marginTop: spacing.xs },
  billHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 4 },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 41, 112, 0.08)',
  },
  noBorder: { borderBottomWidth: 0 },
  bankWrap: { marginVertical: spacing.md },
});
