import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, Edit3, HeartPulse, ShieldCheck } from 'lucide-react-native';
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
import { HEALTH_INSURANCE_PLANS, type HealthPlan } from '@/data/financialJourneys';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { InsuranceApplication } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STEPS = [
  'Health Insurance Overview',
  'Customer Details',
  'Coverage Selection',
  'Simulated Health Declaration',
  'Compare Health Plans',
  'Plan Details & Add-ons',
  'Proposal Form',
  'Review Application',
  'Mock Payment',
  'Application Confirmation',
];

const FAMILY_TYPES = ['Individual', 'Couple', 'Self + Spouse', 'Family (2A+2C)', 'Parents'] as const;
const SUM_INSURED_OPTIONS = [5, 10, 20, 50];
const PAY_METHODS = ['Paytm UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'Paytm Wallet'] as const;

export default function HealthInsuranceScreen() {
  const { colors } = useThemeColors();
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const executeDemoPayment = useAppStore((s) => s.executeDemoPayment);
  const submitInsuranceApplication = useAppStore((s) => s.submitInsuranceApplication);
  const showToast = useAppStore((s) => s.showToast);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [step, setStep] = useState(1);

  // Step 2
  const [age, setAge] = useState('29');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [cityPin, setCityPin] = useState('Mumbai — 400050');
  const [familyType, setFamilyType] = useState<string>('Individual');

  // Step 3
  const [sumInsuredLakhs, setSumInsuredLakhs] = useState(10);
  const [floaterType, setFloaterType] = useState<'Individual' | 'Family Floater'>('Individual');
  const [membersCount, setMembersCount] = useState('1');

  // Step 4
  const [hasPed, setHasPed] = useState(false);
  const [usesTobacco, setUsesTobacco] = useState(false);
  const [pastHospitalization, setPastHospitalization] = useState(false);

  // Step 5 & 6
  const [sortBy, setSortBy] = useState<'price' | 'csr'>('price');
  const [selectedPlan, setSelectedPlan] = useState<HealthPlan>(HEALTH_INSURANCE_PLANS[0]);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  // Step 7
  const [holderName, setHolderName] = useState(user.name);
  const [holderAddress, setHolderAddress] = useState('402 Sea Breeze, Bandra West, Mumbai');
  const [nomineeName, setNomineeName] = useState('Priya Kadam');
  const [nomineeRelation, setNomineeRelation] = useState('Spouse');
  const [declarationOk, setDeclarationOk] = useState(true);

  // Step 9
  const [payMethod, setPayMethod] = useState<string>(PAY_METHODS[0]);
  const [paying, setPaying] = useState(false);

  // Step 10
  const [submittedApp, setSubmittedApp] = useState<InsuranceApplication | null>(null);

  const multiplier = useMemo(() => {
    const sumFactor = sumInsuredLakhs / 10;
    const familyFactor = familyType === 'Individual' ? 1 : familyType === 'Parents' ? 1.85 : 1.45;
    const pedFactor = hasPed || usesTobacco ? 1.15 : 1;
    return sumFactor * familyFactor * pedFactor;
  }, [sumInsuredLakhs, familyType, hasPed, usesTobacco]);

  const sortedPlans = useMemo(() => {
    const copy = [...HEALTH_INSURANCE_PLANS];
    if (sortBy === 'price') {
      copy.sort((a, b) => a.baseAnnualPremium - b.baseAnnualPremium);
    } else {
      copy.sort((a, b) => parseFloat(b.claimSettlement) - parseFloat(a.claimSettlement));
    }
    return copy;
  }, [sortBy]);

  const planBasePremium = Math.round(selectedPlan.baseAnnualPremium * multiplier);
  const addonsTotal = selectedPlan.addons
    .filter((a) => selectedAddons.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);
  const totalPremium = planBasePremium + addonsTotal;

  const goBack = () => {
    if (step > 1 && step < 10) setStep((s) => s - 1);
    else if (router.canGoBack()) router.back();
    else router.replace('/insurance');
  };

  const handleMockPay = () => {
    setPaying(true);
    setTimeout(() => {
      executeDemoPayment({
        recipientName: `${selectedPlan.insurer}`,
        recipientSubtitle: `${selectedPlan.planName} (₹${sumInsuredLakhs}L Cover)`,
        amount: totalPremium,
        bankId: primaryBank.id,
        category: 'insurance',
        avatarColor: colors.rose,
      });
      const record = submitInsuranceApplication({
        productType: 'health',
        insurer: selectedPlan.insurer,
        planName: selectedPlan.planName,
        coverageLabel: `₹${sumInsuredLakhs} Lakh • ${familyType}`,
        premium: totalPremium,
        status: 'Application Submitted',
        holderName,
      });
      setPaying(false);
      haptics.success();
      setSubmittedApp(record);
      setStep(10);
      showToast('Mock premium payment simulated', 'success');
    }, 950);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF" keyboardAvoiding>
      <AppHeader
        title="Health Insurance"
        subtitle="Simulated Quote & Proposal Flow"
        showBack
        onBackPress={goBack}
      />

      {step > 1 && (
        <StepProgressBar currentStep={step} totalSteps={10} stepTitle={STEPS[step - 1]} />
      )}

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <>
            <Card variant="tinted" padding="lg" style={styles.card}>
              <View style={styles.badgeRow}>
                <HeartPulse size={15} color={colors.rose} />
                <Text style={[styles.badgeText, { color: colors.rose }]}>
                  HEALTH INSURANCE • DEMO
                </Text>
              </View>
              <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
                Cashless Health Cover up to ₹50 Lakh
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                10,000+ cashless hospitals • Pre & post hospitalization • Tax savings under Sec 80D (Reference).
              </Text>
              <PrimaryButton label="Explore Health Plans" onPress={() => setStep(2)} />
            </Card>
            <Card padding="lg" style={styles.card}>
              <SectionHeader title="Why Compare on Paytm?" />
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                • Transparent room rent limits & waiting period comparisons{'\n'}
                • Individual, Couple, Family Floater & Senior Parent plans{'\n'}
                • Instant simulated proposal & mock receipt
              </Text>
            </Card>
          </>
        )}

        {step === 2 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Customer Details" subtitle="Tell us who you want to insure" />
            <InputField label="Age (Years)" value={age} onChangeText={setAge} keyboardType="numeric" />
            <Text style={[styles.label, { color: colors.textPrimary }]}>Gender</Text>
            <View style={styles.chipRow}>
              {(['Male', 'Female', 'Other'] as const).map((g) => (
                <ActionButton
                  key={g}
                  label={g}
                  icon={<HeartPulse size={12} color={gender === g ? '#FFFFFF' : colors.deepBlue} />}
                  active={gender === g}
                  onPress={() => setGender(g)}
                />
              ))}
            </View>
            <InputField label="City / PIN Code" value={cityPin} onChangeText={setCityPin} />
            <Text style={[styles.label, { color: colors.textPrimary }]}>Family Type</Text>
            <View style={styles.chipRow}>
              {FAMILY_TYPES.map((ft) => (
                <ActionButton
                  key={ft}
                  label={ft}
                  icon={<HeartPulse size={12} color={familyType === ft ? '#FFFFFF' : colors.deepBlue} />}
                  active={familyType === ft}
                  onPress={() => {
                    setFamilyType(ft);
                    setFloaterType(ft === 'Individual' ? 'Individual' : 'Family Floater');
                    setMembersCount(ft === 'Individual' ? '1' : ft === 'Family (2A+2C)' ? '4' : '2');
                  }}
                />
              ))}
            </View>
            <PrimaryButton label="Continue to Coverage" onPress={() => setStep(3)} />
          </Card>
        )}

        {step === 3 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Coverage Selection" subtitle="Choose Sum Insured & Plan Type" />
            <Text style={[styles.label, { color: colors.textPrimary }]}>Sum Insured</Text>
            <View style={styles.chipRow}>
              {SUM_INSURED_OPTIONS.map((lakhs) => (
                <ActionButton
                  key={lakhs}
                  label={`₹${lakhs} Lakh`}
                  icon={<ShieldCheck size={12} color={sumInsuredLakhs === lakhs ? '#FFFFFF' : colors.deepBlue} />}
                  active={sumInsuredLakhs === lakhs}
                  onPress={() => setSumInsuredLakhs(lakhs)}
                />
              ))}
            </View>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Policy Structure</Text>
            <View style={styles.chipRow}>
              {(['Individual', 'Family Floater'] as const).map((t) => (
                <ActionButton
                  key={t}
                  label={t}
                  icon={<ShieldCheck size={12} color={floaterType === t ? '#FFFFFF' : colors.deepBlue} />}
                  active={floaterType === t}
                  onPress={() => setFloaterType(t)}
                />
              ))}
            </View>
            <InputField
              label="Number of Insured Members"
              value={membersCount}
              onChangeText={setMembersCount}
              keyboardType="numeric"
            />
            <PrimaryButton label="Continue to Health Details" onPress={() => setStep(4)} />
          </Card>
        )}

        {step === 4 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Simulated Health Declaration"
              subtitle="Demo inputs only — do not enter real medical history"
            />
            <ConsentCheckbox
              checked={hasPed}
              onToggle={() => setHasPed((v) => !v)}
              label="Existing medical conditions (e.g. Diabetes / BP)"
              description="Optional demo toggle to observe waiting period & premium adjustment"
            />
            <ConsentCheckbox
              checked={usesTobacco}
              onToggle={() => setUsesTobacco((v) => !v)}
              label="Tobacco / smoking usage"
            />
            <ConsentCheckbox
              checked={pastHospitalization}
              onToggle={() => setPastHospitalization((v) => !v)}
              label="Hospitalization in last 24 months"
            />
            <PrimaryButton label="Compare Health Plans" onPress={() => setStep(5)} />
          </Card>
        )}

        {step === 5 && (
          <View style={styles.card}>
            <SectionHeader
              title={`Health Plans (₹${sumInsuredLakhs}L • ${familyType})`}
              subtitle="Simulated demo quotes"
            />
            <View style={styles.chipRow}>
              <ActionButton
                label="Lowest Premium"
                icon={<HeartPulse size={12} color={sortBy === 'price' ? '#FFFFFF' : colors.deepBlue} />}
                active={sortBy === 'price'}
                onPress={() => setSortBy('price')}
              />
              <ActionButton
                label="Highest Claim Ratio"
                icon={<ShieldCheck size={12} color={sortBy === 'csr' ? '#FFFFFF' : colors.deepBlue} />}
                active={sortBy === 'csr'}
                onPress={() => setSortBy('csr')}
              />
            </View>

            {sortedPlans.map((plan) => {
              const est = Math.round(plan.baseAnnualPremium * multiplier);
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
                    <View style={styles.alignRight}>
                      <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                        {formatINR(est)}/yr
                      </Text>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                        {plan.cashlessHospitals}
                      </Text>
                    </View>
                  </View>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    Room Rent: {plan.roomRentLimit} • Waiting: {plan.waitingPeriod}
                  </Text>
                  <PrimaryButton
                    label="View Plan Details"
                    size="sm"
                    onPress={() => {
                      setSelectedPlan(plan);
                      setSelectedAddons([]);
                      setStep(6);
                    }}
                  />
                </Card>
              );
            })}
          </View>
        )}

        {step === 6 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title={`${selectedPlan.insurer} — ${selectedPlan.planName}`}
              subtitle={`₹${sumInsuredLakhs} Lakh Cover • ${formatINR(planBasePremium)}/yr`}
            />
            <Text style={[styles.label, { color: colors.textPrimary }]}>Key Benefits</Text>
            {selectedPlan.benefits.map((b) => (
              <Text key={b} style={[typography.caption, { color: colors.textSecondary }]}>
                ✓ {b}
              </Text>
            ))}

            <Text style={[styles.label, { color: colors.textPrimary, marginTop: 6 }]}>Exclusions</Text>
            {selectedPlan.exclusions.map((e) => (
              <Text key={e} style={[typography.caption, { color: colors.textSecondary }]}>
                • {e}
              </Text>
            ))}

            <Text style={[styles.label, { color: colors.textPrimary, marginTop: 6 }]}>Optional Add-ons</Text>
            {selectedPlan.addons.map((addon) => {
              const checked = selectedAddons.includes(addon.id);
              return (
                <ConsentCheckbox
                  key={addon.id}
                  checked={checked}
                  onToggle={() =>
                    setSelectedAddons((prev) =>
                      prev.includes(addon.id)
                        ? prev.filter((id) => id !== addon.id)
                        : [...prev, addon.id]
                    )
                  }
                  label={`${addon.label} (+${formatINR(addon.price)}/yr)`}
                />
              );
            })}

            <PrimaryButton
              label={`Select Plan (${formatINR(totalPremium)}/yr)`}
              onPress={() => setStep(7)}
            />
          </Card>
        )}

        {step === 7 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Proposal Form (Demo)" subtitle="Simulated proposer & nominee details" />
            <InputField label="Proposer Full Name" value={holderName} onChangeText={setHolderName} />
            <InputField label="Residential Address" value={holderAddress} onChangeText={setHolderAddress} />
            <InputField label="Nominee Name" value={nomineeName} onChangeText={setNomineeName} />
            <InputField label="Nominee Relationship" value={nomineeRelation} onChangeText={setNomineeRelation} />
            <ConsentCheckbox
              checked={declarationOk}
              onToggle={() => setDeclarationOk((v) => !v)}
              label="I confirm all simulated demo health declarations are accurate"
            />
            <PrimaryButton
              label="Review Proposal"
              disabled={!declarationOk}
              onPress={() => setStep(8)}
            />
          </Card>
        )}

        {step === 8 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Review Health Proposal" subtitle="Edit any section before payment" />
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <View style={styles.editTop}>
                <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>Plan & Coverage</Text>
                <Pressable onPress={() => setStep(5)} style={styles.editBtn}>
                  <Edit3 size={13} color={colors.primary} />
                  <Text style={[typography.metadata, { color: colors.primary, fontWeight: '700' }]}>Change</Text>
                </Pressable>
              </View>
              <Pair label="Insurer" value={selectedPlan.insurer} />
              <Pair label="Plan" value={selectedPlan.planName} />
              <Pair label="Coverage" value={`₹${sumInsuredLakhs} Lakh (${familyType})`} />
              <Pair label="Proposer" value={holderName} />
              <Pair label="Nominee" value={`${nomineeName} (${nomineeRelation})`} />
              <Pair label="Total Annual Premium" value={formatINR(totalPremium)} bold />
            </View>
            <PrimaryButton label="Proceed to Mock Payment" onPress={() => setStep(9)} />
          </Card>
        )}

        {step === 9 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Simulated Premium Payment"
              subtitle={`Total Payable: ${formatINR(totalPremium)} (Demo)`}
            />
            <View style={styles.chipRow}>
              {PAY_METHODS.map((pm) => (
                <ActionButton
                  key={pm}
                  label={pm}
                  icon={<ShieldCheck size={12} color={payMethod === pm ? '#FFFFFF' : colors.deepBlue} />}
                  active={payMethod === pm}
                  onPress={() => setPayMethod(pm)}
                />
              ))}
            </View>
            <PrimaryButton
              label={`Pay ${formatINR(totalPremium)} via ${payMethod}`}
              variant="navy"
              loading={paying}
              onPress={handleMockPay}
            />
          </Card>
        )}

        {step === 10 && submittedApp && (
          <Card padding="lg" style={styles.confirmCard}>
            <CheckCircle2 size={46} color={colors.success} />
            <Text style={[typography.screenTitle, { color: colors.textPrimary, textAlign: 'center' }]}>
              Health Proposal Submitted
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
              Status: Application Submitted / Policy Processing (Demo only — no real policy issued)
            </Text>
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, width: '100%' }]}>
              <Pair label="Policy Application ID" value={submittedApp.id} bold />
              <Pair label="Insurer" value={submittedApp.insurer} />
              <Pair label="Coverage" value={submittedApp.coverageLabel} />
              <Pair label="Premium Paid (Demo)" value={formatINR(submittedApp.premium)} bold />
              <Pair label="Status" value="Policy Processing" />
            </View>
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

function InputField({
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

function Pair({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  const { colors } = useThemeColors();
  return (
    <View style={styles.pairRow}>
      <Text style={[typography.caption, { color: colors.textSecondary }]}>{label}</Text>
      <Text
        style={[
          bold ? typography.bodySemibold : typography.caption,
          { color: bold ? colors.deepBlue : colors.textPrimary, fontWeight: bold ? '700' : '600' },
        ]}
      >
        {value}
      </Text>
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
  planCard: { gap: spacing.sm },
  planTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  flex: { flex: 1 },
  alignRight: { alignItems: 'flex-end' },
  summaryBox: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, gap: spacing.sm },
  editTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pairRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  confirmCard: { alignItems: 'center', gap: spacing.md },
  ctaRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
});
