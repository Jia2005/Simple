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
import { useTranslation } from '@/hooks/useTranslation';
import { useAppStore } from '@/store/useAppStore';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import type { LoanApplication } from '@/types';
import { formatINR } from '@/utils/formatters';
import { haptics } from '@/utils/haptics';

const STEP_TITLE_KEYS = [
  'loans.merchantLoan',
  'loans.loanAmount',
  'loans.personalDetails',
  'loans.businessDetails',
  'loans.merchantProfile',
  'loans.bankStatement',
  'loans.kyc',
  'loans.loanOffers',
  'loans.reviewApplication',
  'loans.consent',
  'loans.applicationStatus',
];

const TENURE_DAYS = [180, 270, 365, 540];

export default function MerchantLoanScreen() {
  const { step: initialStepParam } = useLocalSearchParams<{ step?: string }>();
  const { colors } = useThemeColors();
  const { t } = useTranslation();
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
        title={t('loans.merchantLoan')}
        subtitle={t('loans.merchantLoanBadge')}
        showBack
        onBackPress={goBack}
      />

      {step > 1 && (
        <StepProgressBar
          currentStep={step}
          totalSteps={11}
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
              <View style={styles.badgeRow}>
                <Briefcase size={14} color={colors.deepBlue} />
                <Text style={[styles.badgeText, { color: colors.deepBlue }]}>
                  {t('loans.merchantLoanBadge')}
                </Text>
              </View>
              <Text style={[typography.screenTitle, { color: colors.textPrimary }]}>
                {t('loans.merchantLoanHeroTitle')}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary }]}>
                {t('loans.merchantLoanHeroSub')}
              </Text>

              <View style={styles.ctaRow}>
                <PrimaryButton label={t('loans.applyNow')} onPress={() => setStep(2)} style={styles.flex} />
                <SecondaryButton label={t('loans.checkEligibility')} onPress={() => setStep(3)} style={styles.flex} />
              </View>
            </Card>

            <Card padding="lg" style={styles.card}>
              <SectionHeader title={t('loans.businessLoan')} />
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                • {t('loans.dailyRepayment')}: {formatINR(calc.dailyInstallment)}/day{'\n'}
                • {t('loans.weeklyRepayment')}: {formatINR(calc.weeklyInstallment)}/wk{'\n'}
                • {t('loans.monthlyRepayment')}: {formatINR(calc.monthlyInstallment)}/mo
              </Text>
            </Card>
          </>
        )}

        {/* STEP 2: LOAN AMOUNT */}
        {step === 2 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.loanAmount')} subtitle={t('loans.loanCalculator')} />
            <AmountSliderControl
              label={t('loans.requested')}
              value={amount}
              min={50000}
              max={1000000}
              step={25000}
              presets={[100000, 300000, 500000, 1000000]}
              onChange={setAmount}
            />

            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('loans.tenure')}</Text>
            <View style={styles.chipRow}>
              {TENURE_DAYS.map((d) => (
                <ActionButton
                  key={d}
                  label={`${d} ${t('loans.days')}`}
                  icon={<Briefcase size={12} color={tenureDays === d ? '#FFFFFF' : colors.deepBlue} />}
                  active={tenureDays === d}
                  onPress={() => setTenureDays(d)}
                />
              ))}
            </View>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label={t('loans.requested')} value={formatINR(amount)} bold />
              <RowPair label={t('loans.dailyRepayment')} value={`${formatINR(calc.dailyInstallment)} / ${t('loans.day')}`} />
              <RowPair label={t('loans.weeklyRepayment')} value={`${formatINR(calc.weeklyInstallment)} / wk`} />
              <RowPair label={t('loans.monthlyRepayment')} value={`${formatINR(calc.monthlyInstallment)} / mo`} />
              <RowPair label={t('loans.processingFee')} value={formatINR(calc.processingFee)} />
              <RowPair label={t('loans.totalRepayment')} value={formatINR(calc.totalPayable)} bold />
            </View>

            <PrimaryButton label={t('common.continue')} onPress={() => setStep(3)} />
          </Card>
        )}

        {/* STEP 3: PERSONAL DETAILS */}
        {step === 3 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.personalDetails')} subtitle={t('common.demoDisclaimer')} />
            <FieldInput label={t('loans.fullName')} value={fullName} onChangeText={setFullName} />
            <FieldInput label={t('loans.mobileNumber')} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" />
            <FieldInput label={t('loans.pan')} value={pan} onChangeText={(v) => setPan(v.toUpperCase())} />
            <FieldInput label={t('loans.dob')} value={dob} onChangeText={setDob} />
            <FieldInput label={t('profile.email')} value={email} onChangeText={setEmail} />
            <FieldInput label={t('loans.address')} value={address} onChangeText={setAddress} />
            <FieldInput label="PIN" value={pinCode} onChangeText={setPinCode} keyboardType="numeric" />
            <PrimaryButton label={t('common.continue')} onPress={() => setStep(4)} />
          </Card>
        )}

        {/* STEP 4: BUSINESS DETAILS */}
        {step === 4 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.businessDetails')} />
            <FieldInput label={t('loans.businessName')} value={bizName} onChangeText={setBizName} />

            <Text style={[styles.label, { color: colors.textPrimary }]}>{t('loans.businessCategory')}</Text>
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

            <FieldInput label={t('loans.businessType')} value={bizType} onChangeText={setBizType} />
            <FieldInput label={t('loans.businessAddress')} value={bizAddress} onChangeText={setBizAddress} />
            <FieldInput label={t('loans.yearsInBusiness')} value={yearsInBiz} onChangeText={setYearsInBiz} />
            <FieldInput label={t('loans.monthlyTurnover')} value={monthlyTurnover} onChangeText={setMonthlyTurnover} keyboardType="numeric" />
            <FieldInput label={t('loans.annualTurnover')} value={annualTurnover} onChangeText={setAnnualTurnover} keyboardType="numeric" />
            <FieldInput label={t('loans.monthlySales')} value={avgMonthlySales} onChangeText={setAvgMonthlySales} keyboardType="numeric" />
            <FieldInput label={t('loans.employees')} value={employees} onChangeText={setEmployees} keyboardType="numeric" />
            <PrimaryButton label={t('common.continue')} onPress={() => setStep(5)} />
          </Card>
        )}

        {/* STEP 5: MERCHANT PROFILE */}
        {step === 5 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.merchantProfile')} subtitle={t('loans.qrStatus')} />
            <View style={[styles.qrHeader, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <QrCode size={42} color={colors.deepBlue} />
              <View style={styles.flex}>
                <Text style={[typography.cardTitle, { color: colors.textPrimary }]}>{bizName}</Text>
                <Text style={[typography.metadata, { color: colors.success, fontWeight: '700' }]}>
                  ● Paytm QR Active • Soundbox Connected
                </Text>
                <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                  {t('loans.merchantId')}: MID-PTM-882910
                </Text>
              </View>
            </View>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label={t('loans.transactionVolume')} value={formatINR(Number(avgMonthlySales) || 345000)} bold />
              <RowPair label={t('loans.qrStatus')} value="1,280 txns / month" />
              <RowPair label={t('loans.bankSelection')} value={`${primaryBank.bankName} ${primaryBank.maskedNumber}`} />
            </View>

            <PrimaryButton label={t('common.continue')} onPress={() => setStep(6)} />
          </Card>
        )}

        {/* STEP 6: BANK STATEMENT */}
        {step === 6 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.bankStatement')} subtitle={t('common.demoDisclaimer')} />
            <BankAccountPicker
              selectedBankId={statementBankId}
              onSelect={(b) => setStatementBankId(b.id)}
              title={t('loans.bankSelection')}
            />

            <View style={[styles.uploadBox, { borderColor: colors.primary, backgroundColor: colors.surfaceSubtle }]}>
              {uploadState === 'idle' && (
                <>
                  <Upload size={26} color={colors.primary} />
                  <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                    {t('loans.uploadDocument')}
                  </Text>
                  <PrimaryButton
                    label={t('loans.uploadDocument')}
                    size="sm"
                    fullWidth={false}
                    onPress={handleSimulateUpload}
                  />
                </>
              )}

              {uploadState === 'uploading' && (
                <>
                  <Text style={[typography.bodySemibold, { color: colors.deepBlue }]}>
                    {t('loans.uploadProgress')} {uploadProgress}%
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
                    {t('common.verified')}
                  </Text>
                  <Text style={[typography.metadata, { color: colors.textSecondary }]}>
                    {uploadedFileName}
                  </Text>
                  <SecondaryButton
                    label={t('loans.replaceDocument')}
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
              label={t('common.continue')}
              disabled={uploadState !== 'uploaded'}
              onPress={() => setStep(7)}
            />
          </Card>
        )}

        {/* STEP 7: MERCHANT KYC */}
        {step === 7 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.kyc')} subtitle={t('common.demoDisclaimer')} />
            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label={t('loans.pan')} value={pan} />
              <RowPair label="Aadhaar (Demo)" value="XXXX-XXXX-4821" />
              <RowPair label={t('loans.businessAddress')} value={bizAddress} />
              <RowPair label={t('loans.merchantId')} value="MID-PTM-882910" />
            </View>

            <ConsentCheckbox
              checked={ckycConsent}
              onToggle={() => setCkycConsent((v) => !v)}
              label={t('loans.consentCredit')}
            />

            {kycVerified ? (
              <>
                <View style={[styles.verifiedBanner, { backgroundColor: colors.successLight }]}>
                  <CheckCircle2 size={18} color={colors.success} />
                  <Text style={[typography.bodySemibold, { color: colors.success }]}>
                    {t('loans.kycVerified')}
                  </Text>
                </View>
                <PrimaryButton label={t('loans.loanOffers')} onPress={() => setStep(8)} />
              </>
            ) : (
              <PrimaryButton
                label={t('loans.verifyKyc')}
                disabled={!ckycConsent}
                onPress={() => {
                  haptics.success();
                  setKycVerified(true);
                  showToast(t('loans.kycVerified'), 'success');
                }}
              />
            )}
          </Card>
        )}

        {/* STEP 8: MERCHANT OFFERS */}
        {step === 8 && (
          <View style={styles.card}>
            <SectionHeader
              title={t('loans.offerComparison')}
              subtitle={`${formatINR(amount)} • ${tenureDays} ${t('loans.days')}`}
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
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>{t('loans.dailyRepayment')}</Text>
                      <Text style={[typography.currencySmall, { color: colors.deepBlue }]}>
                        {formatINR(daily)}/{t('loans.day')}
                      </Text>
                    </View>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>{t('loans.requested')}</Text>
                      <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                        {formatINR(amount - fee)}
                      </Text>
                    </View>
                    <View>
                      <Text style={[typography.metadata, { color: colors.textSecondary }]}>{t('loans.interestRate')}</Text>
                      <Text style={[typography.bodySemibold, { color: colors.textPrimary }]}>
                        {offer.interestRate}%
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
            <PrimaryButton label={t('loans.reviewApplication')} onPress={() => setStep(9)} />
          </View>
        )}

        {/* STEP 9: REVIEW */}
        {step === 9 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.reviewApplication')} subtitle={t('loans.editSectionHint')} />
            <ReviewBlock title={t('loans.personalDetails')} onEdit={() => setStep(3)}>
              <RowPair label={t('loans.fullName')} value={fullName} />
              <RowPair label={t('loans.mobileNumber')} value={mobile} />
            </ReviewBlock>
            <ReviewBlock title={t('loans.businessDetails')} onEdit={() => setStep(4)}>
              <RowPair label={t('loans.businessName')} value={bizName} />
              <RowPair label={t('loans.businessCategory')} value={bizCategory} />
              <RowPair label={t('loans.monthlyTurnover')} value={formatINR(Number(monthlyTurnover) || 420000)} />
            </ReviewBlock>
            <ReviewBlock title={t('loans.loanOffers')} onEdit={() => setStep(8)}>
              <RowPair label={t('loans.selectedLender')} value={selectedOffer.lenderName} />
              <RowPair label={t('loans.loanAmount')} value={formatINR(amount)} bold />
              <RowPair label={t('loans.dailyRepayment')} value={`${formatINR(calc.dailyInstallment)}/${t('loans.day')}`} bold />
              <RowPair label={t('loans.bankSelection')} value={`${statementBank.bankName} ${statementBank.maskedNumber}`} />
            </ReviewBlock>
            <PrimaryButton label={t('common.continue')} onPress={() => setStep(10)} />
          </Card>
        )}

        {/* STEP 10: CONSENT & SUBMISSION */}
        {step === 10 && (
          <Card padding="lg" style={styles.card}>
            <SectionHeader title={t('loans.consent')} subtitle={t('loans.acceptAllConsents')} />
            <ConsentCheckbox checked={cTerms} onToggle={() => setCTerms((v) => !v)} label={t('loans.consentTerms')} />
            <ConsentCheckbox checked={cRepay} onToggle={() => setCRepay((v) => !v)} label={t('loans.dailyRepayment')} />
            <ConsentCheckbox checked={cPrivacy} onToggle={() => setCPrivacy((v) => !v)} label={t('loans.consentPrivacy')} />
            <ConsentCheckbox checked={cLender} onToggle={() => setCLender((v) => !v)} label={t('loans.consentCredit')} />
            <PrimaryButton
              label={t('loans.submitApplication')}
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
                {t('loans.applicationSubmitted')}
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>
                {submittedApp.id} • {submittedApp.submittedDate}
              </Text>
            </View>

            <View style={[styles.summaryBox, { backgroundColor: colors.surfaceSubtle, borderColor: colors.border }]}>
              <RowPair label={t('loans.selectedLender')} value={submittedApp.lenderName} />
              <RowPair label={t('loans.requested')} value={formatINR(submittedApp.amount)} bold />
              <RowPair label={t('loans.installment')} value={submittedApp.installmentLabel} />
              <RowPair label={t('loans.applicationStatus')} value={submittedApp.status} bold />
            </View>

            <SectionHeader title={t('loans.progressTimeline')} />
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
              <PrimaryButton label={t('loans.trackApplication')} onPress={() => router.replace('/loans/status')} style={styles.flex} />
              <SecondaryButton label={t('nav.loans')} onPress={() => router.replace('/loans')} style={styles.flex} />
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
