import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { BadgeIndianRupee, CheckCircle2, FileText } from 'lucide-react-native';
import {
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
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const LOAN_LENDERS = [
  { id: 'ln-abfl', name: 'Aditya Birla Capital', defaultEmi: 9415 },
  { id: 'ln-bajaj', name: 'Bajaj Finserv', defaultEmi: 6850 },
  { id: 'ln-hdfc', name: 'HDFC Bank Loans', defaultEmi: 12490 },
  { id: 'ln-hero', name: 'Hero FinCorp', defaultEmi: 4320 },
  { id: 'ln-tata', name: 'Tata Capital', defaultEmi: 8190 },
] as const;

interface FetchedEmi {
  borrowerName: string;
  lenderName: string;
  loanAccountNo: string;
  emiAmount: number;
  dueDate: string;
  principalPart: number;
  interestPart: number;
}

export default function LoanEmiPaymentScreen() {
  const { colors } = useThemeColors();
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [lender, setLender] = useState<(typeof LOAN_LENDERS)[number]>(LOAN_LENDERS[0]);
  const [loanAccNo, setLoanAccNo] = useState('PTM-PL-884210');
  const [fetching, setFetching] = useState(false);
  const [emiDetails, setEmiDetails] = useState<FetchedEmi | null>(null);
  const [amountStr, setAmountStr] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;
  const payAmount = Number(amountStr || emiDetails?.emiAmount || 0);
  const currentStep = confirmOpen || pinOpen ? 3 : emiDetails ? 2 : 1;

  const handleFetchEmi = () => {
    const clean = loanAccNo.trim().toUpperCase();
    if (clean.length < 6) {
      haptics.error();
      setErrorMsg('Enter a valid Loan Account Number (at least 6 characters)');
      return;
    }
    setErrorMsg(null);
    setFetching(true);
    setEmiDetails(null);

    setTimeout(() => {
      haptics.success();
      const principalPart = Math.round(lender.defaultEmi * 0.78);
      const interestPart = lender.defaultEmi - principalPart;
      setEmiDetails({
        borrowerName: user.name,
        lenderName: lender.name,
        loanAccountNo: clean,
        emiAmount: lender.defaultEmi,
        dueDate: '05 Dec 2026',
        principalPart,
        interestPart,
      });
      setAmountStr(String(lender.defaultEmi));
      setFetching(false);
    }, 650);
  };

  const handleContinue = () => {
    if (Number.isNaN(payAmount) || payAmount < 100) {
      haptics.error();
      setErrorMsg('Minimum EMI payment amount is ₹100');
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
    if (!emiDetails) return;
    setPinOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = executeDemoPayment({
        recipientName: `${emiDetails.lenderName} EMI`,
        recipientSubtitle: `Loan A/c ${emiDetails.loanAccountNo}`,
        amount: payAmount,
        bankId: selectedBank.id,
        category: 'loan',
        avatarColor: '#002970',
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
            recipient: `${emiDetails.lenderName} EMI`,
            recipientUpi: `Loan A/c ${emiDetails.loanAccountNo}`,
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
            recipient: `${emiDetails.lenderName} EMI`,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason: result.failureReason || 'Loan EMI payment declined.',
          },
        });
      }
    }, 1050);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF" keyboardAvoiding>
      <AppHeader
        title="Loan EMI Payment"
        subtitle="Instant BBPS Loan Repayment (Demo)"
        showBack
      />

      <StepProgressBar
        currentStep={currentStep}
        totalSteps={3}
        stepTitle={
          currentStep === 1
            ? 'Select Lender & Loan Account'
            : currentStep === 2
              ? 'Verify EMI & Select Bank'
              : 'Authorize with Demo UPI PIN'
        }
      />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card padding="lg" style={styles.card}>
          <SectionHeader title="1. Select Lender" subtitle="RBI-registered demo partners" />
          <View style={styles.lenderList}>
            {LOAN_LENDERS.map((item) => {
              const active = lender.id === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    haptics.selection();
                    setLender(item);
                    setEmiDetails(null);
                  }}
                  style={[
                    styles.lenderRow,
                    {
                      backgroundColor: active ? colors.surfaceSubtle : colors.white,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <BadgeIndianRupee size={17} color={colors.deepBlue} />
                  <Text style={[typography.bodySemibold, styles.flex, { color: colors.textPrimary }]}>
                    {item.name}
                  </Text>
                  {active && <CheckCircle2 size={18} color={colors.primary} />}
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, { color: colors.textPrimary }]}>Loan Account Number</Text>
          <TextInput
            value={loanAccNo}
            onChangeText={(t) => {
              setLoanAccNo(t.toUpperCase());
              setEmiDetails(null);
              setErrorMsg(null);
            }}
            autoCapitalize="characters"
            placeholder="e.g. PTM-PL-884210"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              { backgroundColor: colors.white, borderColor: colors.borderStrong, color: colors.textPrimary },
            ]}
          />
          {errorMsg && <Text style={styles.errText}>{errorMsg}</Text>}

          <PrimaryButton
            label="Fetch EMI Details"
            loading={fetching}
            onPress={handleFetchEmi}
          />
        </Card>

        {fetching && (
          <Card padding="lg" style={styles.card}>
            <LoadingSkeleton width="55%" height={18} />
            <LoadingSkeleton width="85%" height={14} />
            <LoadingSkeleton width="40%" height={28} />
          </Card>
        )}

        {emiDetails && (
          <Card variant="tinted" padding="lg" style={styles.card}>
            <View style={styles.billHeader}>
              <FileText size={19} color={colors.deepBlue} />
              <Text style={[typography.sectionTitle, { color: colors.textPrimary }]}>
                2. Fetched EMI Details (Demo)
              </Text>
            </View>

            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Borrower Name</Text>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>{emiDetails.borrowerName}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Loan Account</Text>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>{emiDetails.loanAccountNo}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Principal / Interest</Text>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {formatINR(emiDetails.principalPart)} + {formatINR(emiDetails.interestPart)}
              </Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>EMI Due Date</Text>
              <Text style={[typography.bodySemibold, { color: colors.amber }]}>{emiDetails.dueDate}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>Late Fee</Text>
              <Text style={[typography.bodySemibold, { color: colors.success }]}>₹0</Text>
            </View>

            <Text style={[styles.label, { color: colors.textPrimary }]}>EMI Amount to Pay (₹)</Text>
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
              label={`Pay EMI ${payAmount > 0 ? formatINR(payAmount) : ''}`}
              variant="navy"
              onPress={handleContinue}
            />
          </Card>
        )}
      </ScrollView>

      {emiDetails && (
        <>
          <PaymentConfirmSheet
            visible={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            recipientName={`${emiDetails.lenderName} EMI`}
            recipientUpi={`Loan A/c ${emiDetails.loanAccountNo}`}
            amount={payAmount}
            bank={selectedBank}
            note={`Monthly EMI (${emiDetails.dueDate})`}
            simulateFailure={simulateFailure}
            onToggleSimulateFailure={setSimulateFailure}
            onConfirm={handleConfirm}
          />
          <MockUpiPinModal
            visible={pinOpen}
            onClose={() => setPinOpen(false)}
            onVerified={handlePinVerified}
            amount={payAmount}
            recipientName={`${emiDetails.lenderName} EMI`}
            bankLabel={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
          />
          <PaymentProcessingOverlay
            visible={processing}
            amount={payAmount}
            recipientName={`${emiDetails.lenderName} EMI`}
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
  lenderList: { gap: spacing.xs + 2 },
  lenderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  flex: { flex: 1 },
  label: { ...typography.caption, fontWeight: '700', marginTop: 4 },
  input: {
    height: 46,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.bodySemibold,
  },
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
  amountInput: {
    height: 50,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.currencyMedium,
  },
  bankWrap: { marginVertical: spacing.xs },
});
