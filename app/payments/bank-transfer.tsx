import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeftRight,
  AtSign,
  CheckCircle2,
  Landmark,
  Smartphone,
  Users,
} from 'lucide-react-native';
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
  SecondaryButton,
  SectionHeader,
} from '@/components';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

type TransferMode = 'bank' | 'self' | 'upi';

const bankTransferSchema = z
  .object({
    holderName: z.string().min(3, 'Enter account holder full name'),
    accountNumber: z
      .string()
      .regex(/^\d{9,18}$/, 'Account number must be 9 to 18 digits'),
    confirmAccountNumber: z.string().min(9, 'Re-enter account number'),
    ifsc: z
      .string()
      .transform((v) => v.toUpperCase().trim())
      .refine((v) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v), {
        message: 'Enter valid 11-character IFSC (e.g. HDFC0000240)',
      }),
    bankName: z.string().min(2, 'Enter bank name'),
    amount: z
      .string()
      .refine((v) => !Number.isNaN(Number(v)) && Number(v) >= 1, {
        message: 'Enter an amount of at least ₹1',
      })
      .refine((v) => Number(v) <= 100000, {
        message: 'Maximum instant transfer limit is ₹1,00,000',
      }),
  })
  .refine((data) => data.accountNumber === data.confirmAccountNumber, {
    message: 'Account numbers do not match',
    path: ['confirmAccountNumber'],
  });

type BankTransferForm = z.infer<typeof bankTransferSchema>;

const IFSC_BANK_PREFIX: Record<string, string> = {
  HDFC: 'HDFC Bank',
  ICIC: 'ICICI Bank',
  SBIN: 'State Bank of India',
  UTIB: 'Axis Bank',
  KKBK: 'Kotak Mahindra Bank',
};

