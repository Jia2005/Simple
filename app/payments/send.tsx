import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  AppHeader,
  Avatar,
  BankAccountPicker,
  Card,
  MockUpiPinModal,
  NumericKeypad,
  PaymentConfirmSheet,
  PaymentProcessingOverlay,
  PrimaryButton,
  ScreenContainer,
} from '@/components';
import { QUICK_CONTACTS } from '@/data/mockData';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { getInitials } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function SendMoneyScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    name?: string;
    phone?: string;
    upiId?: string;
    initials?: string;
    color?: string;
  }>();

  const fallback = QUICK_CONTACTS[0];
  const recipientName = params.name || fallback.name;
  const recipientPhone = params.phone || fallback.phone;
  const recipientUpi = params.upiId || fallback.upiId;
  const recipientInitials = params.initials || getInitials(recipientName);
  const recipientColor = params.color || fallback.color;

  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [amountStr, setAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank =
    banks.find((b) => b.id === selectedBankId) ?? primaryBank;
  const amountNum = Number(amountStr);

  const handleContinue = () => {
    if (!amountStr || Number.isNaN(amountNum) || amountNum < 1) {
      haptics.error();
      setErrorMsg('Enter an amount of at least ₹1');
      return;
    }
    if (amountNum > 100000) {
      haptics.error();
      setErrorMsg('Maximum UPI transfer limit is ₹1,00,000');
      return;
    }
    setErrorMsg(null);
    haptics.light();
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
        recipientName,
        recipientSubtitle: note.trim() || `UPI to ${recipientUpi}`,
        amount: amountNum,
        bankId: selectedBank.id,
        category: 'upi',
        avatarColor: recipientColor,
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
            recipientUpi,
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
            recipient: recipientName,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason:
              result.failureReason ||
              'Bank declined this UPI transfer. Please retry.',
          },
        });
      }
    }, 1100);
  };

  return (
    <ScreenContainer
      edges={['top', 'left', 'right', 'bottom']}
      backgroundColor={colors.white}
      keyboardAvoiding
    >
      <AppHeader
        title={t('transfer.sendMoney')}
        subtitle={t('transfer.instantUpi')}
        showBack
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card variant="tinted" padding="md">
          <View style={styles.recipientRow}>
            <Avatar
              initials={recipientInitials}
              size={48}
              backgroundColor={recipientColor}
              verified
            />
            <View style={styles.recipientInfo}>
              <Text style={typography.cardTitle}>{recipientName}</Text>
              <Text style={typography.caption}>{recipientPhone}</Text>
              <Text style={[typography.metadata, { color: colors.deepBlue }]}>
                {t('transfer.upiId')}: {recipientUpi}
              </Text>
            </View>
          </View>
        </Card>

        <Card padding="lg" style={styles.amountCard}>
          <Text style={typography.metadata}>{t('transfer.amountToSend')}</Text>
          <View style={styles.amountDisplay}>
            <Text style={styles.rupee}>₹</Text>
            <Text style={styles.digits} numberOfLines={1}>
              {amountStr || '0'}
            </Text>
          </View>
          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={t('transfer.addNote')}
            placeholderTextColor={colors.textMuted}
            style={styles.noteInput}
          />
        </Card>

        <NumericKeypad
          value={amountStr}
          onChange={(val) => {
            setAmountStr(val);
            if (errorMsg) setErrorMsg(null);
          }}
        />

        <Card padding="md">
          <BankAccountPicker
            selectedBankId={selectedBank.id}
            onSelect={(bank) => setSelectedBankId(bank.id)}
            title="Select Bank Account"
          />
        </Card>

        <PrimaryButton
          label={
            amountNum >= 1
              ? `Pay ₹${amountNum.toLocaleString('en-IN')}`
              : 'Enter Amount to Pay'
          }
          onPress={handleContinue}
          disabled={!amountStr || amountNum < 1}
        />
      </ScrollView>

      <PaymentConfirmSheet
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        recipientName={recipientName}
        recipientUpi={recipientUpi}
        amount={amountNum || 0}
        bank={selectedBank}
        note={note}
        simulateFailure={simulateFailure}
        onToggleSimulateFailure={setSimulateFailure}
        onConfirm={handleConfirm}
      />

      <MockUpiPinModal
        visible={pinOpen}
        onClose={() => setPinOpen(false)}
        onVerified={handlePinVerified}
        amount={amountNum || 0}
        recipientName={recipientName}
        bankLabel={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
      />

      <PaymentProcessingOverlay
        visible={processing}
        amount={amountNum || 0}
        recipientName={recipientName}
        bankName={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  recipientRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  recipientInfo: { flex: 1, gap: 2 },
  amountCard: { alignItems: 'center', gap: spacing.sm },
  amountDisplay: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  rupee: { fontSize: 28, fontWeight: '700', color: colors.textSecondary },
  digits: {
    fontSize: 40,
    fontWeight: '800',
    color: colors.deepBlue,
    fontVariant: ['tabular-nums'],
  },
  errorText: { ...typography.metadata, color: colors.error, fontWeight: '600' },
  noteInput: {
    width: '100%',
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    textAlign: 'center',
    ...typography.caption,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
});
