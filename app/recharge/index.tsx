import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { CheckCircle2, Info, Radio, Smartphone } from 'lucide-react-native';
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
import {
  DEMO_MOBILE_PLANS,
  detectOperatorFromPhone,
  MOBILE_OPERATORS,
  TELECOM_CIRCLES,
  type MobileOperator,
} from '@/data/serviceCatalog';
import { useAppStore } from '@/store/useAppStore';
import { colors, radius, spacing, typography } from '@/theme';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

export default function MobileRechargeScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  if (type === 'fastag') return <Redirect href="/recharge/fastag" />;
  if (type === 'dth') return <Redirect href="/recharge/dth" />;

  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [mobile, setMobile] = useState('9820456129');
  const [operator, setOperator] = useState<MobileOperator>('Jio');
  const [circle, setCircle] = useState<string>(TELECOM_CIRCLES[0]);
  const [amountStr, setAmountStr] = useState('299');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>('plan-299');
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;
  const amountNum = Number(amountStr);
  const activePlan = DEMO_MOBILE_PLANS.find((p) => p.id === selectedPlanId);

  const handleMobileChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 10);
    setMobile(clean);
    setErrorMsg(null);
    const detected = detectOperatorFromPhone(clean);
    if (detected) setOperator(detected);
  };

  const handleContinue = () => {
    if (mobile.length !== 10) {
      haptics.error();
      setErrorMsg('Enter a valid 10-digit mobile number');
      return;
    }
    if (!amountStr || Number.isNaN(amountNum) || amountNum < 10) {
      haptics.error();
      setErrorMsg('Enter a recharge amount of at least ₹10');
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
        recipientName: `${operator} Prepaid Recharge`,
        recipientSubtitle: `${mobile} • ${activePlan ? `${activePlan.validity} (${activePlan.data})` : circle}`,
        amount: amountNum,
        bankId: selectedBank.id,
        category: 'recharge',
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
            recipient: result.transaction.title,
            recipientUpi: `${mobile} • ${circle}`,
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
            recipient: `${operator} Prepaid (${mobile})`,
            bankName: `${selectedBank.bankName} ${selectedBank.maskedNumber}`,
            reason: result.failureReason || 'Recharge authorization declined.',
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
        title="Mobile Recharge"
        subtitle="Prepaid & Postpaid • Zero fee"
        showBack
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card padding="lg" style={styles.card}>
          <SectionHeader
            title="Mobile Number"
            subtitle="Operator auto-detected from prefix"
          />
          <View style={styles.inputRow}>
            <Smartphone size={18} color={colors.primary} />
            <Text style={styles.countryCode}>+91</Text>
            <TextInput
              value={mobile}
              onChangeText={handleMobileChange}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </View>

          <Text style={styles.subLabel}>Operator</Text>
          <View style={styles.chipRow}>
            {MOBILE_OPERATORS.map((op) => (
              <ActionButton
                key={op}
                label={op}
                icon={
                  <Radio
                    size={13}
                    color={operator === op ? colors.white : colors.deepBlue}
                  />
                }
                active={operator === op}
                onPress={() => setOperator(op)}
              />
            ))}
          </View>

          <Text style={styles.subLabel}>Telecom Circle</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.circleRow}
          >
            {TELECOM_CIRCLES.map((c) => (
              <Pressable
                key={c}
                onPress={() => {
                  haptics.selection();
                  setCircle(c);
                }}
                style={[styles.circleChip, circle === c && styles.circleChipActive]}
              >
                <Text
                  style={[
                    styles.circleText,
                    circle === c && styles.circleTextActive,
                  ]}
                >
                  {c}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </Card>

        <Card padding="lg" style={styles.card}>
          <SectionHeader
            title="Popular Demo Plans"
            subtitle={`${operator} • ${circle}`}
          />
          <View style={styles.planList}>
            {DEMO_MOBILE_PLANS.map((plan) => {
              const selected = selectedPlanId === plan.id;
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => {
                    haptics.selection();
                    setSelectedPlanId(plan.id);
                    setAmountStr(String(plan.price));
                    setErrorMsg(null);
                  }}
                  style={[styles.planCard, selected && styles.planCardActive]}
                >
                  <View style={styles.planTop}>
                    <Text style={typography.currencyMedium}>
                      {formatINR(plan.price)}
                    </Text>
                    <View style={styles.tagPill}>
                      <Text style={styles.tagText}>{plan.tag}</Text>
                    </View>
                    {selected && <CheckCircle2 size={18} color={colors.primary} />}
                  </View>
                  <Text style={typography.bodySemibold}>
                    Validity: {plan.validity} • {plan.data}
                  </Text>
                  <Text style={typography.metadata}>{plan.calls}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.disclaimer}>
            <Info size={13} color={colors.textSecondary} />
            <Text style={typography.metadata}>
              Fictional demo plans shown for hackathon demonstration only.
            </Text>
          </View>
        </Card>

        <Card padding="lg" style={styles.card}>
          <Text style={styles.subLabel}>Or Enter Custom Amount (₹)</Text>
          <TextInput
            value={amountStr}
            onChangeText={(txt) => {
              const clean = txt.replace(/\D/g, '').slice(0, 5);
              setAmountStr(clean);
              setSelectedPlanId(null);
              setErrorMsg(null);
            }}
            keyboardType="numeric"
            placeholder="₹ 0"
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
            label={
              amountNum >= 10
                ? `Proceed to Pay ${formatINR(amountNum)}`
                : 'Select Plan or Enter Amount'
            }
            onPress={handleContinue}
          />
        </Card>
      </ScrollView>

      <PaymentConfirmSheet
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        recipientName={`${operator} Prepaid`}
        recipientUpi={`${mobile} • ${circle}`}
        amount={amountNum || 0}
        bank={selectedBank}
        note={activePlan ? `${activePlan.validity} • ${activePlan.data}` : 'Custom Recharge'}
        simulateFailure={simulateFailure}
        onToggleSimulateFailure={setSimulateFailure}
        onConfirm={handleConfirm}
      />

      <PaymentProcessingOverlay
        visible={processing}
        amount={amountNum || 0}
        recipientName={`${operator} Prepaid`}
        bankName={`${selectedBank.bankName} ${selectedBank.maskedNumber}`}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.sm },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    gap: spacing.sm,
    backgroundColor: colors.white,
  },
  countryCode: { ...typography.bodySemibold, color: colors.textSecondary },
  input: { flex: 1, ...typography.bodySemibold },
  subLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  circleRow: { gap: spacing.sm, paddingVertical: 2 },
  circleChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  circleChipActive: {
    backgroundColor: colors.surfaceTint,
    borderColor: colors.primary,
  },
  circleText: { ...typography.metadata, color: colors.textSecondary },
  circleTextActive: { color: colors.deepBlue, fontWeight: '700' },
  planList: { gap: spacing.sm },
  planCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    gap: 4,
  },
  planCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceSubtle,
  },
  planTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tagPill: {
    backgroundColor: colors.surfaceTint,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
    marginRight: 'auto',
  },
  tagText: { ...typography.badge, color: colors.deepBlue, fontSize: 9.5 },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
  },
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