export default function BankTransferHubScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    benName?: string;
    benAcc?: string;
    benIfsc?: string;
    benBank?: string;
  }>();
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const executeSelfTransfer = useAppStore((s) => s.executeSelfTransfer);
  const showToast = useAppStore((s) => s.showToast);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [mode, setMode] = useState<TransferMode>('bank');
  const [sourceBankId, setSourceBankId] = useState(primaryBank.id);
  const [targetSelfBankId, setTargetSelfBankId] = useState(
    banks.find((b) => b.id !== primaryBank.id)?.id ?? banks[0].id
  );
  const [selfAmount, setSelfAmount] = useState('');
  const [upiIdInput, setUpiIdInput] = useState('');
  const [upiVerifiedName, setUpiVerifiedName] = useState<string | null>(null);
  const [upiAmount, setUpiAmount] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<{
    recipientName: string;
    recipientUpi: string;
    amount: number;
    note: string;
    isSelf?: boolean;
  } | null>(null);

  const sourceBank = banks.find((b) => b.id === sourceBankId) ?? primaryBank;
  const targetSelfBank =
    banks.find((b) => b.id === targetSelfBankId) ?? banks[1];

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<BankTransferForm>({
    resolver: zodResolver(bankTransferSchema),
    defaultValues: {
      holderName: params.benName ?? '',
      accountNumber: params.benAcc ?? '',
      confirmAccountNumber: params.benAcc ?? '',
      ifsc: params.benIfsc ?? '',
      bankName: params.benBank ?? '',
      amount: '',
    },
  });

  useEffect(() => {
    if (params.benName) setValue('holderName', params.benName);
    if (params.benAcc) {
      setValue('accountNumber', params.benAcc);
      setValue('confirmAccountNumber', params.benAcc);
    }
    if (params.benIfsc) setValue('ifsc', params.benIfsc);
    if (params.benBank) setValue('bankName', params.benBank);
  }, [params.benName, params.benAcc, params.benIfsc, params.benBank, setValue]);

  const onBankFormSubmit = (data: BankTransferForm) => {
    const maskedAcc = `•••• ${data.accountNumber.slice(-4)}`;
    setPendingPayload({
      recipientName: data.holderName.trim(),
      recipientUpi: `${data.bankName.trim()} ${maskedAcc} • ${data.ifsc}`,
      amount: Number(data.amount),
      note: `Bank Transfer (${data.ifsc})`,
    });
    setConfirmOpen(true);
  };

  const onSelfTransferPress = () => {
    const amt = Number(selfAmount);
    if (!selfAmount || Number.isNaN(amt) || amt < 1) {
      haptics.error();
      showToast('Enter a valid amount', 'error');
      return;
    }
    if (sourceBank.id === targetSelfBank.id) {
      haptics.error();
      showToast('Choose two different bank accounts', 'error');
      return;
    }
    setPendingPayload({
      recipientName: `${targetSelfBank.bankName} (Self)`,
      recipientUpi: `${targetSelfBank.accountType} ${targetSelfBank.maskedNumber}`,
      amount: amt,
      note: 'Self Account Transfer',
      isSelf: true,
    });
    setConfirmOpen(true);
  };

  const onUpiTransferPress = () => {
    const trimmed = upiIdInput.trim();
    const amt = Number(upiAmount);
    if (!/^[\w.-]+@[\w.-]+$/.test(trimmed)) {
      haptics.error();
      showToast('Enter a valid UPI ID (e.g. name@okaxis)', 'error');
      return;
    }
    if (!upiAmount || Number.isNaN(amt) || amt < 1) {
      haptics.error();
      showToast('Enter a valid amount of at least ₹1', 'error');
      return;
    }
    setPendingPayload({
      recipientName: trimmed.split('@')[0],
      recipientUpi: trimmed,
      amount: amt,
      note: `UPI ID Transfer`,
    });
    setConfirmOpen(true);
  };

  const handleConfirmTransfer = () => {
    if (!pendingPayload) return;
    setConfirmOpen(false);
    setPinOpen(true);
  };

  const handlePinVerified = () => {
    if (!pendingPayload) return;
    setPinOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = pendingPayload.isSelf
        ? executeSelfTransfer({
            fromBankId: sourceBank.id,
            toBankId: targetSelfBank.id,
            amount: pendingPayload.amount,
            note: pendingPayload.note,
          })
        : executeDemoPayment({
            recipientName: pendingPayload.recipientName,
            recipientSubtitle: pendingPayload.recipientUpi,
            amount: pendingPayload.amount,
            bankId: sourceBank.id,
            category: mode === 'upi' ? 'upi' : 'bank',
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
            recipient: result.transaction.title,
            recipientUpi: pendingPayload.recipientUpi,
            bankName: result.transaction.bankName,
            date: `${result.transaction.date}, ${result.transaction.time}`,
          },
        });
      } else {
        haptics.error();
        router.replace({
          pathname: '/payments/failure',
          params: {
            amount: String(pendingPayload.amount),
            recipient: pendingPayload.recipientName,
            bankName: `${sourceBank.bankName} ${sourceBank.maskedNumber}`,
            reason:
              result.failureReason ||
              'Bank transfer could not be completed. Please retry.',
          },
        });
      }
    }, 1150);
  };

  return (
    <ScreenContainer
      edges={['top', 'left', 'right', 'bottom']}
      backgroundColor={colors.white}
      keyboardAvoiding
    >
      <AppHeader
        title={t('nav.bankTransfer')}
        subtitle={t('transfer.bankTransferSub')}
        showBack
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 4-Mode Transfer Hub */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          <ActionButton
            label={t('transfer.toBankAccount')}
            icon={
              <Landmark
                size={14}
                color={mode === 'bank' ? colors.white : colors.deepBlue}
              />
            }
            active={mode === 'bank'}
            onPress={() => setMode('bank')}
          />
          <ActionButton
            label={t('transfer.toSelf')}
            icon={
              <ArrowLeftRight
                size={14}
                color={mode === 'self' ? colors.white : colors.deepBlue}
              />
            }
            active={mode === 'self'}
            onPress={() => setMode('self')}
          />
          <ActionButton
            label={t('transfer.upiId')}
            icon={
              <AtSign
                size={14}
                color={mode === 'upi' ? colors.white : colors.deepBlue}
              />
            }
            active={mode === 'upi'}
            onPress={() => setMode('upi')}
          />
          <ActionButton
            label={t('transfer.toMobile')}
            icon={<Smartphone size={14} color={colors.deepBlue} />}
            onPress={() => router.push('/payments/contacts')}
          />
          <ActionButton
            label={t('home.beneficiaries')}
            icon={<Users size={14} color={colors.deepBlue} />}
            onPress={() => router.push('/payments/beneficiaries')}
          />
        </ScrollView>

        {mode === 'bank' && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title={t('transfer.toBankAccount')}
              subtitle={t('transfer.bankTransferSub')}
            />

            <View style={styles.field}>
              <Text style={styles.label}>{t('transfer.accountHolderName')}</Text>
              <Controller
                control={control}
                name="holderName"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="e.g. Rohan Mehta"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.input, errors.holderName && styles.inputErr]}
                  />
                )}
              />
              {errors.holderName && (
                <Text style={styles.errText}>{errors.holderName.message}</Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('transfer.accountNumber')}</Text>
              <Controller
                control={control}
                name="accountNumber"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="9 to 18 digit demo account number"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    secureTextEntry
                    style={[
                      styles.input,
                      errors.accountNumber && styles.inputErr,
                    ]}
                  />
                )}
              />
              {errors.accountNumber && (
                <Text style={styles.errText}>
                  {errors.accountNumber.message}
                </Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('transfer.confirmAccountNumber')}</Text>
              <Controller
                control={control}
                name="confirmAccountNumber"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="Re-enter account number"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    style={[
                      styles.input,
                      errors.confirmAccountNumber && styles.inputErr,
                    ]}
                  />
                )}
              />
              {errors.confirmAccountNumber && (
                <Text style={styles.errText}>
                  {errors.confirmAccountNumber.message}
                </Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('transfer.ifscCode')}</Text>
              <Controller
                control={control}
                name="ifsc"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={(txt) => {
                      const upper = txt.toUpperCase();
                      onChange(upper);
                      const detected = IFSC_BANK_PREFIX[upper.slice(0, 4)];
                      if (detected) {
                        setValue('bankName', detected, {
                          shouldValidate: true,
                        });
                      }
                    }}
                    placeholder="e.g. HDFC0000240"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="characters"
                    maxLength={11}
                    style={[styles.input, errors.ifsc && styles.inputErr]}
                  />
                )}
              />
              {errors.ifsc && (
                <Text style={styles.errText}>{errors.ifsc.message}</Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Bank Name</Text>
              <Controller
                control={control}
                name="bankName"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="Auto-filled from IFSC or type bank name"
                    placeholderTextColor={colors.textMuted}
                    style={[styles.input, errors.bankName && styles.inputErr]}
                  />
                )}
              />
              {errors.bankName && (
                <Text style={styles.errText}>{errors.bankName.message}</Text>
              )}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Amount (INR)</Text>
              <Controller
                control={control}
                name="amount"
                render={({ field: { onChange, value } }) => (
                  <TextInput
                    value={value}
                    onChangeText={onChange}
                    placeholder="₹ 0"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numeric"
                    style={[
                      styles.input,
                      styles.amountInput,
                      errors.amount && styles.inputErr,
                    ]}
                  />
                )}
              />
              {errors.amount && (
                <Text style={styles.errText}>{errors.amount.message}</Text>
              )}
            </View>

            <View style={styles.pickerSpacer}>
              <BankAccountPicker
                selectedBankId={sourceBank.id}
                onSelect={(b) => setSourceBankId(b.id)}
                title="Debit From"
              />
            </View>

            <PrimaryButton
              label="Proceed to Confirm"
              onPress={handleSubmit(onBankFormSubmit)}
            />
          </Card>
        )}

        {mode === 'self' && (
          <View style={styles.selfWrap}>
            <Card padding="md">
              <BankAccountPicker
                selectedBankId={sourceBank.id}
                onSelect={(b) => {
                  setSourceBankId(b.id);
                  if (b.id === targetSelfBankId) {
                    const alt = banks.find((x) => x.id !== b.id);
                    if (alt) setTargetSelfBankId(alt.id);
                  }
                }}
                title="Transfer From"
              />
            </Card>

            <Card padding="md">
              <BankAccountPicker
                selectedBankId={targetSelfBank.id}
                onSelect={(b) => setTargetSelfBankId(b.id)}
                excludeBankId={sourceBank.id}
                title="Transfer To (Your Linked Bank)"
              />
            </Card>

            <Card padding="lg" style={styles.card}>
              <Text style={styles.label}>Amount (INR)</Text>
              <TextInput
                value={selfAmount}
                onChangeText={setSelfAmount}
                placeholder="₹ 0"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                style={[styles.input, styles.amountInput, styles.selfInput]}
              />
              <PrimaryButton
                label="Transfer to Self Account"
                onPress={onSelfTransferPress}
              />
            </Card>
          </View>
        )}

        {mode === 'upi' && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Transfer to UPI ID"
              subtitle="Works across Paytm, GPay, PhonePe & BHIM"
            />
            <View style={styles.field}>
              <Text style={styles.label}>Recipient UPI ID</Text>
              <TextInput
                value={upiIdInput}
                onChangeText={(t) => {
                  setUpiIdInput(t);
                  setUpiVerifiedName(null);
                }}
                placeholder="e.g. ananyanair@okhdfcbank"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                style={styles.input}
              />
              <SecondaryButton
                label={upiVerifiedName ? `✓ Verified: ${upiVerifiedName}` : 'Verify UPI ID (Demo)'}
                size="sm"
                onPress={() => {
                  const trimmed = upiIdInput.trim();
                  if (!/^[\w.-]+@[\w.-]+$/.test(trimmed)) {
                    showToast('Enter a valid UPI ID first', 'error');
                    return;
                  }
                  const friendly = trimmed
                    .split('@')[0]
                    .replace(/[._-]/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase());
                  setUpiVerifiedName(friendly);
                  showToast('UPI ID Verified (Demo)', 'success', friendly);
                }}
                style={{ marginTop: 8 }}
              />
              {upiVerifiedName && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 }}>
                  <CheckCircle2 size={14} color={colors.success} />
                  <Text style={[typography.metadata, { color: colors.success, fontWeight: '700' }]}>
                    Verified Account Holder: {upiVerifiedName}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Amount (INR)</Text>
              <TextInput
                value={upiAmount}
                onChangeText={setUpiAmount}
                placeholder="₹ 0"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                style={[styles.input, styles.amountInput]}
              />
            </View>
            <View style={styles.pickerSpacer}>
              <BankAccountPicker
                selectedBankId={sourceBank.id}
                onSelect={(b) => setSourceBankId(b.id)}
                title="Pay From"
              />
            </View>
            <PrimaryButton
              label="Continue to Pay"
              onPress={onUpiTransferPress}
            />
          </Card>
        )}
      </ScrollView>

      {pendingPayload && (
        <PaymentConfirmSheet
          visible={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          recipientName={pendingPayload.recipientName}
          recipientUpi={pendingPayload.recipientUpi}
          amount={pendingPayload.amount}
          bank={sourceBank}
          note={pendingPayload.note}
          simulateFailure={simulateFailure}
          onToggleSimulateFailure={setSimulateFailure}
          onConfirm={handleConfirmTransfer}
        />
      )}

      <MockUpiPinModal
        visible={pinOpen}
        onClose={() => setPinOpen(false)}
        onVerified={handlePinVerified}
        amount={pendingPayload?.amount ?? 0}
        recipientName={pendingPayload?.recipientName ?? ''}
        bankLabel={`${sourceBank.bankName} ${sourceBank.maskedNumber}`}
      />

      <PaymentProcessingOverlay
        visible={processing}
        amount={pendingPayload?.amount ?? 0}
        recipientName={pendingPayload?.recipientName ?? ''}
        bankName={`${sourceBank.bankName} ${sourceBank.maskedNumber}`}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  tabsRow: { gap: spacing.sm },
  card: { gap: spacing.sm },
  selfWrap: { gap: spacing.md },
  field: { marginBottom: spacing.sm },
  label: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 5,
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.white,
    ...typography.body,
  },
  amountInput: {
    ...typography.currencyMedium,
    height: 52,
  },
  selfInput: {
    marginBottom: spacing.md,
  },
  inputErr: { borderColor: colors.error },
  errText: { ...typography.metadata, color: colors.error, marginTop: 4 },
  pickerSpacer: { marginVertical: spacing.md },
});
