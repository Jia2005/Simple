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
  Briefcase,
  CheckCircle2,
  Edit3,
  FileText,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Upload,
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
  BUSINESS_CATEGORIES,
  MERCHANT_LOAN_OFFERS,
  MERCHANT_TIMELINE_STEPS,
  type MockLoanOffer,
} from '@/data/financialJourneys';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { LoanApplication } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STEP_TITLES = [
  'Merchant Business Loan',
  'Loan Amount & Repayment',
  'Personal Details',
  'Business Details',
  'Paytm Merchant Profile',
  'Bank Statement Upload',
  'Merchant KYC & CKYC',
  'Merchant Loan Offers',
  'Review Application',
  'Consent & Submission',
  'Merchant Loan Status',
];

const TENURE_DAYS = [180, 270, 365, 540];

export default function MerchantLoanScreen() {
  const { step: initialStepParam } = useLocalSearchParams<{ step?: string }>();
  const { colors } = useThemeColors();
  const user = useAppStore((s) => s.user);
  const banks = useAppStore((s) => s.banks);
  const submitLoanApplication = useAppStore((s) => s.submitLoanApplication);
  const showToast = useAppStore((s) => s.showToast);

  const primaryBank = banks.find((b) => b.isPrimary) ?? banks[0];

  const [step, setStep] = useState(initialStepParam === '1' ? 2 : 1);

  // Step 2: Amount & Tenure
  const [amount, setAmount] = useState(300000);
  const [tenureDays, setTenureDays] = useState(365);

  // Step 3: Personal
  const [fullName, setFullName] = useState(user.name);
  const [mobile, setMobile] = useState('9820456129');
  const [pan, setPan] = useState('ABCDE1234F');
  const [dob, setDob] = useState('14/06/1995');
  const [email, setEmail] = useState(user.email);
  const [address, setAddress] = useState('Shop 14, Linking Road, Bandra West');
  const [pinCode, setPinCode] = useState('400050');

  // Step 4: Business
  const [bizName, setBizName] = useState('Kadam Supermart & Electronics');
  const [bizCategory, setBizCategory] = useState<string>('Retail');
  const [bizType, setBizType] = useState('Sole Proprietorship');
  const [shopType, setShopType] = useState('Owned Shop / Showroom');
  const [bizAddress, setBizAddress] = useState('Linking Road, Bandra West, Mumbai');
  const [yearsInBiz, setYearsInBiz] = useState('4 Years');
  const [monthlyTurnover, setMonthlyTurnover] = useState('420000');
  const [annualTurnover, setAnnualTurnover] = useState('5040000');
  const [avgMonthlySales, setAvgMonthlySales] = useState('345000');
  const [employees, setEmployees] = useState('6');

  // Step 6: Bank Statement
  const [statementBankId, setStatementBankId] = useState(primaryBank.id);
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'uploaded'>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFileName, setUploadedFileName] = useState('');

  // Step 7: Merchant KYC
  const [ckycConsent, setCkycConsent] = useState(false);
  const [kycVerified, setKycVerified] = useState(false);

  // Step 8: Offer
  const [selectedOffer, setSelectedOffer] = useState<MockLoanOffer>(MERCHANT_LOAN_OFFERS[0]);

  // Step 10: Consents
  const [cTerms, setCTerms] = useState(false);
  const [cRepay, setCRepay] = useState(false);
  const [cPrivacy, setCPrivacy] = useState(false);
  const [cLender, setCLender] = useState(false);

  // Step 11: Submitted
  const [submittedApp, setSubmittedApp] = useState<LoanApplication | null>(null);

  const statementBank = banks.find((b) => b.id === statementBankId) ?? primaryBank;

  const calc = useMemo(() => {
    const years = tenureDays / 365;
    const interest = Math.round(amount * (selectedOffer.interestRate / 100) * years);
    const processingFee = Math.round((amount * selectedOffer.processingFeePercent) / 100);
    const expectedDisbursal = amount - processingFee;
    const totalPayable = amount + interest;
    const dailyInstallment = Math.round(totalPayable / tenureDays);
    const weeklyInstallment = dailyInstallment * 7;
    const monthlyInstallment = Math.round(totalPayable / Math.max(1, Math.round(tenureDays / 30)));
    return {
      interest,
      processingFee,
      expectedDisbursal,
      totalPayable,
      dailyInstallment,
      weeklyInstallment,
      monthlyInstallment,
    };
  }, [amount, tenureDays, selectedOffer]);

  const handleSimulateUpload = () => {
    setUploadState('uploading');
    setUploadProgress(35);
    setTimeout(() => setUploadProgress(75), 350);
    setTimeout(() => {
      haptics.success();
      setUploadProgress(100);
      setUploadState('uploaded');
      setUploadedFileName(`${statementBank.bankName.replace(/\s+/g, '_')}_6M_Statement_Demo.pdf`);
      showToast('Mock bank statement uploaded', 'success');
    }, 850);
  };

  const handleSubmit = () => {
    if (!(cTerms && cRepay && cPrivacy && cLender)) {
      haptics.error();
      showToast('Please accept all 4 required consents', 'error');
      return;
    }
    haptics.success();
    const record = submitLoanApplication({
      type: 'merchant',
      lenderName: selectedOffer.lenderName,
      amount,
      tenureMonths: Math.round(tenureDays / 30),
      interestRate: selectedOffer.interestRate,
      emiOrInstallment: calc.dailyInstallment,
      installmentLabel: `${formatINR(calc.dailyInstallment)}/day`,
      processingFee: calc.processingFee,
      status: 'Submitted',
      applicantName: fullName,
      businessName: bizName,
      bankSummary: `${statementBank.bankName} ${statementBank.maskedNumber}`,
    });
    setSubmittedApp(record);
    setStep(11);
  };

  const goBack = () => {
    if (step > 1 && step < 11) {
      setStep((s) => s - 1);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/loans');
    }
  };

  return (
    <ScreenContainer edges={['top', 'left', 'right', 'bottom']} backgroundColor="#FFFFFF" keyboardAvoiding>
      <AppHeader
        title="Merchant Business Loan"
        subtitle="Paytm for Business • Demo"
        showBack
        onBackPress={goBack}
      />

      {step > 1 && (
        <StepProgressBar
          currentStep={step}
          totalSteps={11}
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
              <View style={styles.badgeRow}>
                <Briefcase size={14} color={colors.deepBlue} />
                <Text style={[styles.badgeText, { color: colors.deepBlue }]}>
                  WORKING CAPITAL FOR MERCHANTS
                </Text>
              </View>
              <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
                Grow Your Business with Loans up to ₹10 Lakh
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                Easy daily EDI auto-repayment from Paytm QR settlements • Zero collateral • 100% digital demo.
              </Text>

              <View style={styles.ctaRow}>
                <PrimaryButton label="Apply Now" onPress={() => setStep(2)} style={styles.flex} />
                <SecondaryButton label="Check Eligibility" onPress={() => setStep(3)} style={styles.flex} />
              </View>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title="Working Capital Use Cases" />
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                • Stock festive inventory & bulk wholesale purchases{'\n'}
                • Renovate store, add POS / Soundbox counters{'\n'}
                • Manage vendor invoices & seasonal cash flow{'\n'}
                • Flexible Daily ({formatINR(calc.dailyInstallment)}/day), Weekly, or Monthly repayment
              </Text>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title="Eligibility & Required Documents (Demo)" />
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                • Active Paytm QR Merchant with regular monthly settlements{'\n'}
                • Business vintage of 6+ months{'\n'}
                • Sample PAN, Aadhaar KYC & 6-month Bank Statement PDF (simulated)
              </Text>
            </Card>
          </>
        )}

        {/* STEP 2: LOAN AMOUNT */}
        {step === 2 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Select Business Loan Amount" subtitle="Live daily & monthly repayment preview" />
            <AmountSliderControl
              label="Requested Amount"
              value={amount}
              min={50000}
              max={1000000}
              step={25000}
              presets={[100000, 300000, 500000, 1000000]}
              onChange={setAmount}
            />

            <Text style={[styles.label, { color: colors.textPrimary }]}>Repayment Tenure (Days)</Text>
            <View style={styles.chipRow}>
              {TENURE_DAYS.map((d) => (
                <ActionButton
                  key={d}
                  label={`${d} Days`}
                  icon={<Briefcase size={12} color={tenureDays === d ? '#FFFFFF' : colors.deepBlue} />}
                  active={tenureDays === d}
                  onPress={() => setTenureDays(d)}
                />
              ))}
            </View>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label="Amount Requested" value={formatINR(amount)} bold />
              <RowPair label="Expected Disbursal (after fee)" value={formatINR(calc.expectedDisbursal)} bold />
              <RowPair label="Daily Repayment (EDI)" value={`${formatINR(calc.dailyInstallment)} / day`} />
              <RowPair label="Weekly Equivalent" value={`${formatINR(calc.weeklyInstallment)} / wk`} />
              <RowPair label="Monthly Equivalent" value={`${formatINR(calc.monthlyInstallment)} / mo`} />
              <RowPair label="Estimated Interest" value={formatINR(calc.interest)} />
              <RowPair label="Processing Fee" value={formatINR(calc.processingFee)} />
              <RowPair label="Total Payable" value={formatINR(calc.totalPayable)} bold />
            </View>

            <PrimaryButton label="Continue to Personal Details" onPress={() => setStep(3)} />
          </Card>
        )}

        {/* STEP 3: PERSONAL DETAILS */}
        {step === 3 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Merchant Personal Details" subtitle="Sample demo data only" />
            <FieldInput label="Full Name" value={fullName} onChangeText={setFullName} />
            <FieldInput label="Mobile Number (Mock)" value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
            <FieldInput label="Sample PAN (Mock)" value={pan} onChangeText={(t) => setPan(t.toUpperCase())} />
            <FieldInput label="Date of Birth" value={dob} onChangeText={setDob} />
            <FieldInput label="Email Address" value={email} onChangeText={setEmail} />
            <FieldInput label="Residential Address" value={address} onChangeText={setAddress} />
            <FieldInput label="PIN Code" value={pinCode} onChangeText={setPinCode} keyboardType="numeric" />
            <PrimaryButton label="Continue to Business Details" onPress={() => setStep(4)} />
          </Card>
        )}

        {/* STEP 4: BUSINESS DETAILS */}
        {step === 4 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Business Details" subtitle="Tell us about your shop or enterprise" />
            <FieldInput label="Business Name" value={bizName} onChangeText={setBizName} />

            <Text style={[styles.label, { color: colors.textPrimary }]}>Business Category</Text>
            <View style={styles.chipRow}>
              {BUSINESS_CATEGORIES.map((cat) => (
                <ActionButton
                  key={cat}
                  label={cat}
                  icon={<Briefcase size={12} color={bizCategory === cat ? '#FFFFFF' : colors.deepBlue} />}
                  active={bizCategory === cat}
                  onPress={() => setBizCategory(cat)}
                />
              ))}
            </View>

            <FieldInput label="Business Type" value={bizType} onChangeText={setBizType} />
            <FieldInput label="Shop / Establishment Type" value={shopType} onChangeText={setShopType} />
            <FieldInput label="Business Address" value={bizAddress} onChangeText={setBizAddress} />
            <FieldInput label="Years in Business" value={yearsInBiz} onChangeText={setYearsInBiz} />
            <FieldInput label="Monthly Turnover (₹)" value={monthlyTurnover} onChangeText={setMonthlyTurnover} keyboardType="numeric" />
            <FieldInput label="Annual Turnover (₹)" value={annualTurnover} onChangeText={setAnnualTurnover} keyboardType="numeric" />
            <FieldInput label="Average Monthly Sales (₹)" value={avgMonthlySales} onChangeText={setAvgMonthlySales} keyboardType="numeric" />
            <FieldInput label="Number of Employees" value={employees} onChangeText={setEmployees} keyboardType="numeric" />
            <PrimaryButton label="Continue to Merchant Profile" onPress={() => setStep(5)} />
          </Card>
        )}

        {/* STEP 5: MERCHANT PROFILE */}
        {step === 5 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Paytm Merchant Profile (Mock)"
              subtitle="Auto-fetched from Paytm for Business QR"
            />
            <View style={[styles.qrHeader, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <QrCode size={42} color={colors.deepBlue} />
              <View style={styles.flex}>
                <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>{bizName}</Text>
                <Text style={[typography.metadata, { color: colors.success, fontWeight: '700' }]}>
                  ● Paytm QR Active • Soundbox Connected
                </Text>
                <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                  Merchant ID: MID-PTM-882910
                </Text>
              </View>
            </View>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label="Avg Monthly QR Volume" value={formatINR(Number(avgMonthlySales) || 345000)} bold />
              <RowPair label="Monthly QR Transactions" value="1,280 txns / month" />
              <RowPair label="Settlement Bank" value={`${primaryBank.bankName} ${primaryBank.maskedNumber}`} />
              <RowPair label="Merchant Health Score" value="Excellent (Demo Tier A)" />
            </View>

            <PrimaryButton label="Continue to Bank Statement" onPress={() => setStep(6)} />
          </Card>
        )}

        {/* STEP 6: BANK STATEMENT */}
        {step === 6 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader
              title="Simulated Bank Statement Upload"
              subtitle="Last 6 months PDF • Demo simulation only"
            />
            <BankAccountPicker
              selectedBankId={statementBankId}
              onSelect={(b) => setStatementBankId(b.id)}
              title="Select Business Settlement Bank"
            />

            <View style={[styles.uploadBox, { borderColor: colors.primary, backgroundColor: colors.surfaceSubtle }]}>
              {uploadState === 'idle' && (
                <>
                  <Upload size={26} color={colors.primary} />
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                    Upload 6-Month Bank Statement
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    Supported formats: PDF, CSV (Max 10 MB • Simulated)
                  </Text>
                  <PrimaryButton
                    label="Simulate Statement Upload"
                    size="sm"
                    fullWidth={false}
                    onPress={handleSimulateUpload}
                  />
                </>
              )}

              {uploadState === 'uploading' && (
                <>
                  <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>
                    Uploading Statement... {uploadProgress}%
                  </Text>
                  <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${uploadProgress}%`, backgroundColor: colors.primary },
                      ]}
                    />
                  </View>
                </>
              )}

              {uploadState === 'uploaded' && (
                <>
                  <FileText size={24} color={colors.success} />
                  <Text style={[typography.bodySemibold, { color: colors.success }]}>
                    Statement Uploaded (Mock)
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {uploadedFileName}
                  </Text>
                  <SecondaryButton
                    label="Replace File"
                    icon={<RefreshCw size={13} color={colors.deepBlue} />}
                    size="sm"
                    fullWidth={false}
                    onPress={() => {
                      setUploadState('idle');
                      setUploadProgress(0);
                    }}
                  />
                </>
              )}
            </View>

            <PrimaryButton
              label="Continue to Merchant KYC"
              disabled={uploadState !== 'uploaded'}
              onPress={() => setStep(7)}
            />
          </Card>
        )}

        {/* STEP 7: MERCHANT KYC */}
        {step === 7 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Merchant KYC & CKYC Consent" subtitle="Simulated verification only" />
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label="Sample PAN" value={pan} />
              <RowPair label="Identity (Mock Aadhaar)" value="XXXX-XXXX-4821" />
              <RowPair label="Shop Address" value={bizAddress} />
              <RowPair label="Merchant QR Verification" value="Matched (MID-PTM-882910)" />
            </View>

            <ConsentCheckbox
              checked={ckycConsent}
              onToggle={() => setCkycConsent((v) => !v)}
              label="Simulated CKYC Consent"
              description="Allow mock CKYC fetch for merchant demonstration."
            />

            {kycVerified ? (
              <>
                <View style={[styles.verifiedBanner, { backgroundColor: colors.successLight }]}>
                  <CheckCircle2 size={18} color={colors.success} />
                  <Text style={[typography.bodySemibold, { color: colors.success }]}>
                    Merchant KYC & QR Ownership Verified (Mock)
                  </Text>
                </View>
                <PrimaryButton label="View Merchant Loan Offers" onPress={() => setStep(8)} />
              </>
            ) : (
              <PrimaryButton
                label="Verify Merchant KYC (Demo)"
                disabled={!ckycConsent}
                onPress={() => {
                  haptics.success();
                  setKycVerified(true);
                  showToast('Merchant KYC Verified', 'success');
                }}
              />
            )}
          </Card>
        )}

        {/* STEP 8: MERCHANT OFFERS */}
        {step === 8 && (
          <View style={styles.card}>
            <SectionHeader
              title="Compare Merchant Loan Offers"
              subtitle={`For ${formatINR(amount)} • ${tenureDays} Days`}
            />
            {MERCHANT_LOAN_OFFERS.map((offer) => {
              const active = selectedOffer.id === offer.id;
              const fee = Math.round((amount * offer.processingFeePercent) / 100);
              const total = amount + Math.round(amount * (offer.interestRate / 100) * (tenureDays / 365));
              const daily = Math.round(total / tenureDays);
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
                        {offer.tag}
                      </Text>
                    </View>
                    {active && <CheckCircle2 size={20} color={colors.primary} />}
                  </View>
                  <View style={styles.offerMetrics}>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>Daily EDI</Text>
                      <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                        {formatINR(daily)}/day
                      </Text>
                    </View>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>Disbursal</Text>
                      <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                        {formatINR(amount - fee)}
                      </Text>
                    </View>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>Rate</Text>
                      <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                        {offer.interestRate}%
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
            <PrimaryButton label="Review Application" onPress={() => setStep(9)} />
          </View>
        )}

        {/* STEP 9: REVIEW */}
        {step === 9 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Review Merchant Application" subtitle="Edit any section before submitting" />
            <ReviewBlock title="Personal" onEdit={() => setStep(3)}>
              <RowPair label="Name" value={fullName} />
              <RowPair label="Mobile" value={mobile} />
            </ReviewBlock>
            <ReviewBlock title="Business" onEdit={() => setStep(4)}>
              <RowPair label="Business" value={bizName} />
              <RowPair label="Category" value={bizCategory} />
              <RowPair label="Monthly Turnover" value={formatINR(Number(monthlyTurnover) || 420000)} />
            </ReviewBlock>
            <ReviewBlock title="Offer & Banking" onEdit={() => setStep(8)}>
              <RowPair label="Lender" value={selectedOffer.lenderName} />
              <RowPair label="Loan Amount" value={formatINR(amount)} bold />
              <RowPair label="Daily Installment" value={`${formatINR(calc.dailyInstallment)}/day`} bold />
              <RowPair label="Settlement Bank" value={`${statementBank.bankName} ${statementBank.maskedNumber}`} />
            </ReviewBlock>
            <PrimaryButton label="Continue to Consents" onPress={() => setStep(10)} />
          </Card>
        )}

        {/* STEP 10: CONSENT & SUBMISSION */}
        {step === 10 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title="Merchant Loan Consents (Demo)" subtitle="Accept all 4 to submit" />
            <ConsentCheckbox checked={cTerms} onToggle={() => setCTerms((v) => !v)} label="Loan Terms & Conditions" />
            <ConsentCheckbox
              checked={cRepay}
              onToggle={() => setCRepay((v) => !v)}
              label="Simulated Daily QR Repayment Authorization"
              description="Demo authorization for daily EDI deduction from mock QR settlements."
            />
            <ConsentCheckbox checked={cPrivacy} onToggle={() => setCPrivacy((v) => !v)} label="Privacy Consent" />
            <ConsentCheckbox checked={cLender} onToggle={() => setCLender((v) => !v)} label="Lender Assessment Consent" />
            <PrimaryButton
              label="Submit Merchant Application"
              variant="navy"
              disabled={!(cTerms && cRepay && cPrivacy && cLender)}
              onPress={handleSubmit}
            />
          </Card>
        )}

        {/* STEP 11: STATUS & TIMELINE */}
        {step === 11 && submittedApp && (
          <Card padding="lg" style={styles.card}>
            <View style={styles.statusHeader}>
              <CheckCircle2 size={36} color={colors.success} />
              <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
                Merchant Application Submitted
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
                ID: {submittedApp.id} • {submittedApp.submittedDate} • Demo only (no real approval)
              </Text>
            </View>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label="Selected Lender" value={submittedApp.lenderName} />
              <RowPair label="Requested Amount" value={formatINR(submittedApp.amount)} bold />
              <RowPair label="Daily Installment" value={submittedApp.installmentLabel} />
              <RowPair label="Current Status" value={submittedApp.status} bold />
            </View>

            <SectionHeader title="Application Progress Timeline" />
            <View style={styles.timeline}>
              {MERCHANT_TIMELINE_STEPS.map((stage, idx) => (
                <View key={stage} style={styles.timelineRow}>
                  <View style={[styles.dot, { backgroundColor: colors.success }]} />
                  <Text style={[typography.caption, { color: colors.textPrimary, fontWeight: idx === 7 ? '700' : '500' }]}>
                    {stage}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.ctaRow}>
              <PrimaryButton label="Track All Loans" onPress={() => router.replace('/loans/status')} style={styles.flex} />
              <SecondaryButton label="Back to Loans" onPress={() => router.replace('/loans')} style={styles.flex} />
            </View>
          </Card>
        )}

        <View style={styles.trust}>
          <ShieldCheck size={14} color={colors.success} />
          <Text style={[typography.metadata, { color: colors.textSecondary }]}>
            Simulated Paytm Merchant Business Loan Demo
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

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  const { colors } = useThemeColors();
  return (
    <View style={[styles.reviewBox, { borderColor: colors.border, backgroundColor: colors.surfaceSubtle }]}>
      <View style={styles.reviewTop}>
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
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  ctaRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
  flex: { flex: 1 },
  label: { ...typography.caption, fontWeight: '700' },
  fieldWrap: { gap: 5 },
  input: {
    height: 44,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    ...typography.body,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryBox: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, gap: spacing.sm },
  pairRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  qrHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  uploadBox: {
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  progressTrack: { width: '100%', height: 8, borderRadius: radius.full, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: radius.full },
  verifiedBanner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md },
  offerCard: { padding: spacing.md, borderRadius: radius.lg, borderWidth: 1.5, gap: spacing.md },
  offerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  offerMetrics: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewBox: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, gap: 6 },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  editLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusHeader: { alignItems: 'center', gap: 6 },
  timeline: { gap: spacing.sm },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  trust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: spacing.sm },
});
