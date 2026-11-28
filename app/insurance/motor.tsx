import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Car, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import {
  ActionButton,
  AppHeader,
  Card,
  ConsentCheckbox,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  StepProgressBar,
} from '@/components';
import {
  MOTOR_ADDONS,
  MOTOR_INSURANCE_PLANS,
  MOTOR_MAKES,
  type MotorPlan,
} from '@/data/financialJourneys';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { InsuranceApplication } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STEP_KEYS = [
  'insurance.motorInsurance',
  'insurance.vehicleDetails',
  'insurance.previousPolicy',
  'insurance.comparePlans',
  'insurance.addons',
  'insurance.payment',
  'insurance.policyConfirmed',
];

export default function MotorInsuranceScreen() {
  const { vehicle: vehicleParam } = useLocalSearchParams<{ vehicle?: string }>();
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const submitInsuranceApplication = useAppStore((s) => s.submitInsuranceApplication);
  const showToast = useAppStore((s) => s.showToast);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [step, setStep] = useState(1);
  const [vehicleType, setVehicleType] = useState<'car' | 'bike'>(
    vehicleParam === 'bike' ? 'bike' : 'car'
  );
  const [journeyType, setJourneyType] = useState<'Renew Insurance' | 'Existing Vehicle' | 'New Vehicle'>('Renew Insurance');

  const makes = Object.keys(MOTOR_MAKES[vehicleType]);
  const [regNo, setRegNo] = useState(vehicleType === 'bike' ? 'MH02CD8841' : 'MH02AB4821');
  const [make, setMake] = useState(makes[0]);
  const [model, setModel] = useState(MOTOR_MAKES[vehicleType][makes[0]][0]);
  const [variant, setVariant] = useState('ZXi+ / Top');
  const [fuelType, setFuelType] = useState<'Petrol' | 'Diesel' | 'CNG' | 'EV'>('Petrol');
  const [regYear, setRegYear] = useState('2022');
  const [rto, setRto] = useState('MH-02 Mumbai West');

  // Step 3
  const [policyStatus, setPolicyStatus] = useState<'Active' | 'Expiring Soon' | 'Expired'>('Expiring Soon');
  const [expiryDate, setExpiryDate] = useState('15 Dec 2026');
  const [prevInsurer, setPrevInsurer] = useState('ICICI Lombard');
  const [claimMade, setClaimMade] = useState(false);
  const [ncb, setNcb] = useState('25%');

  // Step 4 & 5
  const [planFilter, setPlanFilter] = useState<'All' | 'Comprehensive' | 'Third-Party' | 'Own Damage'>('All');
  const [selectedPlan, setSelectedPlan] = useState<MotorPlan>(MOTOR_INSURANCE_PLANS[0]);
  const [addons, setAddons] = useState<string[]>(['ma-zd']);
  const [ownerName, setOwnerName] = useState(user.name);
  const [ownerEmail, setOwnerEmail] = useState(user.email);

  const [paying, setPaying] = useState(false);
  const [submitted, setSubmitted] = useState<InsuranceApplication | null>(null);

  const bikeScale = vehicleType === 'bike' ? 0.35 : 1;

  const visiblePlans = useMemo(() => {
    if (planFilter === 'All') return MOTOR_INSURANCE_PLANS;
    return MOTOR_INSURANCE_PLANS.filter((p) => p.planType === planFilter);
  }, [planFilter]);

  const basePremium = Math.round(selectedPlan.premium * bikeScale);
  const addonsCost = MOTOR_ADDONS.filter((a) => addons.includes(a.id)).reduce(
    (sum, a) => sum + Math.round(a.price * bikeScale),
    0
  );
  const totalPremium = basePremium + addonsCost;

  const handleVehicleSwitch = (next: 'car' | 'bike') => {
    setVehicleType(next);
    const nextMakes = Object.keys(MOTOR_MAKES[next]);
    setMake(nextMakes[0]);
    setModel(MOTOR_MAKES[next][nextMakes[0]][0]);
  };

  const goBack = () => {
    if (step > 1 && step < 7) setStep((s) => s - 1);
    else if (router.canGoBack()) router.back();
    else router.replace('/insurance');
  };

  const handleMockPay = () => {
    setPaying(true);
    setTimeout(() => {
      executeDemoPayment({
        recipientName: selectedPlan.insurer,
        recipientSubtitle: `${vehicleType.toUpperCase()} ${selectedPlan.planType} • ${regNo}`,
        amount: totalPremium,
        bankId: primaryBank.id,
        category: 'insurance',
        avatarColor: colors.primary,
      });
      const rec = submitInsuranceApplication({
        productType: vehicleType,
        insurer: selectedPlan.insurer,
        planName: `${selectedPlan.planType} (${make} ${model})`,
        coverageLabel: selectedPlan.idv > 0 ? `IDV ${formatINR(Math.round(selectedPlan.idv * bikeScale))}` : 'Third-Party Cover',
        premium: totalPremium,
        status: 'Application Submitted',
        holderName: ownerName,
      });
      setPaying(false);
      haptics.success();
      setSubmitted(rec);
      setStep(7);
      showToast('Motor policy application submitted (Demo)', 'success');
    }, 950);
  };

  const currentModels = MOTOR_MAKES[vehicleType][make] ?? [];

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF" keyboardAvoiding>
      <AppHeader
        title={vehicleType === 'bike' ? t('insurance.bikeInsurance') : t('insurance.carInsurance')}
        subtitle={t('common.demoJourney')}
        showBack
        onBackPress={goBack}
      />

      <StepProgressBar currentStep={step} totalSteps={7} stepTitle={t(STEP_KEYS[step - 1])} />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('insurance.motorInsurance')} />
            <View style={styles.chipRow}>
              <ActionButton
                label={t('insurance.carInsurance')}
                icon={<Car size={14} color={vehicleType === 'car' ? '#FFFFFF' : colors.deepBlue} />}
                active={vehicleType === 'car'}
                onPress={() => handleVehicleSwitch('car')}
              />
              <ActionButton
                label={t('insurance.bikeInsurance')}
                icon={<ShieldCheck size={14} color={vehicleType === 'bike' ? '#FFFFFF' : colors.deepBlue} />}
                active={vehicleType === 'bike'}
                onPress={() => handleVehicleSwitch('bike')}
              />
            </View>

            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('insurance.policyType')}</Text>
            <View style={styles.chipRow}>
              {(['Renew Insurance', 'Existing Vehicle', 'New Vehicle'] as const).map((jt) => (
                <ActionButton
                  key={jt}
                  label={jt}
                  icon={<Car size={12} color={journeyType === jt ? '#FFFFFF' : colors.deepBlue} />}
                  active={journeyType === jt}
                  onPress={() => setJourneyType(jt)}
                />
              ))}
            </View>

            <Field
              label={t('insurance.vehicleNumber')}
              value={regNo}
              onChangeText={(v) => setRegNo(v.toUpperCase())}
            />
            <PrimaryButton label={t('common.continue')} onPress={() => setStep(2)} />
          </Card>
        )}

        {step === 2 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('insurance.vehicleDetails')} subtitle={regNo} />
            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('insurance.make')}</Text>
            <View style={styles.chipRow}>
              {makes.map((m) => (
                <ActionButton
                  key={m}
                  label={m}
                  icon={<Car size={12} color={make === m ? '#FFFFFF' : colors.deepBlue} />}
                  active={make === m}
                  onPress={() => {
                    setMake(m);
                    setModel(MOTOR_MAKES[vehicleType][m][0]);
                  }}
                />
              ))}
            </View>

            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('insurance.model')}</Text>
            <View style={styles.chipRow}>
              {currentModels.map((mod) => (
                <ActionButton
                  key={mod}
                  label={mod}
                  icon={<Car size={12} color={model === mod ? '#FFFFFF' : colors.deepBlue} />}
                  active={model === mod}
                  onPress={() => setModel(mod)}
                />
              ))}
            </View>

            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('insurance.fuelType')}</Text>
            <View style={styles.chipRow}>
              {(['Petrol', 'Diesel', 'CNG', 'EV'] as const).map((ft) => (
                <ActionButton
                  key={ft}
                  label={ft}
                  icon={<Car size={12} color={fuelType === ft ? '#FFFFFF' : colors.deepBlue} />}
                  active={fuelType === ft}
                  onPress={() => setFuelType(ft)}
                />
              ))}
            </View>

            <Field label={t('insurance.variant')} value={variant} onChangeText={setVariant} />
            <Field label={t('insurance.regYear')} value={regYear} onChangeText={setRegYear} keyboardType="numeric" />
            <Field label="RTO" value={rto} onChangeText={setRto} />
            <PrimaryButton label={t('common.continue')} onPress={() => setStep(3)} />
          </Card>
        )}

        {step === 3 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('insurance.previousPolicy')} />
            <View style={styles.chipRow}>
              {(['Active', 'Expiring Soon', 'Expired'] as const).map((ps) => (
                <ActionButton
                  key={ps}
                  label={ps}
                  icon={<ShieldCheck size={12} color={policyStatus === ps ? '#FFFFFF' : colors.deepBlue} />}
                  active={policyStatus === ps}
                  onPress={() => setPolicyStatus(ps)}
                />
              ))}
            </View>
            <Field label={t('insurance.expiryDate')} value={expiryDate} onChangeText={setExpiryDate} />
            <Field label={t('insurance.insurer')} value={prevInsurer} onChangeText={setPrevInsurer} />
            <ConsentCheckbox
              checked={claimMade}
              onToggle={() => setClaimMade((v) => !v)}
              label={t('insurance.claimMade')}
            />
            {!claimMade && (
              <>
                <Text style={[styles.label, { color: colors.textPrimary }]}>{t('insurance.ncb')}</Text>
                <View style={styles.chipRow}>
                  {['0%', '20%', '25%', '35%', '50%'].map((n) => (
                    <ActionButton
                      key={n}
                      label={n}
                      icon={<ShieldCheck size={12} color={ncb === n ? '#FFFFFF' : colors.deepBlue} />}
                      active={ncb === n}
                      onPress={() => setNcb(n)}
                    />
                  ))}
                </View>
              </>
            )}
            <PrimaryButton label={t('insurance.comparePlans')} onPress={() => setStep(4)} />
          </Card>
        )}

        {step === 4 && (
          <View style={styles.card}>
            <SectionHeader
              title={`${make} ${model} (${regYear})`}
              subtitle={`NCB ${claimMade ? '0%' : ncb} • ${fuelType}`}
            />
            <View style={styles.chipRow}>
              {(['All', 'Comprehensive', 'Own Damage', 'Third-Party'] as const).map((pf) => (
                <ActionButton
                  key={pf}
                  label={pf}
                  icon={<ShieldCheck size={12} color={planFilter === pf ? '#FFFFFF' : colors.deepBlue} />}
                  active={planFilter === pf}
                  onPress={() => setPlanFilter(pf)}
                />
              ))}
            </View>

            {visiblePlans.map((plan) => {
              const price = Math.round(plan.premium * bikeScale);
              const idvVal = Math.round(plan.idv * bikeScale);
              return (
                <Card key={plan.id} padding="lg" style={styles.planCard}>
                  <View style={styles.planTop}>
                    <View style={styles.flex}>
                      <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                        {plan.insurer}
                      </Text>
                      <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                        {plan.planType} • {idvVal > 0 ? `IDV ${formatINR(idvVal)}` : 'Third-Party'}
                      </Text>
                    </View>
                    <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                      {formatINR(price)}/yr
                    </Text>
                  </View>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {plan.garages} • {plan.benefits.join(' • ')}
                  </Text>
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
            <SectionHeader title={t('insurance.addons')} />
            {MOTOR_ADDONS.map((ad) => {
              const price = Math.round(ad.price * bikeScale);
              const checked = addons.includes(ad.id);
              return (
                <ConsentCheckbox
                  key={ad.id}
                  checked={checked}
                  onToggle={() =>
                    setAddons((prev) =>
                      prev.includes(ad.id) ? prev.filter((x) => x !== ad.id) : [...prev, ad.id]
                    )
                  }
                  label={`${ad.label} (+${formatINR(price)})`}
                />
              );
            })}
            <Field label={t('loans.fullName')} value={ownerName} onChangeText={setOwnerName} />
            <Field label={t('profile.email')} value={ownerEmail} onChangeText={setOwnerEmail} />
            <PrimaryButton label={`${t('common.continue')} (${formatINR(totalPremium)})`} onPress={() => setStep(6)} />
          </Card>
        )}

        {step === 6 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('insurance.payment')} subtitle={t('common.demoDisclaimer')} />
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {selectedPlan.insurer} — {selectedPlan.planType}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {make} {model} ({regNo}) • {ownerName}
              </Text>
              <Text style={[typography.currencyMedium, { color: colors.deepBlue, marginTop: 4 }]}>
                {t('insurance.premium')}: {formatINR(totalPremium)}
              </Text>
            </View>
            <PrimaryButton
              label={`${t('common.pay')} ${formatINR(totalPremium)}`}
              variant="navy"
              loading={paying}
              onPress={handleMockPay}
            />
          </Card>
        )}

        {step === 7 && submitted && (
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
  planCard: { gap: spacing.sm },
  planTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  summaryBox: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, gap: 4 },
  confirmCard: { alignItems: 'center', gap: spacing.md },
  ctaRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
});
