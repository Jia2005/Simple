import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, Shield, Stethoscope } from 'lucide-react-native';
import {
  ActionButton,
  AmountSliderControl,
  AppHeader,
  Card,
  ConsentCheckbox,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  StepProgressBar,
} from '@/components';
import { LIFE_INSURANCE_PLANS, type LifePlan } from '@/data/financialJourneys';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { InsuranceApplication } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STEP_KEYS = [
  'insurance.lifeInsurance',
  'loans.personalDetails',
  'insurance.coverage',
  'insurance.comparePlans',
  'insurance.nomineeDetails',
  'insurance.medicalCheck',
  'insurance.payment',
  'insurance.policyConfirmed',
];

export default function LifeInsuranceScreen() {
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const submitInsuranceApplication = useAppStore((s) => s.submitInsuranceApplication);
  const showToast = useAppStore((s) => s.showToast);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [step, setStep] = useState(1);
  const [name, setName] = useState(user.name);
  const [dob, setDob] = useState('14/06/1995');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [annualIncome, setAnnualIncome] = useState('1200000');
  const [occupation, setOccupation] = useState('Salaried');
  const [smoker, setSmoker] = useState(false);

  const [coverCr, setCoverCr] = useState(10000000); // ₹1 Cr
  const [tenureYears, setTenureYears] = useState(30);
  const [selectedPlan, setSelectedPlan] = useState<LifePlan>(LIFE_INSURANCE_PLANS[0]);

  const [nomineeName, setNomineeName] = useState('Priya Kadam');
  const [nomineeRelation, setNomineeRelation] = useState('Spouse');
  const [teleMedicalSlot, setTeleMedicalSlot] = useState('Tomorrow, 11:00 AM (Video)');
  const [paying, setPaying] = useState(false);
  const [submitted, setSubmitted] = useState<InsuranceApplication | null>(null);

  const monthlyPremium = useMemo(() => {
    const crFactor = coverCr / 10000000;
    const smokeFactor = smoker ? 1.38 : 1;
    const tenureFactor = tenureYears >= 35 ? 1.12 : 1;
    return Math.round(selectedPlan.baseMonthlyPerCr * crFactor * smokeFactor * tenureFactor);
  }, [coverCr, smoker, tenureYears, selectedPlan]);

  const goBack = () => {
    if (step > 1 && step < 8) setStep((s) => s - 1);
    else if (router.canGoBack()) router.back();
    else router.replace('/insurance');
  };

  const handleMockPay = () => {
    setPaying(true);
    setTimeout(() => {
      const annual = monthlyPremium * 12;
      executeDemoPayment({
        recipientName: selectedPlan.insurer,
        recipientSubtitle: `${selectedPlan.planName} (${formatINR(coverCr)} Cover)`,
        amount: annual,
        bankId: primaryBank.id,
        category: 'insurance',
        avatarColor: colors.indigo,
      });
      const rec = submitInsuranceApplication({
        productType: 'life',
        insurer: selectedPlan.insurer,
        planName: selectedPlan.planName,
        coverageLabel: `${(coverCr / 10000000).toFixed(1)} Cr • ${tenureYears} Yrs`,
        premium: annual,
        status: 'Policy Processing',
        holderName: name,
      });
      setPaying(false);
      haptics.success();
      setSubmitted(rec);
      setStep(8);
      showToast('Term insurance proposal submitted (Demo)', 'success');
    }, 950);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF" keyboardAvoiding>
      <AppHeader
        title={t('insurance.lifeInsurance')}
        subtitle={t('common.demoJourney')}
        showBack
        onBackPress={goBack}
      />

      {step > 1 && (
        <StepProgressBar currentStep={step} totalSteps={8} stepTitle={t(STEP_KEYS[step - 1])} />
      )}

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <Card variant="tinted" padding="lg" style={styles.card}>
            <View style={styles.badgeRow}>
              <Shield size={15} color={colors.indigo} />
              <Text style={[styles.badgeText, { color: colors.indigo }]}>
                {t('insurance.lifeInsurance')}
              </Text>
            </View>
            <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
              {t('insurance.lifeHeroTitle')}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              {t('insurance.termLifeSub')}
            </Text>
            <PrimaryButton label={t('ai.actionCalcTerm')} onPress={() => setStep(2)} />
          </Card>
        )}

        {step === 2 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.personalDetails')} />
            <Field label={t('loans.fullName')} value={name} onChangeText={setName} />
            <Field label={t('loans.dob')} value={dob} onChangeText={setDob} />
            <View style={styles.chipRow}>
              {(['Male', 'Female'] as const).map((g) => (
                <ActionButton
                  key={g}
                  label={g}
                  icon={<Shield size={12} color={gender === g ? '#FFFFFF' : colors.deepBlue} />}
                  active={gender === g}
                  onPress={() => setGender(g)}
                />
              ))}
            </View>
            <Field label={t('loans.annualTurnover')} value={annualIncome} onChangeText={setAnnualIncome} keyboardType="numeric" />
            <Field label={t('loans.employmentType')} value={occupation} onChangeText={setOccupation} />
            <ConsentCheckbox
              checked={smoker}
              onToggle={() => setSmoker((v) => !v)}
              label={t('insurance.tobaccoUsage')}
            />
            <PrimaryButton label={t('common.continue')} onPress={() => setStep(3)} />
          </Card>
        )}

        {step === 3 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('insurance.coverage')} />
            <AmountSliderControl
              label={t('insurance.sumInsured')}
              value={coverCr}
              min={5000000}
              max={20000000}
              step={2500000}
              presets={[5000000, 10000000, 15000000, 20000000]}
              onChange={setCoverCr}
            />
            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('loans.tenure')}</Text>
            <View style={styles.chipRow}>
              {[20, 25, 30, 35, 40].map((yr) => (
                <ActionButton
                  key={yr}
                  label={`${yr} Yrs`}
                  icon={<Shield size={12} color={tenureYears === yr ? '#FFFFFF' : colors.deepBlue} />}
                  active={tenureYears === yr}
                  onPress={() => setTenureYears(yr)}
                />
              ))}
            </View>
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                {t('insurance.premium')}
              </Text>
              <Text style={[typography.currencyMedium, { color: colors.deepBlue }]}>
                {formatINR(monthlyPremium)} / {t('loans.moShort')} ({formatINR(monthlyPremium * 12)}/yr)
              </Text>
            </View>
            <PrimaryButton label={t('insurance.comparePlans')} onPress={() => setStep(4)} />
          </Card>
        )}

        {step === 4 && (
          <View style={styles.card}>
            <SectionHeader
              title={`${t('insurance.comparePlans')} (${(coverCr / 10000000).toFixed(1)} Cr)`}
            />
            {LIFE_INSURANCE_PLANS.map((plan) => {
              const monthly = Math.round(
                plan.baseMonthlyPerCr * (coverCr / 10000000) * (smoker ? 1.38 : 1)
              );
              return (
                <Card key={plan.id} padding="lg" style={styles.planCard}>
                  <View style={styles.planTop}>
                    <View style={styles.flex}>
                      <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                        {plan.insurer}
                      </Text>
                      <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                        {plan.planName} • {plan.claimSettlement}
                      </Text>
                    </View>
                    <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                      {formatINR(monthly)}/mo
                    </Text>
                  </View>
                  {plan.highlights.map((h) => (
                    <Text key={h} style={[typography.metadata, { color: colors.textSecondary }]}>
                      ✓ {h}
                    </Text>
                  ))}
                  <PrimaryButton
                    label={t('insurance.selectPlan')}
                    size="sm"
                    onPress={() => {
                      setSelectedPlan(plan);
                      setStep(5);
                    }}
                  />
                </Card>
              );
            })}
          </View>
        )}

        {step === 5 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('insurance.nomineeDetails')} />
            <Field label={t('loans.fullName')} value={name} onChangeText={setName} />
            <Field label={t('insurance.nomineeDetails')} value={nomineeName} onChangeText={setNomineeName} />
            <Field label={t('insurance.nomineeRelation')} value={nomineeRelation} onChangeText={setNomineeRelation} />
            <PrimaryButton label={t('common.continue')} onPress={() => setStep(6)} />
          </Card>
        )}

        {step === 6 && (
          <Card padding="lg" style={styles.card}>
            <View style={styles.badgeRow}>
              <Stethoscope size={18} color={colors.primary} />
              <Text style={[typography.sectionTitle, { color: colors.textPrimary }]}>
                {t('insurance.medicalCheck')}
              </Text>
            </View>
            <Field label={t('insurance.medicalCheck')} value={teleMedicalSlot} onChangeText={setTeleMedicalSlot} />
            <PrimaryButton label={t('common.continue')} onPress={() => setStep(7)} />
          </Card>
        )}

        {step === 7 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('insurance.payment')} subtitle={t('common.demoDisclaimer')} />
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {selectedPlan.insurer} — {selectedPlan.planName}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('insurance.coverage')}: {formatINR(coverCr)} • {tenureYears} Yrs • {nomineeName}
              </Text>
              <Text style={[typography.currencyMedium, { color: colors.deepBlue, marginTop: 4 }]}>
                {t('insurance.premium')}: {formatINR(monthlyPremium * 12)}
              </Text>
            </View>
            <PrimaryButton
              label={`${t('common.pay')} ${formatINR(monthlyPremium * 12)}`}
              variant="navy"
              loading={paying}
              onPress={handleMockPay}
            />
          </Card>
        )}

        {step === 8 && submitted && (
          <Card padding="lg" style={styles.confirmCard}>
            <CheckCircle2 size={46} color={colors.success} />
            <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
              {t('insurance.policyConfirmed')}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
              {submitted.id} • {submitted.insurer}
            </Text>
            <View style={styles.ctaRow}>
              <PrimaryButton label={t('insurance.insuranceHub')} onPress={() => router.replace('/insurance')} style={styles.flex} />
              <SecondaryButton label={t('nav.history')} onPress={() => router.replace('/history')} style={styles.flex} />
            </View>
          </Card>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  keyboardType?: 'default' | 'numeric';
}) {
  const { colors } = useThemeColors();
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        style={[
          styles.input,
          { backgroundColor: colors.white, borderColor: colors.borderStrong, color: colors.textPrimary },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.md },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  fieldWrap: { gap: 5 },
  label: { ...typography.caption, fontWeight: '700' },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryBox: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, gap: 4 },
  planCard: { gap: spacing.sm },
  planTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  confirmCard: { alignItems: 'center', gap: spacing.md },
  ctaRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
});
