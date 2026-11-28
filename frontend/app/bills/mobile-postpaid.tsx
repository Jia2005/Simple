import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { FileText, PhoneCall, Radio } from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  BankAccountPicker,
  Card,
  LoadingSkeleton,
  MockUpiPinModal,
  PaymentConfirmSheet,
  PaymentProcessingOverlay,
  PrimaryButton,
  ScreenContainer,
  SectionHeader,
  StepProgressBar,
} from '@/components';
import {
  detectOperatorFromPhone,
  generateSimulatedBill,
  MOBILE_OPERATORS,
  type MobileOperator,
  type SimulatedBill,
} from '@/data/serviceCatalog';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function MobilePostpaidBillScreen() {
  const { colors } = useThemeColors();
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [mobile, setMobile] = useState('9820456129');
  const [operator, setOperator] = useState<MobileOperator>('Airtel');
  const [fetching, setFetching] = useState(false);
  const [bill, setBill] = useState<SimulatedBill | null>(null);
  const [amountStr, setAmountStr] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;
  const payAmount = Number(amountStr || bill?.amount || 0);
  const currentStep = confirmOpen || pinOpen ? 3 : bill ? 2 : 1;

  const handleMobileChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 10);
    setMobile(clean);
    setBill(null);
    setErrorMsg(null);
    const detected = detectOperatorFromPhone(clean);
    if (detected) setOperator(detected);
  };

  const handleFetchBill = () => {
    if (mobile.length !== 10) {
      haptics.error();
      setErrorMsg('Enter a valid 10-digit postpaid mobile number');
      return;
    }
    setErrorMsg(null);
    setFetching(true);
    setBill(null);

    setTimeout(() => {
      haptics.success();
      const fetched = generateSimulatedBill(`${operator} Postpaid`, mobile, 599);
      setBill(fetched);
      setAmountStr(String(fetched.amount));
      setFetching(false);
    }, 600);
  };

  const handleContinue = () => {
    if (Number.isNaN(payAmount) || payAmount < 10) {
      haptics.error();
      setErrorMsg('Enter a valid bill amount (at least ₹10)');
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
    if (!bill) return;
    setPinOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = executeDemoPayment({
        recipientName: `${operator} Postpaid`,
        recipientSubtitle: `${mobile} • Bill #${bill.billNumber}`,
        amount: payAmount,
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
            recipient: `${operator} Postpaid`,
            recipientUpi: `${mobile} • ${bill.billNumber}`,
            bankName: result.transaction.bankName,
            date: `${result.transaction.date}, ${result.transaction.time}`,
          },
        });
      } else {
        haptics.error();
        router.replace({
          pathname: '/payments/failure',
          params: {
            amount: String(payAmount),
            recipient: `${operator} Postpaid (${mobile})`,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason: result.failureReason || 'Postpaid bill payment declined.',
          },
        });
      }
    }, 1050);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF" keyboardAvoiding>
      <AppHeader
        title="Mobile Postpaid Bill"
        subtitle="Instant BBPS Postpaid Settlement"
        showBack
      />

      <StepProgressBar
        currentStep={currentStep}
        totalSteps={3}
        stepTitle={
          currentStep === 1
            ? 'Enter Postpaid Number & Operator'
            : currentStep === 2
              ? 'Review Bill & Select Bank'
              : 'Authorize with Demo UPI PIN'
        }
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card padding="lg" style={styles.card}>
          <SectionHeader
            title="1. Postpaid Number & Operator"
            subtitle="Operator auto-detected from number prefix"
          />

          <View style={[styles.inputRow, { backgroundColor: colors.white, borderColor: colors.borderStrong }]}>
            <PhoneCall size={17} color={colors.primary} />
            <Text style={[typography.bodySemibold, { color: colors.textSecondary }]}>+91</Text>
            <TextInput
              value={mobile}
              onChangeText={handleMobileChange}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit postpaid number"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { color: colors.textPrimary }]}
            />
          </View>

          <View style={styles.chipRow}>
            {MOBILE_OPERATORS.map((op) => (
              <ActionButton
                key={op}
                label={`${op} Postpaid`}
                icon={<Radio size={12} color={operator === op ? '#FFFFFF' : colors.deepBlue} />}
                active={operator === op}
                onPress={() => {
                  setOperator(op);
                  setBill(null);
                }}
              />
            ))}
          </View>

          {errorMsg && <Text style={styles.errText}>{errorMsg}</Text>}

          <PrimaryButton
            label="Fetch Postpaid Bill"
            loading={fetching}
            onPress={handleFetchBill}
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
              <FileText size={19} color={colors.deepBlue} />
              <Text style={[typography.sectionTitle, { color: colors.textPrimary }]}>
                2. Fetched Postpaid Bill (Demo)
              </Text>
            </View>

            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Customer Name</Text>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>{bill.customerName}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Bill Number</Text>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>{bill.billNumber}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Billing Period</Text>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>{bill.billingPeriod}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Due Date</Text>
              <Text style={[typography.bodySemibold, { color: colors.amber }]}>{bill.dueDate}</Text>
            </View>

            <Text style={[styles.label, { color: colors.textPrimary }]}>Payable Amount (₹)</Text>
            <TextInput
              value={amountStr}
              onChangeText={(t) => {
                setAmountStr(t.replace(/\D/g, '').slice(0, 6));
                setErrorMsg(null);
              }}
              keyboardType="numeric"
              style={[
                styles.amountInput,
                { backgroundColor: colors.white, borderColor: colors.borderStrong, color: colors.deepBlue },
              ]}
            />

            <View style={styles.bankWrap}>
              <BankAccountPicker
                selectedBankId={selectedBank.id}
                onSelect={(b) => setSelectedBankId(b.id)}
                title="Pay From"
              />
            </View>

            <PrimaryButton
              label={`Proceed to Pay ${payAmount > 0 ? formatINR(payAmount) : ''}`}
              variant="navy"
              onPress={handleContinue}
            />
          </Card>
        )}
      </ScrollView>

      {bill && (
        <>
          <PaymentConfirmSheet
            visible={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            recipientName={`${operator} Postpaid`}
            recipientUpi={`${mobile} • Bill #${bill.billNumber}`}
            amount={payAmount}
            bank={selectedBank}
            note={`Mobile Postpaid (${bill.billingPeriod})`}
            simulateFailure={simulateFailure}
            onToggleSimulateFailure={setSimulateFailure}
            onConfirm={handleConfirm}
          />
          <MockUpiPinModal
            visible={pinOpen}
            onClose={() => setPinOpen(false)}
            onVerified={handlePinVerified}
            amount={payAmount}
            recipientName={`${operator} Postpaid`}
            bankLabel={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
          />
          <PaymentProcessingOverlay
            visible={processing}
            amount={payAmount}
            recipientName={`${operator} Postpaid`}
            bankName={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
          />
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.md },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    gap: spacing.sm,
  },
  input: { flex: 1, ...typography.bodySemibold },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  errText: { ...typography.metadata, color: '#EF4444', fontWeight: '600' },
  billHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 41, 112, 0.08)',
  },
  label: { ...typography.caption, fontWeight: '700', marginTop: 4 },
  amountInput: {
    height: 50,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.currencyMedium,
  },
  bankWrap: { marginVertical: spacing.xs },
});
