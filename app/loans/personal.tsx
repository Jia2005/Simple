import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  BadgeIndianRupee,
  CheckCircle2,
  Edit3,
  ShieldCheck,
  XCircle,
} from 'lucide-react-native';
import {
  ActionButton,
  AmountSliderControl,
  AppHeader,
  BankAccountPicker,
  Card,
  ConsentCheckbox,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  StepProgressBar,
} from '@/components';
import {
  calculateMonthlyEmi,
  PERSONAL_LOAN_FAQS,
  PERSONAL_LOAN_OFFERS,
  type MockLoanOffer,
} from '@/data/financialJourneys';
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { LoanApplication } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STEP_TITLE_KEYS = [
  'loans.personalLoan',
  'loans.loanAmount',
  'loans.checkEligibility',
  'loans.occupationDetails',
  'loans.kyc',
  'loans.bankSelection',
  'loans.loanOffers',
  'loans.reviewApplication',
  'loans.consent',
  'loans.applicationSubmitted',
];

const TENURES = [6, 12, 18, 24, 36, 48, 60];
const OCCUPATIONS = ['Salaried', 'Self-Employed', 'Business Owner', 'Freelancer'] as const;
type OccupationType = (typeof OCCUPATIONS)[number];

export default function PersonalLoanScreen() {
  const { step: initialStepParam } = useLocalSearchParams<{ step?: string }>();
  const { colors } = useThemeColors();
  const { t } = useTranslation();
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const submitLoanApplication = useAppStore((s) => s.submitLoanApplication);
  const showToast = useAppStore((s) => s.showToast);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [step, setStep] = useState(
    initialStepParam === '1' ? 2 : 1
  );

  // Step 2: Amount & Tenure
  const [loanAmount, setLoanAmount] = useState(250000);
  const [tenureMonths, setTenureMonths] = useState(24);

  // Step 3: Eligibility
  const [fullName, setFullName] = useState(user.name);
  const [dob, setDob] = useState('14/06/1995');
  const [mobile, setMobile] = useState('9820456129');
  const [pan, setPan] = useState('ABCDE1234F');
  const [monthlyIncome, setMonthlyIncome] = useState('75000');
  const [city, setCity] = useState('Mumbai');
  const [address, setAddress] = useState('402 Sea Breeze, Bandra West, Mumbai');

  // Step 4: Occupation
  const [occupation, setOccupation] = useState<OccupationType>('Salaried');
  const [employerName, setEmployerName] = useState('Acme FinTech Pvt Ltd');
  const [workExp, setWorkExp] = useState('4 Years');
  const [salaryBank, setSalaryBank] = useState('HDFC Bank');
  const [businessName, setBusinessName] = useState('Kadam Digital Services');
  const [businessType, setBusinessType] = useState('Proprietorship');
  const [yearsInBiz, setYearsInBiz] = useState('5 Years');
  const [annualIncome, setAnnualIncome] = useState('900000');

  // Step 5: KYC
  const [kycStatus, setKycStatus] = useState<'idle' | 'verifying' | 'verified' | 'failed'>('idle');
  const [simulateKycFail, setSimulateKycFail] = useState(false);

  // Step 6: Bank Selection
  const [selectedBankId, setSelectedBankId] = useState(primaryBank.id);
  const [addingNewBank, setAddingNewBank] = useState(false);
  const [newAccNo, setNewAccNo] = useState('');
  const [newIfsc, setNewIfsc] = useState('');
  const [newBankVerified, setNewBankVerified] = useState(false);

  // Step 7: Offer
  const [selectedOffer, setSelectedOffer] = useState<MockLoanOffer>(PERSONAL_LOAN_OFFERS[0]);

  // Step 9: Consents
  const [cTerms, setCTerms] = useState(false);
  const [cPrivacy, setCPrivacy] = useState(false);
  const [cCredit, setCCredit] = useState(false);
  const [cApp, setCApp] = useState(false);

  // Step 10: Submitted record
  const [submittedApp, setSubmittedApp] = useState<LoanApplication | null>(null);

  const selectedBank = banks.find((b) => b.id === selectedBankId) ?? primaryBank;

  const calc = useMemo(() => {
    const rate = selectedOffer.interestRate;
    const emi = calculateMonthlyEmi(loanAmount, rate, tenureMonths);
    const totalRepayment = emi * tenureMonths;
    const processingFee = Math.round((loanAmount * selectedOffer.processingFeePercent) / 100);
    return { rate, emi, totalRepayment, processingFee };
  }, [loanAmount, tenureMonths, selectedOffer]);

  const bankSummary =
    addingNewBank && newBankVerified && newAccNo.length >= 9
      ? `Custom Bank •••• ${newAccNo.slice(-4)} (${newIfsc.toUpperCase()})`
      : `${selectedBank.bankName} ${selectedBank.maskedNumber}`;

  const goBack = () => {
    if (step > 1 && step < 10) {
      setStep((s) => s - 1);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/loans');
    }
  };

  const handleRunKyc = () => {
    setKycStatus('verifying');
    setTimeout(() => {
      if (simulateKycFail) {
        haptics.error();
        setKycStatus('failed');
      } else {
        haptics.success();
        setKycStatus('verified');
        showToast('Simulated KYC Verified', 'success', 'Mock PAN & Aadhaar matched');
      }
    }, 900);
  };

  const handleSubmit = () => {
    if (!(cTerms && cPrivacy && cCredit && cApp)) {
      haptics.error();
      showToast('Please accept all required consents', 'error');
      return;
    }
    haptics.success();
    const record = submitLoanApplication({
      type: 'personal',
      lenderName: selectedOffer.lenderName,
      amount: loanAmount,
      tenureMonths,
      interestRate: calc.rate,
      emiOrInstallment: calc.emi,
      installmentLabel: `${formatINR(calc.emi)}/month`,
      processingFee: calc.processingFee,
      status: 'Submitted',
      applicantName: fullName.trim() || user.name,
      bankSummary,
    });
    setSubmittedApp(record);
    setStep(10);
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF" keyboardAvoiding>
      <AppHeader
        title={t('loans.personalLoan')}
        subtitle={t('common.demoJourney')}
        showBack
        onBackPress={goBack}
      />

      {step > 1 && (
        <StepProgressBar
          currentStep={step}
          totalSteps={10}
          stepTitle={t(STEP_TITLE_KEYS[step - 1])}
        />
      )}

      <ScrollView
        style={[styles.scroll, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* STEP 1: LANDING */}
        {step === 1 && (
          <>
            <Card variant="tinted" padding="lg" style={styles.card}>
              <View style={styles.heroBadge}>
                <BadgeIndianRupee size={14} color={colors.deepBlue} />
                <Text style={[styles.heroBadgeText, { color: colors.deepBlue }]}>
                  {t('loans.personalLoanBadge')}
                </Text>
              </View>
              <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
                {t('loans.personalLoanHeroTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('loans.personalLoanHeroSub')}
              </Text>

              <View style={styles.heroStats}>
                <View style={styles.statCol}>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>{t('loans.loanAmount')}</Text>
                  <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>₹25K – ₹10L</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>{t('loans.interestRate')}</Text>
                  <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>11.49% p.a.</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>{t('loans.tenure')}</Text>
                  <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>6 – 60 {t('loans.months')}</Text>
                </View>
              </View>

              <View style={styles.ctaRow}>
                <PrimaryButton
                  label={t('loans.applyNow')}
                  onPress={() => setStep(2)}
                  style={styles.flex}
                />
                <SecondaryButton
                  label={t('loans.checkEligibility')}
                  onPress={() => setStep(3)}
                  style={styles.flex}
                />
              </View>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title={t('loans.loanCalculator')} subtitle={t('loans.adjustAmountSub')} />
              <AmountSliderControl
                label={t('loans.loanAmount')}
                value={loanAmount}
                min={25000}
                max={1000000}
                step={25000}
                presets={[50000, 150000, 300000, 500000]}
                onChange={setLoanAmount}
              />
              <View style={[styles.emiBox, { backgroundColor: colors.surfaceSubtle }]}>
                <View>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {t('loans.monthlyEmi')} ({tenureMonths} {t('loans.months')})
                  </Text>
                  <Text style={[typography.currencyMedium, { color: colors.deepBlue }]}>
                    {formatINR(calc.emi)} / {t('loans.moShort')}
                  </Text>
                </View>
                <PrimaryButton
                  label={t('loans.customize')}
                  size="sm"
                  fullWidth={false}
                  onPress={() => setStep(2)}
                />
              </View>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title={t('loans.eligibilityBenefits')} />
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                • Age 21–60 • ₹15,000+ ({t('loans.salaried')}) / ₹25,000+ ({t('loans.selfEmployed')}){'\n'}
                • {t('loans.kyc')} & {t('loans.offerComparison')}{'\n'}
                • Aditya Birla Capital, Hero FinCorp, Clix Capital, Credit Saison
              </Text>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title={t('loans.faqs')} />
              {PERSONAL_LOAN_FAQS.map((f) => (
                <View key={f.q} style={styles.faqBlock}>
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>{f.q}</Text>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>{f.a}</Text>
                </View>
              ))}
            </Card>
          </>
        )}

        {/* STEP 2: AMOUNT & TENURE */}
        {step === 2 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.loanAmount')} subtitle={t('loans.loanCalculator')} />
            <AmountSliderControl
              label={t('loans.loanAmount')}
              value={loanAmount}
              min={25000}
              max={1000000}
              step={25000}
              presets={[50000, 100000, 250000, 500000, 1000000]}
              onChange={setLoanAmount}
            />

            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>{t('loans.tenure')} ({t('loans.months')})</Text>
            <View style={styles.chipRow}>
              {TENURES.map((m) => (
                <ActionButton
                  key={m}
                  label={`${m}m`}
                  icon={<BadgeIndianRupee size={12} color={tenureMonths === m ? '#FFFFFF' : colors.deepBlue} />}
                  active={tenureMonths === m}
                  onPress={() => setTenureMonths(m)}
                />
              ))}
            </View>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label={t('loans.monthlyEmi')} value={formatINR(calc.emi)} bold />
              <RowPair label={t('loans.interestRate')} value={`${calc.rate}% p.a.`} />
              <RowPair label={t('loans.processingFee')} value={formatINR(calc.processingFee)} />
              <RowPair label={t('loans.totalRepayment')} value={formatINR(calc.totalRepayment)} />
            </View>

            <PrimaryButton label={t('common.continue')} onPress={() => setStep(3)} />
          </Card>
        )}

        {/* STEP 3: ELIGIBILITY CHECK */}
        {step === 3 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title={t('loans.checkEligibility')}
              subtitle={t('common.demoDisclaimer')}
            />
            <FieldInput label={t('loans.fullName')} value={fullName} onChangeText={setFullName} />
            <FieldInput label={t('loans.dob')} value={dob} onChangeText={setDob} />
            <FieldInput label={t('loans.mobileNumber')} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
            <FieldInput label={t('loans.pan')} value={pan} onChangeText={(v) => setPan(v.toUpperCase())} />
            <FieldInput label={t('loans.monthlyIncome')} value={monthlyIncome} onChangeText={setMonthlyIncome} keyboardType="numeric" />
            <FieldInput label={t('loans.city')} value={city} onChangeText={setCity} />
            <FieldInput label={t('loans.address')} value={address} onChangeText={setAddress} />

            <PrimaryButton
              label={t('common.continue')}
              onPress={() => {
                if (fullName.trim().length < 2 || Number(monthlyIncome) < 10000) {
                  showToast(t('validation.enterValidIncome'), 'error');
                  return;
                }
                showToast(t('loans.eligibilityPassed'), 'success', formatINR(loanAmount));
                setStep(4);
              }}
            />
          </Card>
        )}

        {/* STEP 4: OCCUPATION DETAILS */}
        {step === 4 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.occupationDetails')} subtitle={t('loans.employmentType')} />
            <View style={styles.chipRow}>
              {OCCUPATIONS.map((occ) => (
                <ActionButton
                  key={occ}
                  label={occ}
                  icon={<BadgeIndianRupee size={12} color={occupation === occ ? '#FFFFFF' : colors.deepBlue} />}
                  active={occupation === occ}
                  onPress={() => setOccupation(occ)}
                />
              ))}
            </View>

            {occupation === 'Salaried' ? (
              <>
                <FieldInput label={t('loans.employerName')} value={employerName} onChangeText={setEmployerName} />
                <FieldInput label={t('loans.workExperience')} value={workExp} onChangeText={setWorkExp} />
                <FieldInput label={t('loans.monthlyIncome')} value={monthlyIncome} onChangeText={setMonthlyIncome} keyboardType="numeric" />
                <FieldInput label={t('loans.salaryBank')} value={salaryBank} onChangeText={setSalaryBank} />
              </>
            ) : (
              <>
                <FieldInput label={t('loans.businessName')} value={businessName} onChangeText={setBusinessName} />
                <FieldInput label={t('loans.businessType')} value={businessType} onChangeText={setBusinessType} />
                <FieldInput label={t('loans.yearsInBusiness')} value={yearsInBiz} onChangeText={setYearsInBiz} />
                <FieldInput label={t('loans.annualTurnover')} value={annualIncome} onChangeText={setAnnualIncome} keyboardType="numeric" />
                <FieldInput label={t('loans.city')} value={city} onChangeText={setCity} />
              </>
            )}

            <PrimaryButton label={t('common.continue')} onPress={() => setStep(5)} />
          </Card>
        )}

        {/* STEP 5: SIMULATED KYC */}
        {step === 5 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title={t('loans.kyc')}
              subtitle={t('common.demoDisclaimer')}
            />
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label={t('loans.pan')} value={pan} />
              <RowPair label="Aadhaar (Demo)" value="XXXX-XXXX-4821" />
              <RowPair label={t('loans.address')} value={city} />
            </View>

            <ConsentCheckbox
              checked={simulateKycFail}
              onToggle={() => setSimulateKycFail((v) => !v)}
              label={t('loans.simulateKycFail')}
            />

            {kycStatus === 'verified' && (
              <View style={[styles.statusBanner, { backgroundColor: colors.successLight }]}>
                <CheckCircle2 size={18} color={colors.success} />
                <Text style={[typography.bodySemibold, { color: colors.success }]}>
                  {t('loans.kycVerified')}
                </Text>
              </View>
            )}

            {kycStatus === 'failed' && (
              <View style={[styles.statusBanner, { backgroundColor: colors.errorLight }]}>
                <XCircle size={18} color={colors.error} />
                <Text style={[typography.bodySemibold, { color: colors.error }]}>
                  {t('loans.kycFailed')}
                </Text>
              </View>
            )}

            {kycStatus !== 'verified' ? (
              <PrimaryButton
                label={kycStatus === 'failed' ? t('common.retry') : t('loans.verifyKyc')}
                loading={kycStatus === 'verifying'}
                onPress={handleRunKyc}
              />
            ) : (
              <PrimaryButton label={t('common.continue')} onPress={() => setStep(6)} />
            )}
          </Card>
        )}

        {/* STEP 6: BANK ACCOUNT SELECTION */}
        {step === 6 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.bankSelection')} subtitle={t('common.demoDisclaimer')} />
            <BankAccountPicker
              selectedBankId={selectedBankId}
              onSelect={(b) => {
                setSelectedBankId(b.id);
                setAddingNewBank(false);
              }}
              title={t('loans.bankSelection')}
            />

            <SecondaryButton
              label={addingNewBank ? t('common.cancel') : `+ ${t('transfer.addBeneficiary')}`}
              size="sm"
              onPress={() => setAddingNewBank((v) => !v)}
            />

            {addingNewBank && (
              <View style={styles.newBankBox}>
                <FieldInput
                  label={t('transfer.accountNumber')}
                  value={newAccNo}
                  onChangeText={(v) => {
                    setNewAccNo(v.replace(/\D/g, '').slice(0, 16));
                    setNewBankVerified(false);
                  }}
                  keyboardType="numeric"
                />
                <FieldInput
                  label={t('transfer.ifscCode')}
                  value={newIfsc}
                  onChangeText={(v) => {
                    setNewIfsc(v.toUpperCase().slice(0, 11));
                    setNewBankVerified(false);
                  }}
                />
                <SecondaryButton
                  label={newBankVerified ? `✓ ${t('common.verified')}` : t('transfer.verifyBank')}
                  size="sm"
                  onPress={() => {
                    if (newAccNo.length < 9 || newIfsc.length !== 11) {
                      showToast(t('validation.invalidAccountIfsc'), 'error');
                      return;
                    }
                    setNewBankVerified(true);
                    showToast(t('transfer.bankVerified'), 'success');
                  }}
                />
              </View>
            )}

            <PrimaryButton label={t('loans.loanOffers')} onPress={() => setStep(7)} />
          </Card>
        )}

        {/* STEP 7: MULTI-LENDER OFFERS */}
        {step === 7 && (
          <View style={styles.card}>
            <SectionHeader
              title={t('loans.offerComparison')}
              subtitle={`${formatINR(loanAmount)} • ${tenureMonths} ${t('loans.months')}`}
            />
            {PERSONAL_LOAN_OFFERS.map((offer) => {
              const active = selectedOffer.id === offer.id;
              const emi = calculateMonthlyEmi(loanAmount, offer.interestRate, tenureMonths);
              const fee = Math.round((loanAmount * offer.processingFeePercent) / 100);
              return (
                <Pressable
                  key={offer.id}
                  onPress={() => {
                    haptics.selection();
                    setSelectedOffer(offer);
                  }}
                  style={[
                    styles.offerCard,
                    {
                      backgroundColor: active ? colors.surfaceSubtle : colors.white,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View style={styles.offerTop}>
                    <View style={styles.flex}>
                      <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>
                        {offer.lenderName}
                      </Text>
                      <Text style={[typography.metadata, { color: colors.primary, fontWeight: '700' }]}>
                        {offer.tag} • {offer.disbursalEta}
                      </Text>
                    </View>
                    {active && <CheckCircle2 size={20} color={colors.primary} />}
                  </View>

                  <View style={styles.offerMetrics}>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>EMI</Text>
                      <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                        {formatINR(emi)}/mo
                      </Text>
                    </View>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>{t('loans.interestRate')}</Text>
                      <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                        {offer.interestRate}% p.a.
                      </Text>
                    </View>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>{t('loans.processingFee')}</Text>
                      <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                        {formatINR(fee)}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}

            <PrimaryButton
              label={`${t('common.continue')} — ${selectedOffer.lenderName}`}
              onPress={() => setStep(8)}
            />
          </View>
        )}

        {/* STEP 8: REVIEW APPLICATION */}
        {step === 8 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.reviewApplication')} subtitle={t('loans.editSectionHint')} />
            <ReviewSection title={t('loans.personalDetails')} onEdit={() => setStep(3)}>
              <RowPair label={t('loans.fullName')} value={fullName} />
              <RowPair label={t('loans.employmentType')} value={occupation} />
              <RowPair label={t('loans.city')} value={city} />
            </ReviewSection>

            <ReviewSection title={t('loans.loanOffers')} onEdit={() => setStep(7)}>
              <RowPair label={t('loans.selectedLender')} value={selectedOffer.lenderName} />
              <RowPair label={t('loans.loanAmount')} value={formatINR(loanAmount)} bold />
              <RowPair label={t('loans.tenure')} value={`${tenureMonths} ${t('loans.months')}`} />
              <RowPair label={t('loans.interestRate')} value={`${calc.rate}% p.a.`} />
              <RowPair label={t('loans.monthlyEmi')} value={formatINR(calc.emi)} bold />
              <RowPair label={t('loans.processingFee')} value={formatINR(calc.processingFee)} />
            </ReviewSection>

            <ReviewSection title={t('loans.bankSelection')} onEdit={() => setStep(6)}>
              <RowPair label={t('loans.bankSelection')} value={bankSummary} />
            </ReviewSection>

            <PrimaryButton label={t('common.continue')} onPress={() => setStep(9)} />
          </Card>
        )}

        {/* STEP 9: CONSENTS */}
        {step === 9 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title={t('loans.consent')}
              subtitle={t('loans.acceptAllConsents')}
            />
            <ConsentCheckbox
              checked={cTerms}
              onToggle={() => setCTerms((v) => !v)}
              label={t('loans.consentTerms')}
            />
            <ConsentCheckbox
              checked={cPrivacy}
              onToggle={() => setCPrivacy((v) => !v)}
              label={t('loans.consentPrivacy')}
            />
            <ConsentCheckbox
              checked={cCredit}
              onToggle={() => setCCredit((v) => !v)}
              label={t('loans.consentCredit')}
            />
            <ConsentCheckbox
              checked={cApp}
              onToggle={() => setCApp((v) => !v)}
              label={t('loans.consentSubmit')}
            />

            <PrimaryButton
              label={t('loans.submitApplication')}
              variant="navy"
              disabled={!(cTerms && cPrivacy && cCredit && cApp)}
              onPress={handleSubmit}
            />
          </Card>
        )}

        {/* STEP 10: SUBMITTED */}
        {step === 10 && submittedApp && (
          <Card padding="lg" style={styles.submittedCard}>
            <View style={[styles.successCircle, { backgroundColor: colors.successLight }]}>
              <CheckCircle2 size={44} color={colors.success} />
            </View>
            <Text style={[typography.screenTitle, { color: colors.textPrimary, textAlign: 'center' }]}>
              {t('loans.applicationSubmitted')}
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
              {t('common.demoDisclaimer')}
            </Text>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, width: '100%' }]}>
              <RowPair label={t('loans.applicationId')} value={submittedApp.id} bold />
              <RowPair label={t('loans.submitted')} value={submittedApp.submittedDate} />
              <RowPair label={t('loans.selectedLender')} value={submittedApp.lenderName} />
              <RowPair label={t('loans.requested')} value={formatINR(submittedApp.amount)} bold />
              <RowPair label={t('loans.applicationStatus')} value={submittedApp.status} />
            </View>

            <View style={styles.ctaRow}>
              <PrimaryButton
                label={t('loans.trackApplication')}
                onPress={() => router.replace('/loans/status')}
                style={styles.flex}
              />
              <SecondaryButton
                label={t('nav.loans')}
                onPress={() => router.replace('/loans')}
                style={styles.flex}
              />
            </View>
          </Card>
        )}

        <View style={styles.trust}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            {t('common.demoDisclaimer')}
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

function FieldInput({
  label,
  value,
  onChangeText,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  keyboardType?: 'default' | 'numeric' | 'phone-pad';
}) {
  const { colors } = useThemeColors();
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        style={[
          styles.input,
          {
            backgroundColor: colors.white,
            borderColor: colors.borderStrong,
            color: colors.textPrimary,
          },
        ]}
      />
    </View>
  );
}

