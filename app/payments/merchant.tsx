import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ShieldCheck } from 'lucide-react-native';
import {
  AppHeader,
  Avatar,
  BankAccountPicker,
  Card,
  NumericKeypad,
  PaymentConfirmSheet,
  PaymentProcessingOverlay,
  PrimaryButton,
  ScreenContainer,
} from '@/components';
import { DEMO_MERCHANTS } from '@/data/mockData';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { haptics } from '@/utils/haptics';

export default function MerchantPaymentScreen() {
  const params = useLocalSearchParams<{
    merchantId?: string;
    name?: string;
    upiId?: string;
    category?: string;
    initials?: string;
    color?: string;
    suggestedAmount?: string;
  }>();

  const fallback = DEMO_MERCHANTS[0];
  const merchantName = params.name || fallback.name;
  const merchantUpi = params.upiId || fallback.upiId;
  const merchantCategory = params.category || fallback.category;
  const merchantInitials = params.initials || fallback.initials;
  const merchantColor = params.color || fallback.color;

  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [amountStr, setAmountStr] = useState(params.suggestedAmount || '');
  const [note, setNote] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank =
    banks.find((b) => b.id === selectedBankId) ?? primaryBank;
  const amountNum = Number(amountStr);

  const handleContinue = () => {
    if (!amountStr || Number.isNaN(amountNum) || amountNum < 1) {
      haptics.error();
      setErrorMsg('Please enter an amount of at least ₹1');
      return;
    }
    if (amountNum > 100000) {
      haptics.error();
      setErrorMsg('Maximum UPI merchant payment limit is ₹1,00,000');
      return;
    }
    setErrorMsg(null);
    haptics.light();
    setConfirmOpen(true);
  };

  const handleConfirmPay = () => {
    setConfirmOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const result = executeDemoPayment({
        recipientName: merchantName,
        recipientSubtitle: note.trim() || `${merchantCategory} • ${merchantUpi}`,
        amount: amountNum,
        bankId: selectedBank.id,
        category: 'merchant',
        avatarColor: merchantColor,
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
            recipientUpi: merchantUpi,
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
            recipient: merchantName,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason:
              result.failureReason ||
              'Payment declined by bank. Please retry.',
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
        title="Pay Merchant"
        subtitle="Verified Paytm Business QR"
        showBack
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card variant="tinted" padding="md" style={styles.merchantCard}>
          <View style={styles.merchantRow}>
            <Avatar
              initials={merchantInitials}
              size={48}
              backgroundColor={merchantColor}
              verified
            />
            <View style={styles.merchantInfo}>
              <View style={styles.verifiedRow}>
                <Text style={typography.cardTitle} numberOfLines={1}>
                  {merchantName}
                </Text>
                <ShieldCheck size={15} color={colors.success} />
              </View>
              <Text style={typography.caption}>{merchantUpi}</Text>
              <Text style={typography.metadata}>{merchantCategory}</Text>
            </View>
          </View>
        </Card>

        {/* Amount Display */}
        <Card padding="lg" style={styles.amountCard}>
          <Text style={typography.metadata}>Enter Amount</Text>
          <View style={styles.amountDisplayRow}>
            <Text style={styles.rupeeSymbol}>₹</Text>
            <Text style={styles.amountDigits} numberOfLines={1}>
              {amountStr || '0'}
            </Text>
          </View>
          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a note (e.g. Coffee, Groceries)"
            placeholderTextColor={colors.textMuted}
            style={styles.noteInput}
          />
        </Card>

        {/* Numeric Calculator Keypad */}
        <NumericKeypad
          value={amountStr}
          onChange={(val) => {
            setAmountStr(val);
            if (errorMsg) setErrorMsg(null);
          }}
        />

        {/* Payment Method Picker */}
        <Card padding="md" style={styles.bankCard}>
          <BankAccountPicker
            selectedBankId={selectedBank.id}
            onSelect={(bank) => setSelectedBankId(bank.id)}
            title="Select Bank Account"
          />
        </Card>

        <PrimaryButton
          label={
            amountNum >= 1
              ? `Continue to Pay ₹${amountNum.toLocaleString('en-IN')}`
              : 'Continue'
          }
          onPress={handleContinue}
          disabled={!amountStr || amountNum < 1}
        />
      </ScrollView>

      <PaymentConfirmSheet
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        recipientName={merchantName}
        recipientUpi={merchantUpi}
        amount={amountNum || 0}
        bank={selectedBank}
        note={note}
        simulateFailure={simulateFailure}
        onToggleSimulateFailure={setSimulateFailure}
        onConfirm={handleConfirmPay}
      />

      <PaymentProcessingOverlay
        visible={processing}
        amount={amountNum || 0}
        recipientName={merchantName}
        bankName={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  merchantCard: {
    marginBottom: 0,
  },
  merchantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  merchantInfo: {
    flex: 1,
    gap: 2,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  amountCard: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  amountDisplayRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  rupeeSymbol: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  amountDigits: {
    fontSize: 40,
    fontWeight: '800',
    color: colors.deepBlue,
    fontVariant: ['tabular-nums'],
  },
  errorText: {
    ...typography.metadata,
    color: colors.error,
    fontWeight: '600',
  },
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
  bankCard: {
    marginTop: spacing.xs,
  },
});
