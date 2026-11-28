import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Car, CheckCircle2 } from 'lucide-react-native';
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
import { FASTAG_ISSUERS } from '@/data/serviceCatalog';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const PRESETS = [250, 500, 1000, 2000];

export default function FastagRechargeScreen() {
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [vehicleNo, setVehicleNo] = useState('MH02AB4821');
  const [issuer, setIssuer] = useState<(typeof FASTAG_ISSUERS)[number]>(FASTAG_ISSUERS[0]);
  const [amountStr, setAmountStr] = useState('500');
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;
  const amountNum = Number(amountStr);

  const handleContinue = () => {
    const cleanVehicle = vehicleNo.trim().toUpperCase();
    if (!/^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{3,4}$/.test(cleanVehicle)) {
      haptics.error();
      setErrorMsg('Enter a valid vehicle number (e.g. MH02AB4821)');
      return;
    }
    if (!amountStr || Number.isNaN(amountNum) || amountNum < 100) {
      haptics.error();
      setErrorMsg('Minimum FASTag recharge amount is ₹100');
      return;
    }
    setErrorMsg(null);
    setConfirmOpen(true);
  };

  const handleConfirm = () => {
    setConfirmOpen(false);
    setProcessing(true);

    setTimeout(() => {
      const cleanVehicle = vehicleNo.trim().toUpperCase();
      const result = executeDemoPayment({
        recipientName: `${issuer.name}`,
        recipientSubtitle: `Vehicle ${cleanVehicle}`,
        amount: amountNum,
        bankId: selectedBank.id,
        category: 'recharge',
        avatarColor: colors.emerald,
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
            recipient: issuer.name,
            recipientUpi: `FASTag • ${cleanVehicle}`,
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
            recipient: `${issuer.name} (${cleanVehicle})`,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason: result.failureReason || 'FASTag recharge failed.',
          },
        });
      }
    }, 1100);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor={colors.white} keyboardAvoiding>
      <AppHeader title="FASTag Recharge" subtitle="NETC Instant Toll Top-up" showBack />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Card variant="tinted" padding="lg" style={styles.card}>
          <View style={styles.balRow}>
            <View style={styles.iconBox}>
              <Car size={22} color={colors.emerald} />
            </View>
            <View style={styles.flex}>
              <Text style={typography.metadata}>Current Mock FASTag Balance</Text>
              <Text style={typography.currencyMedium}>{formatINR(issuer.mockBalance)}</Text>
              <Text style={typography.caption}>{issuer.name}</Text>
            </View>
          </View>
        </Card>

        <Card padding="lg" style={styles.card}>
          <SectionHeader title="Vehicle & Issuer Details" />
          <Text style={styles.label}>Vehicle Registration Number</Text>
          <TextInput
            value={vehicleNo}
            onChangeText={(txt) => {
              setVehicleNo(txt.toUpperCase());
              setErrorMsg(null);
            }}
            autoCapitalize="characters"
            maxLength={12}
            placeholder="e.g. MH02AB4821"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Select FASTag Issuer</Text>
          <View style={styles.issuerList}>
            {FASTAG_ISSUERS.map((item) => {
              const active = issuer.id === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    haptics.selection();
                    setIssuer(item);
                  }}
                  style={[styles.issuerRow, active && styles.issuerActive]}
                >
                  <Text style={typography.bodySemibold}>{item.name}</Text>
                  {active && <CheckCircle2 size={18} color={colors.primary} />}
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card padding="lg" style={styles.card}>
          <SectionHeader title="Recharge Amount" />
          <View style={styles.presets}>
            {PRESETS.map((amt) => (
              <ActionButton
                key={amt}
                label={formatINR(amt)}
                icon={<Car size={12} color={amountNum === amt ? colors.white : colors.deepBlue} />}
                active={amountNum === amt}
                onPress={() => {
                  setAmountStr(String(amt));
                  setErrorMsg(null);
                }}
              />
            ))}
          </View>

          <TextInput
            value={amountStr}
            onChangeText={(t) => {
              setAmountStr(t.replace(/\D/g, '').slice(0, 5));
              setErrorMsg(null);
            }}
            keyboardType="numeric"
            placeholder="₹ 500"
            placeholderTextColor={colors.textMuted}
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
            label={`Recharge FASTag ${amountNum >= 100 ? formatINR(amountNum) : ''}`}
            onPress={handleContinue}
          />
        </Card>
      </ScrollView>

      <PaymentConfirmSheet
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        recipientName={issuer.name}
        recipientUpi={`Vehicle ${vehicleNo.toUpperCase()}`}
        amount={amountNum || 0}
        bank={selectedBank}
        note="NETC FASTag Top-up"
        simulateFailure={simulateFailure}
        onToggleSimulateFailure={setSimulateFailure}
        onConfirm={handleConfirm}
      />

      <PaymentProcessingOverlay
        visible={processing}
        amount={amountNum || 0}
        recipientName={issuer.name}
        bankName={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.sm },
  balRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
  label: { ...typography.caption, fontWeight: '700', color: colors.textPrimary, marginTop: 4 },
  input: {
    height: 46,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.bodySemibold,
    backgroundColor: colors.white,
  },
  issuerList: { gap: spacing.xs + 2 },
  issuerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  issuerActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceSubtle,
  },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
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
