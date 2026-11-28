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
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { LoanApplication } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STEP_TITLES = [
  'Personal Loan Overview',
  'Loan Amount & Tenure',
  'Eligibility Check',
  'Occupation Details',
  'Simulated Digital KYC',
  'Bank Account Selection',
  'Compare Lender Offers',
  'Review Application',
  'Consents & Declaration',
  'Application Submitted',
];

const TENURES = [6, 12, 18, 24, 36, 48, 60];
const OCCUPATIONS = ['Salaried', 'Self-Employed', 'Business Owner', 'Freelancer'] as const;
type OccupationType = (typeof OCCUPATIONS)[number];

export default function PersonalLoanScreen() {
  const { step: initialStepParam } = useLocalSearchParams<{ step?: string }>();
  const { colors } = useThemeColors();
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
        title="Personal Loan"
        subtitle="Simulated Demo Journey"
        showBack
        onBackPress={goBack}
      />

      {step > 1 && (
        <StepProgressBar
          currentStep={step}
          totalSteps={10}
          stepTitle={STEP_TITLES[step - 1]}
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
                  PAYTM PERSONAL LOAN • DEMO
                </Text>
              </View>
              <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
                Personal Loans up to ₹10,00,000
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Reference rates from 11.49% p.a. • Flexible tenure 6–60 months • 100% digital mock journey.
              </Text>

              <View style={styles.heroStats}>
                <View style={styles.statCol}>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>Amount</Text>
                  <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>₹25K – ₹10L</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>Ref. Rate</Text>
                  <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>11.49% p.a.</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>Tenure</Text>
                  <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>6 – 60 Mos</Text>
                </View>
              </View>

              <View style={styles.ctaRow}>
                <PrimaryButton
                  label="Apply Now"
                  onPress={() => setStep(2)}
                  style={styles.flex}
                />
                <SecondaryButton
                  label="Check Eligibility"
                  onPress={() => setStep(3)}
                  style={styles.flex}
                />
              </View>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title="Quick EMI Estimator" subtitle="Adjust amount to preview EMI" />
              <AmountSliderControl
                label="Loan Amount"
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
                    Estimated Monthly EMI ({tenureMonths} mos)
                  </Text>
                  <Text style={[typography.currencyMedium, { color: colors.deepBlue }]}>
                    {formatINR(calc.emi)} / mo
                  </Text>
                </View>
                <PrimaryButton
                  label="Customize"
                  size="sm"
                  fullWidth={false}
                  onPress={() => setStep(2)}
                />
              </View>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title="Eligibility & Benefits" />
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                • Age 21–60 years • Min. monthly income ₹15,000 (Salaried) / ₹25,000 (Self-employed){'\n'}
                • Paperless digital KYC & multi-lender offer comparison{'\n'}
                • Partner NBFCs: Aditya Birla Capital, Hero FinCorp, Clix Capital, Credit Saison
              </Text>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title="Frequently Asked Questions" />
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
            <SectionHeader title="Select Loan Amount & Tenure" subtitle="Calculator updates live" />
            <AmountSliderControl
              label="Loan Amount"
              value={loanAmount}
              min={25000}
              max={1000000}
              step={25000}
              presets={[50000, 100000, 250000, 500000, 1000000]}
              onChange={setLoanAmount}
            />

            <Text style={[styles.fieldLabel, { color: colors.textPrimary }]}>Repayment Tenure (Months)</Text>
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
              <RowPair label="Estimated Monthly EMI" value={formatINR(calc.emi)} bold />
              <RowPair label="Reference Interest Rate" value={`${calc.rate}% p.a.`} />
              <RowPair label="Processing Fee (2%)" value={formatINR(calc.processingFee)} />
              <RowPair label="Total Repayment" value={formatINR(calc.totalRepayment)} />
            </View>

            <PrimaryButton label="Continue to Eligibility" onPress={() => setStep(3)} />
          </Card>
        )}

        {/* STEP 3: ELIGIBILITY CHECK */}
        {step === 3 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Check Your Eligibility"
              subtitle="Sample demo data only — do not enter real sensitive PAN"
            />
            <FieldInput label="Full Name" value={fullName} onChangeText={setFullName} />
            <FieldInput label="Date of Birth (DD/MM/YYYY)" value={dob} onChangeText={setDob} />
            <FieldInput label="Mobile Number (Mock)" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
            <FieldInput label="Sample PAN (Mock)" value={pan} onChangeText={(t) => setPan(t.toUpperCase())} />
            <FieldInput label="Monthly Income (₹)" value={monthlyIncome} onChangeText={setMonthlyIncome} keyboardType="numeric" />
            <FieldInput label="City" value={city} onChangeText={setCity} />
            <FieldInput label="Current Address" value={address} onChangeText={setAddress} />

            <PrimaryButton
              label="Verify Eligibility & Continue"
              onPress={() => {
                if (fullName.trim().length < 2 || Number(monthlyIncome) < 10000) {
                  showToast('Enter valid name and monthly income (≥ ₹10,000)', 'error');
                  return;
                }
                showToast('Simulated Eligibility Passed', 'success', `Eligible up to ${formatINR(loanAmount)}`);
                setStep(4);
              }}
            />
          </Card>
        )}

        {/* STEP 4: OCCUPATION DETAILS */}
        {step === 4 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Occupation Details" subtitle="Fields adapt to your employment type" />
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
                <FieldInput label="Employer Name" value={employerName} onChangeText={setEmployerName} />
                <FieldInput label="Work Experience" value={workExp} onChangeText={setWorkExp} />
                <FieldInput label="Monthly Income (₹)" value={monthlyIncome} onChangeText={setMonthlyIncome} keyboardType="numeric" />
                <FieldInput label="Salary Credit Bank" value={salaryBank} onChangeText={setSalaryBank} />
              </>
            ) : (
              <>
                <FieldInput label="Business / Practice Name" value={businessName} onChangeText={setBusinessName} />
                <FieldInput label="Business Type" value={businessType} onChangeText={setBusinessType} />
                <FieldInput label="Years in Business" value={yearsInBiz} onChangeText={setYearsInBiz} />
                <FieldInput label="Annual Income (₹)" value={annualIncome} onChangeText={setAnnualIncome} keyboardType="numeric" />
                <FieldInput label="Business Location" value={city} onChangeText={setCity} />
              </>
            )}

            <PrimaryButton label="Continue to Digital KYC" onPress={() => setStep(5)} />
          </Card>
        )}

        {/* STEP 5: SIMULATED KYC */}
        {step === 5 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Simulated Digital KYC"
              subtitle="Sample values only — no real Aadhaar or PAN verification"
            />
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label="Sample PAN" value={pan} />
              <RowPair label="Mock Aadhaar" value="XXXX-XXXX-4821 (Demo)" />
              <RowPair label="Address" value={city} />
            </View>

            <ConsentCheckbox
              checked={simulateKycFail}
              onToggle={() => setSimulateKycFail((v) => !v)}
              label="Demo: Simulate KYC Failure State"
              description="Toggle to test failure & retry handling"
            />

            {kycStatus === 'verified' && (
              <View style={[styles.statusBanner, { backgroundColor: colors.successLight }]}>
                <CheckCircle2 size={18} color={colors.success} />
                <Text style={[typography.bodySemibold, { color: colors.success }]}>
                  Simulated PAN, Identity & Address Verified
                </Text>
              </View>
            )}

            {kycStatus === 'failed' && (
              <View style={[styles.statusBanner, { backgroundColor: colors.errorLight }]}>
                <XCircle size={18} color={colors.error} />
                <Text style={[typography.bodySemibold, { color: colors.error }]}>
                  Mock KYC Check Failed — uncheck failure toggle and retry
                </Text>
              </View>
            )}

            {kycStatus !== 'verified' ? (
              <PrimaryButton
                label={kycStatus === 'failed' ? 'Retry Simulated KYC' : 'Run Simulated KYC'}
                loading={kycStatus === 'verifying'}
                onPress={handleRunKyc}
              />
            ) : (
              <PrimaryButton label="Continue to Bank Account" onPress={() => setStep(6)} />
            )}
          </Card>
        )}

        {/* STEP 6: BANK ACCOUNT SELECTION */}
        {step === 6 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Disbursal Bank Account" subtitle="Masked demo accounts only" />
            <BankAccountPicker
              selectedBankId={selectedBankId}
              onSelect={(b) => {
                setSelectedBankId(b.id);
                setAddingNewBank(false);
              }}
              title="Select Existing Linked Bank"
            />

            <SecondaryButton
              label={addingNewBank ? 'Use Existing Bank Instead' : '+ Add New Mock Bank Account'}
              size="sm"
              onPress={() => setAddingNewBank((v) => !v)}
            />

            {addingNewBank && (
              <View style={styles.newBankBox}>
                <FieldInput
                  label="Mock Account Number (9–18 digits)"
                  value={newAccNo}
                  onChangeText={(t) => {
                    setNewAccNo(t.replace(/\D/g, '').slice(0, 16));
                    setNewBankVerified(false);
                  }}
                  keyboardType="numeric"
                />
                <FieldInput
                  label="IFSC Code (e.g. HDFC0000240)"
                  value={newIfsc}
                  onChangeText={(t) => {
                    setNewIfsc(t.toUpperCase().slice(0, 11));
                    setNewBankVerified(false);
                  }}
                />
                <SecondaryButton
                  label={newBankVerified ? '✓ Mock Account Verified' : 'Verify Mock Account'}
                  size="sm"
                  onPress={() => {
                    if (newAccNo.length < 9 || newIfsc.length !== 11) {
                      showToast('Enter valid mock account number and 11-char IFSC', 'error');
                      return;
                    }
                    setNewBankVerified(true);
                    showToast('Mock bank account verified', 'success');
                  }}
                />
              </View>
            )}

            <PrimaryButton label="View Lender Offers" onPress={() => setStep(7)} />
          </Card>
        )}

        {/* STEP 7: MULTI-LENDER OFFERS */}
        {step === 7 && (
          <View style={styles.card}>
            <SectionHeader
              title="Compare Mock Lender Offers"
              subtitle={`For ${formatINR(loanAmount)} • ${tenureMonths} months`}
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
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>Interest</Text>
                      <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                        {offer.interestRate}% p.a.
                      </Text>
                    </View>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>Fee</Text>
                      <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                        {formatINR(fee)}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}

            <PrimaryButton
              label={`Select ${selectedOffer.lenderName}`}
              onPress={() => setStep(8)}
            />
          </View>
        )}

        {/* STEP 8: REVIEW APPLICATION */}
        {step === 8 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Review Application" subtitle="Tap Edit to modify any section" />
            <ReviewSection title="Applicant" onEdit={() => setStep(3)}>
              <RowPair label="Name" value={fullName} />
              <RowPair label="Occupation" value={occupation} />
              <RowPair label="City" value={city} />
            </ReviewSection>

            <ReviewSection title="Loan & Lender" onEdit={() => setStep(7)}>
              <RowPair label="Lender" value={selectedOffer.lenderName} />
              <RowPair label="Loan Amount" value={formatINR(loanAmount)} bold />
              <RowPair label="Tenure" value={`${tenureMonths} Months`} />
              <RowPair label="Interest Rate" value={`${calc.rate}% p.a.`} />
              <RowPair label="Monthly EMI" value={formatINR(calc.emi)} bold />
              <RowPair label="Processing Fee" value={formatINR(calc.processingFee)} />
            </ReviewSection>

            <ReviewSection title="Bank Account" onEdit={() => setStep(6)}>
              <RowPair label="Disbursal A/c" value={bankSummary} />
            </ReviewSection>

            <PrimaryButton label="Proceed to Consent" onPress={() => setStep(9)} />
          </Card>
        )}

        {/* STEP 9: CONSENTS */}
        {step === 9 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Required Consents (Demo)"
              subtitle="All 4 checkboxes must be accepted to submit"
            />
            <ConsentCheckbox
              checked={cTerms}
              onToggle={() => setCTerms((v) => !v)}
              label="Terms and Conditions"
              description="I acknowledge this is a simulated hackathon personal loan demo."
            />
            <ConsentCheckbox
              checked={cPrivacy}
              onToggle={() => setCPrivacy((v) => !v)}
              label="Privacy Consent"
              description="Demo data remains stored locally in AsyncStorage on this device."
            />
            <ConsentCheckbox
              checked={cCredit}
              onToggle={() => setCCredit((v) => !v)}
              label="Simulated Credit Assessment Consent"
              description="Authorize mock eligibility calculation (no real bureau pull)."
            />
            <ConsentCheckbox
              checked={cApp}
              onToggle={() => setCApp((v) => !v)}
              label="Loan Application Submission Consent"
              description="Submit this mock application to view the tracking dashboard."
            />

            <PrimaryButton
              label="Submit Demo Application"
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
              Application Submitted
            </Text>
            <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
              Status: Submitted / Under Review (Simulated Demo — no real loan approval or disbursal)
            </Text>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border, width: '100%' }]}>
              <RowPair label="Application ID" value={submittedApp.id} bold />
              <RowPair label="Date" value={submittedApp.submittedDate} />
              <RowPair label="Selected Lender" value={submittedApp.lenderName} />
              <RowPair label="Requested Amount" value={formatINR(submittedApp.amount)} bold />
              <RowPair label="Status" value="Submitted / Under Review" />
              <RowPair label="Estimated Next Step" value="Mock lender review (Demo)" />
            </View>

            <View style={styles.ctaRow}>
              <PrimaryButton
                label="Track Application"
                onPress={() => router.replace('/loans/status')}
                style={styles.flex}
              />
              <SecondaryButton
                label="Back to Loans"
                onPress={() => router.replace('/loans')}
                style={styles.flex}
              />
            </View>
          </Card>
        )}

        <View style={styles.trust}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            Simulated Paytm Personal Loan Prototype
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
