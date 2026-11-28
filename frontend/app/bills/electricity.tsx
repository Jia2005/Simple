import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, FileText, MapPin, Zap } from 'lucide-react-native';
import {
  ActionButton,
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
  ELECTRICITY_STATES,
  generateSimulatedBill,
  type SimulatedBill,
} from '@/data/serviceCatalog';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STATE_NAMES = Object.keys(ELECTRICITY_STATES);

export default function ElectricityBillScreen() {
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [selectedState, setSelectedState] = useState(STATE_NAMES[0]);
  const [board, setBoard] = useState(ELECTRICITY_STATES[STATE_NAMES[0]][0]);
  const [consumerNo, setConsumerNo] = useState('900128374');
  const [fetching, setFetching] = useState(false);
  const [bill, setBill] = useState<SimulatedBill | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;
  const boards = ELECTRICITY_STATES[selectedState] ?? [];

  const handleStateSelect = (st: string) => {
    setSelectedState(st);
    setBoard(ELECTRICITY_STATES[st][0]);
    setBill(null);
  };

  const handleFetchBill = () => {
    const clean = consumerNo.trim();
    if (clean.length < 6) {
      haptics.error();
      setErrorMsg('Enter a valid consumer number (at least 6 digits)');
      return;
    }
    setErrorMsg(null);
    setFetching(true);
    setBill(null);

    setTimeout(() => {
      haptics.success();
      setBill(generateSimulatedBill(board, clean, 1890));
      setFetching(false);
    }, 650);
  };

  const handleConfirm = () => {
    if (!bill) return;
    setConfirmOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = executeDemoPayment({
        recipientName: bill.provider,
        recipientSubtitle: `Consumer No. ${bill.consumerId} • ${bill.billNumber}`,
        amount: bill.amount,
        bankId: selectedBank.id,
        category: 'bills',
        avatarColor: colors.amber,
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
            recipientUpi: `Consumer ${bill.consumerId}`,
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
            reason: result.failureReason || 'Electricity bill payment failed.',
          },
        });
      }
    }, 1100);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white} keyboardAvoiding>
      <AppHeader
        title="Electricity Bill"
        subtitle="Bharat BillPay (BBPS) Verified"
        showBack
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card padding="lg" style={styles.card}>
          <SectionHeader title="1. Select State & Board" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {STATE_NAMES.map((st) => (
              <ActionButton
                key={st}
                label={st}
                icon={<MapPin size={13} color={selectedState === st ? colors.white : colors.deepBlue} />}
                active={selectedState === st}
                onPress={() => handleStateSelect(st)}
              />
            ))}
          </ScrollView>

          <View style={styles.boardList}>
            {boards.map((b) => {
              const active = board === b;
              return (
                <Pressable
                  key={b}
                  onPress={() => {
                    haptics.selection();
                    setBoard(b);
                    setBill(null);
                  }}
                  style={[styles.boardRow, active && styles.boardActive]}
                >
                  <Zap size={16} color={active ? colors.amber : colors.textSecondary} />
                  <Text style={[typography.bodySemibold, styles.flex]}>{b}</Text>
                  {active && <CheckCircle2 size={18} color={colors.primary} />}
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Consumer Number</Text>
          <TextInput
            value={consumerNo}
            onChangeText={(t) => {
              setConsumerNo(t.replace(/\D/g, '').slice(0, 14));
              setErrorMsg(null);
              setBill(null);
            }}
            keyboardType="numeric"
            placeholder="Enter 9-12 digit consumer number"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          {errorMsg && <Text style={styles.errText}>{errorMsg}</Text>}

          <PrimaryButton
            label="Fetch Bill"
            loading={fetching}
            onPress={handleFetchBill}
            style={styles.fetchBtn}
          />
        </Card>

        {fetching && (
          <Card padding="lg" style={styles.card}>
            <LoadingSkeleton width="55%" height={18} />
            <LoadingSkeleton width="85%" height={14} />
            <LoadingSkeleton width="40%" height={28} />
          </Card>
        )}

        {bill && (
          <Card variant="tinted" padding="lg" style={styles.card}>
            <View style={styles.billHeader}>
              <FileText size={20} color={colors.deepBlue} />
              <Text style={typography.sectionTitle}>Simulated Bill Details</Text>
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
              <Text style={typography.caption}>Billing Period</Text>
              <Text style={typography.bodySemibold}>{bill.billingPeriod}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={typography.caption}>Due Date</Text>
              <Text style={[typography.bodySemibold, { color: colors.amber }]}>
                {bill.dueDate}
              </Text>
            </View>
            <View style={[styles.billRow, styles.noBorder]}>
              <Text style={typography.cardTitle}>Bill Amount</Text>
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
            recipientUpi={`Consumer ${bill.consumerId}`}
            amount={bill.amount}
            bank={selectedBank}
            note={`Bill #${bill.billNumber}`}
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
  chips: { gap: spacing.sm, paddingBottom: 4 },
  boardList: { gap: spacing.xs + 2, marginTop: spacing.xs },
  boardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  boardActive: { borderColor: colors.primary, backgroundColor: colors.surfaceSubtle },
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