function RowPair({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  const { colors } = useThemeColors();
  return (
    <View style={styles.pairRow}>
      <Text style={[typography.caption, { color: colors.textSecondary }]}>{label}</Text>
      <Text
        style={[
          bold ? typography.bodySemibold : typography.caption,
          { color: bold ? colors.deepBlue : colors.textPrimary, fontWeight: bold ? '700' : '600' },
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

function ReviewSection({
  title,
  onEdit,
  children,
}: {
  title: string;
  onEdit: () => void;
  children: React.ReactNode;
}) {
  const { colors } = useThemeColors();
  return (
    <View style={[styles.reviewBox, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
      <View style={styles.reviewHeader}>
        <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>{title}</Text>
        <Pressable onPress={onEdit} style={styles.editLink}>
          <Edit3 size={13} color={colors.primary} />
          <Text style={[typography.metadata, { color: colors.primary, fontWeight: '700' }]}>Edit</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, gap: spacing.md },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroBadgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  heroStats: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  statCol: { gap: 2 },
  ctaRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
  flex: { flex: 1 },
  emiBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
  },
  faqBlock: { gap: 3, marginBottom: spacing.xs },
  fieldWrap: { gap: 5 },
  fieldLabel: { ...typography.caption, fontWeight: '700' },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },
  pairRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  newBankBox: { gap: spacing.sm, marginTop: spacing.xs },
  offerCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    gap: spacing.md,
  },
  offerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  offerMetrics: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewBox: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, gap: 6 },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  editLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  submittedCard: { alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  successCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
  },
});
