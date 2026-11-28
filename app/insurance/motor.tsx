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
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { InsuranceApplication } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STEPS = [
  'Select Vehicle & Policy Type',
  'Vehicle Details',
  'Previous Insurance & NCB',
  'Compare Motor Plans',
  'Add-ons & Owner Details',
  'Review & Mock Payment',
  'Policy Application Submitted',
];

export default function MotorInsuranceScreen() {
  const { vehicle: vehicleParam } = useLocalSearchParams<{ vehicle?: string }>();
  const { colors } = useThemeColors();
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
        title={vehicleType === 'bike' ? 'Bike Insurance' : 'Car Insurance'}
        subtitle="Comprehensive, OD & Third-Party (Demo)"
        showBack
        onBackPress={goBack}
      />

      <StepProgressBar currentStep={step} totalSteps={7} stepTitle={STEPS[step - 1]} />

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Choose Vehicle Category" />
            <View style={styles.chipRow}>
              <ActionButton
                label="Car Insurance"
                icon={<Car size={14} color={vehicleType === 'car' ? '#FFFFFF' : colors.deepBlue} />}
                active={vehicleType === 'car'}
                onPress={() => handleVehicleSwitch('car')}
              />
              <ActionButton
                label="Bike Insurance"
                icon={<ShieldCheck size={14} color={vehicleType === 'bike' ? '#FFFFFF' : colors.deepBlue} />}
                active={vehicleType === 'bike'}
                onPress={() => handleVehicleSwitch('bike')}
              />
            </View>

            <Text style={[styles.label, { color: colors.textPrimary }]}>Journey Type</Text>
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
              label="Vehicle Registration Number"
              value={regNo}
              onChangeText={(t) => setRegNo(t.toUpperCase())}
            />
            <PrimaryButton label="Continue to Vehicle Details" onPress={() => setStep(2)} />
          </Card>
        )}

        {step === 2 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Vehicle Details (Mock)" subtitle={`Reg: ${regNo}`} />
            <Text style={[styles.label, { color: colors.textPrimary }]}>Make</Text>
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

            <Text style={[styles.label, { color: colors.textPrimary }]}>Model</Text>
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

            <Text style={[styles.label, { color: colors.textPrimary }]}>Fuel Type</Text>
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

            <Field label="Variant" value={variant} onChangeText={setVariant} />
            <Field label="Registration Year" value={regYear} onChangeText={setRegYear} keyboardType="numeric" />
            <Field label="RTO City" value={rto} onChangeText={setRto} />
            <PrimaryButton label="Continue to Policy History" onPress={() => setStep(3)} />
          </Card>
        )}

        {step === 3 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Previous Policy & No Claim Bonus" />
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
            <Field label="Previous Policy Expiry Date" value={expiryDate} onChangeText={setExpiryDate} />
            <Field label="Previous Insurer" value={prevInsurer} onChangeText={setPrevInsurer} />
            <ConsentCheckbox
              checked={claimMade}
              onToggle={() => setClaimMade((v) => !v)}
              label="Claim made in previous policy year?"
            />
            {!claimMade && (
              <>
                <Text style={[styles.label, { color: colors.textPrimary }]}>No Claim Bonus (NCB)</Text>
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
            <PrimaryButton label="Compare Motor Quotes" onPress={() => setStep(4)} />
          </Card>
        )}

        {step === 4 && (
          <View style={styles.card}>
            <SectionHeader
              title={`${make} ${model} (${regYear}) Quotes`}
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
                        {plan.planType} • {idvVal > 0 ? `IDV ${formatINR(idvVal)}` : 'Statutory Cover'}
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
                    label="Select Plan"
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
            <SectionHeader title="Customize Add-ons & Owner Details" />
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
            <Field label="Vehicle Owner Name" value={ownerName} onChangeText={setOwnerName} />
            <Field label="Owner Email (for Demo Policy Copy)" value={ownerEmail} onChangeText={setOwnerEmail} />
            <PrimaryButton label={`Review (${formatINR(totalPremium)})`} onPress={() => setStep(6)} />
          </Card>
        )}

        {step === 6 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Review & Mock Payment" subtitle="Simulated motor policy payment" />
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                {selectedPlan.insurer} — {selectedPlan.planType}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {make} {model} ({regNo}) • Owner: {ownerName}
              </Text>
              <Text style={[typography.currencyMedium, { color: colors.deepBlue, marginTop: 4 }]}>
                Total Premium: {formatINR(totalPremium)}
              </Text>
            </View>
            <PrimaryButton
              label={`Pay ${formatINR(totalPremium)} (Demo)`}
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
              Motor Proposal Submitted
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
              ID: {submitted.id} • {submitted.insurer} • Status: Application Submitted (Demo)
            </Text>
            <View style={styles.ctaRow}>
              <PrimaryButton label="Insurance Hub" onPress={() => router.replace('/insurance')} style={styles.flex} />
              <SecondaryButton label="History" onPress={() => router.replace('/history')} style={styles.flex} />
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
