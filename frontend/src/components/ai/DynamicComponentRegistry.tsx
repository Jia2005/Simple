import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import { AmountSliderControl, PrimaryButton, SecondaryButton, StepProgressBar } from '@/components';
import type { UiComponentPayload } from '@/services/loanApi';
import { radius, spacing, typography, useThemeColors } from '@/theme';
import { formatINR } from '@/utils/formatters';
import {
  AddressConfirmationCard,
  EmploymentDetailsFormCard,
  EmploymentTypeSelectorCard,
  LoanPurposeSelectorCard,
  PersonalDocumentUploadCard,
} from './loan/DocumentAndInfoCards';
import { ExistingLoansCard } from './loan/ExistingLoansCard';
import {
  ApplicationSummaryCard,
  BankAccountSelectorCard,
  DigiLockerKycCard,
  DisbursementLoaderCard,
  DisbursementSuccessCard,
  SelfieCaptureCard,
} from './loan/KycBankSummaryCards';
import { LoanCostBreakdownCard, type LoanCostBreakdownProps } from './loan/LoanCostBreakdownCard';

// DeepSeek palette
const DS = {
  navy: '#001F5B',
  navyDark: '#000F3A',
  blue: '#4F8EF7',
  blueLight: '#7AABFF',
  accent: '#1F3D6B',
  surface: '#F0F4FF',
  surfaceLight: '#E8F0FE',
  text: '#0D1B3E',
  textMuted: 'rgba(13,27,62,0.5)',
  success: '#00C896',
  successLight: 'rgba(0,200,150,0.1)',
  error: '#FF4B6E',
  errorLight: 'rgba(255,75,110,0.08)',
  amber: '#F59E0B',
  amberLight: 'rgba(245,158,11,0.1)',
  white: '#FFFFFF',
  border: 'rgba(79,142,247,0.15)',
  borderStrong: 'rgba(79,142,247,0.35)',
};

export interface RegistryCallbacks {
  onUploadFile: (docType: 'pan' | 'aadhaar' | 'passbook' | 'bank_statement', uri: string, name: string, mimeType: string) => Promise<Record<string, any> | null>;
  onPatchLoan: (patch: Record<string, any>, userLabel?: string) => void;
  onRecalculateLoan: (principal: number, tenureMonths: number, productId?: string, proceedToKyc?: boolean) => void;
  onAskExplanation: () => void;
  onKycAction: (action: 'INITIATE' | 'VERIFY_OTP' | 'SIMULATE_DELAY' | 'SIMULATE_FAIL' | 'RETRY', otp?: string) => void;
  onSelfieCapture: (simulateFailure?: boolean, imageBase64?: string) => Promise<boolean> | void;
  onSelectLinkedBank: (linkedBankId: string) => void;
  onSubmitBankDetails: (payload: any) => void;
  onSubmitApplication: () => void;
  onChangeDetails: () => void;
  onSendPrompt: (text: string) => void;
  onRetryLastAction?: () => void;
}

// ─── Immersive Loan Amount Slider + Live In-Place Cost Breakdown ──────────────
function ImmersiveLoanAmountSlider({
  props,
  callbacks,
}: {
  props: Record<string, any>;
  callbacks: RegistryCallbacks;
}) {
  const [localAmount, setLocalAmount] = useState(Number(props.amount || 150000));
  const [localTenure, setLocalTenure] = useState(Number(props.tenure_months || 24));
  const tenures: number[] = props.allowed_tenures || [6, 12, 18, 24, 36];
  const offers: any[] = props.offers || [];

  const [selectedProductId, setSelectedProductId] = useState<string | undefined>(
    props.selected_product_id || offers[0]?.product_id
  );

  const activeOffer = offers.find((o) => o.product_id === selectedProductId);
  const annualRate = Number(activeOffer?.annual_interest_rate ?? props.annual_interest_rate ?? 11.49);
  const feePct = Number(activeOffer?.processing_fee_pct ?? props.processing_fee_pct ?? 2.0);
  const gstPct = Number(props.gst_pct || 18);
  const lenderName = String(activeOffer?.lender_name ?? props.lender_name ?? 'Aditya Birla Capital');
  const firstEmiDate = String(props.first_emi_date || '05 Jan 2027');

  const monthlyRate = annualRate / 12 / 100;
  const factor = Math.pow(1 + monthlyRate, localTenure);
  const emi = Number(((localAmount * monthlyRate * factor) / (factor - 1)).toFixed(2));
  const processingFee = Number(((localAmount * feePct) / 100).toFixed(2));
  const gst = Number(((processingFee * gstPct) / 100).toFixed(2));
  const totalDeductions = Number((processingFee + gst).toFixed(2));
  const netDisbursal = Number((localAmount - totalDeductions).toFixed(2));
  const totalRepayment = Number((emi * localTenure).toFixed(2));
  const totalInterest = Number((totalRepayment - localAmount).toFixed(2));
  const badgeColors = ['#00C896', '#4F8EF7', '#F59E0B', '#FF6B9D'];

  return (
    <View style={{ gap: 10 }}>
      <View style={immStyles.card}>
        <LinearGradient colors={[DS.navy, DS.accent]} style={immStyles.cardHeader}>
          <Text style={immStyles.cardHeaderLabel}>Configure Your Loan</Text>
          <View style={immStyles.emiPill}>
            <Zap size={12} color={DS.blue} />
            <Text style={immStyles.emiPillText}>EMI {formatINR(emi)}/mo</Text>
          </View>
        </LinearGradient>

        <View style={immStyles.cardBody}>
          {/* Amount display */}
          <View style={immStyles.amountDisplay}>
            <Text style={immStyles.amountLabel}>Loan Amount</Text>
            <Text style={immStyles.amountValue}>{formatINR(localAmount)}</Text>
          </View>

          <AmountSliderControl
            label=""
            value={localAmount}
            min={Number(props.min || 25000)}
            max={Number(props.max || 1000000)}
            step={Number(props.step || 5000)}
            presets={props.presets || [50000, 150000, 300000, 500000]}
            onChange={(v) => setLocalAmount(v)}
          />

          {/* Tenure pills */}
          <View style={{ gap: 6 }}>
            <Text style={immStyles.tenureLabel}>Select Tenure</Text>
            <View style={immStyles.tenureRow}>
              {tenures.map((m) => {
                const active = m === localTenure;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setLocalTenure(m)}
                    style={[immStyles.tenurePill, active && immStyles.tenurePillActive]}
                  >
                    <Text style={[immStyles.tenurePillText, active && immStyles.tenurePillTextActive]}>
                      {m}mo
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      {/* Live Breakdown Card computed locally — zero AI/API tokens */}
      <LoanCostBreakdownCard
        lender_name={lenderName}
        principal={localAmount}
        tenure_months={localTenure}
        annual_interest_rate={annualRate}
        monthly_interest_rate_pct={Number((annualRate / 12).toFixed(4))}
        processing_fee_pct={feePct}
        processing_fee={processingFee}
        gst_pct={gstPct}
        gst_on_processing_fee={gst}
        total_deductions={totalDeductions}
        net_disbursal={netDisbursal}
        monthly_emi={emi}
        total_interest={totalInterest}
        total_repayment={totalRepayment}
        first_emi_date={firstEmiDate}
        onAskExplanation={callbacks.onAskExplanation}
      />

      {/* Compare Lender Offers */}
      {offers.length > 0 && (
        <View style={immStyles.card}>
          <LinearGradient colors={[DS.navy, DS.accent]} style={immStyles.cardHeader}>
            <Text style={immStyles.cardHeaderLabel}>Compare Lender Offers</Text>
            <TrendingUp size={16} color={DS.blue} />
          </LinearGradient>
          <View style={{ padding: 14, gap: 10 }}>
            {offers.map((o, idx) => {
              const active = o.product_id === selectedProductId;
              const offerRate = Number(o.annual_interest_rate || 11.49) / 12 / 100;
              const offerFactor = Math.pow(1 + offerRate, localTenure);
              const offerEmi = Math.round((localAmount * offerRate * offerFactor) / (offerFactor - 1));
              return (
                <Pressable
                  key={o.product_id}
                  onPress={() => setSelectedProductId(o.product_id)}
                  style={[immStyles.offerRow, active && { borderColor: DS.blue, backgroundColor: DS.surfaceLight }]}
                >
                  <View style={[immStyles.offerBadge, { backgroundColor: badgeColors[idx % badgeColors.length] }]}>
                    <Text style={immStyles.offerBadgeText}>{(o.lender_name || 'Lender').slice(0, 2).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={immStyles.offerLender}>{o.lender_name}</Text>
                      {(o.recommended || idx === 0) && (
                        <View style={{ backgroundColor: DS.navy, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ color: DS.blueLight, fontSize: 9, fontWeight: '800', textTransform: 'uppercase' }}>
                            Recommended
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={immStyles.offerDetail}>{o.annual_interest_rate}% p.a. · EMI {formatINR(offerEmi)}/mo</Text>
                    {o.tag && (
                      <View style={immStyles.offerTag}>
                        <Text style={immStyles.offerTagText}>{o.tag}</Text>
                      </View>
                    )}
                  </View>
                  {active && <CheckCircle2 size={18} color={DS.blue} />}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Proceed to DigiLocker KYC at the very bottom after breakdown & lender comparison */}
      <Pressable
        onPress={() => callbacks.onRecalculateLoan(localAmount, localTenure, selectedProductId, true)}
        style={immStyles.proceedBtn}
      >
        <LinearGradient
          colors={[DS.blue, '#3A77E8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={immStyles.proceedBtnGrad}
        >
          <Text style={immStyles.proceedBtnText}>Proceed to DigiLocker KYC</Text>
          <ChevronRight size={16} color={DS.white} />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

// ─── Immersive Tenure Selector ─────────────────────────────────────────────────
function ImmersiveTenureSelector({
  props,
  callbacks,
}: {
  props: Record<string, any>;
  callbacks: RegistryCallbacks;
}) {
  const tenures: number[] = props.allowed_tenures || [6, 12, 18, 24, 36];
  const selected = Number(props.selected_tenure || 24);
  const amt = Number(props.amount || 150000);

  return (
    <View style={immStyles.smallCard}>
      <Text style={immStyles.smallCardTitle}>Change Tenure</Text>
      <View style={immStyles.tenureRow}>
        {tenures.map((m) => {
          const active = m === selected;
          return (
            <Pressable
              key={m}
              onPress={() => callbacks.onRecalculateLoan(amt, m)}
              style={[immStyles.tenurePill, active && immStyles.tenurePillActive]}
            >
              <Text style={[immStyles.tenurePillText, active && immStyles.tenurePillTextActive]}>
                {m}mo
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        onPress={() => callbacks.onKycAction('INITIATE')}
        style={immStyles.proceedBtn}
      >
        <LinearGradient
          colors={[DS.blue, '#3A77E8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={immStyles.proceedBtnGrad}
        >
          <Text style={immStyles.proceedBtnText}>Proceed to DigiLocker KYC</Text>
          <ChevronRight size={16} color={DS.white} />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

// ─── Offer Comparison Card ─────────────────────────────────────────────────────
function OfferComparisonCard({
  props,
  callbacks,
}: {
  props: Record<string, any>;
  callbacks: RegistryCallbacks;
}) {
  const offers: any[] = props.offers || [];
  const badgeColors = ['#00C896', '#4F8EF7', '#F59E0B', '#FF6B9D'];

  return (
    <View style={immStyles.card}>
      <LinearGradient colors={[DS.navy, DS.accent]} style={immStyles.cardHeader}>
        <Text style={immStyles.cardHeaderLabel}>Compare Lender Offers</Text>
        <TrendingUp size={16} color={DS.blue} />
      </LinearGradient>
      <View style={{ padding: 14, gap: 10 }}>
        {offers.map((o, idx) => {
          const active = o.product_id === props.selected_product_id;
          return (
            <Pressable
              key={o.product_id}
              onPress={() =>
                callbacks.onRecalculateLoan(
                  Number(o.net_disbursal + o.processing_fee + o.gst_on_processing_fee),
                  24,
                  o.product_id
                )
              }
              style={[immStyles.offerRow, active && { borderColor: DS.blue, backgroundColor: DS.surfaceLight }]}
            >
              <View style={[immStyles.offerBadge, { backgroundColor: badgeColors[idx % badgeColors.length] }]}>
                <Text style={immStyles.offerBadgeText}>{(o.lender_name || 'Lender').slice(0, 2).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={immStyles.offerLender}>{o.lender_name}</Text>
                  {(o.recommended || idx === 0) && (
                    <View style={{ backgroundColor: DS.navy, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                      <Text style={{ color: DS.blueLight, fontSize: 9, fontWeight: '800', textTransform: 'uppercase' }}>
                        Recommended
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={immStyles.offerDetail}>{o.annual_interest_rate}% p.a. · EMI {formatINR(o.monthly_emi)}/mo</Text>
                {o.tag && (
                  <View style={immStyles.offerTag}>
                    <Text style={immStyles.offerTagText}>{o.tag}</Text>
                  </View>
                )}
              </View>
              {active && <CheckCircle2 size={18} color={DS.blue} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ─── Application Progress (Immersive Step Bar) ─────────────────────────────────
function ImmersiveProgressBar({ props }: { props: Record<string, any> }) {
  const steps = ['Documents', 'Details', 'Address', 'Purpose', 'Loan Config', 'KYC', 'Bank'];
  const current = Number(props.current_step || 1);

  return (
    <View style={immStyles.progressCard}>
      <Text style={immStyles.progressTitle}>Personal Loan Application</Text>
      {props.prefilled_amount && (
        <Text style={immStyles.progressSub}>
          Pre-filled: {formatINR(Number(props.prefilled_amount))}
          {props.prefilled_purpose ? ` · ${props.prefilled_purpose}` : ''}
        </Text>
      )}
      <StepProgressBar
        currentStep={current}
        totalSteps={7}
        stepTitle={steps[current - 1] || props.label || 'Step'}
      />
    </View>
  );
}

// ─── Edit Selector ─────────────────────────────────────────────────────────────
function EditSelectorCard({ callbacks }: { callbacks: RegistryCallbacks }) {
  const edits = [
    'Change loan amount to ₹2 lakh',
    'I want 24 months instead',
    'Change my email',
    'Change my address',
  ];
  return (
    <View style={immStyles.smallCard}>
      <Text style={immStyles.smallCardTitle}>Select a detail to edit</Text>
      <View style={{ gap: 8 }}>
        {edits.map((q) => (
          <Pressable
            key={q}
            onPress={() => callbacks.onSendPrompt(q)}
            style={({ pressed }) => [immStyles.editOption, pressed && { opacity: 0.75 }]}
          >
            <Text style={immStyles.editOptionText}>{q}</Text>
            <ChevronRight size={14} color={DS.blue} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ─── Recovery Card ─────────────────────────────────────────────────────────────
function RecoveryCard({ props, callbacks }: { props: Record<string, any>; callbacks: RegistryCallbacks }) {
  return (
    <View style={[immStyles.smallCard, { borderColor: DS.amber, borderWidth: 1.5 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ShieldAlert size={16} color={DS.amber} />
        <Text style={[immStyles.smallCardTitle, { color: DS.amber, flex: 1 }]}>
          {props.title || 'Saved work preserved'}
        </Text>
      </View>
      <Text style={{ color: DS.textMuted, fontSize: 13, lineHeight: 18 }}>
        {props.message || 'An error occurred on this step. Retry without restarting your application.'}
      </Text>
      {callbacks.onRetryLastAction && (
        <Pressable onPress={callbacks.onRetryLastAction} style={immStyles.retryBtn}>
          <RefreshCw size={13} color={DS.amber} />
          <Text style={[immStyles.retryBtnText, { color: DS.amber }]}>Retry Step</Text>
        </Pressable>
      )}
    </View>
  );
}

// ─── Main Registry ─────────────────────────────────────────────────────────────
export function DynamicComponentRegistry({
  component,
  callbacks,
  disabled = false,
}: {
  component: UiComponentPayload;
  callbacks: RegistryCallbacks;
  disabled?: boolean;
}) {
  const inner = renderComponent(component, callbacks);
  if (!inner) return null;
  if (!disabled) return <>{inner}</>;
  return (
    <View pointerEvents="none" style={{ opacity: 0.52 }}>
      {inner}
    </View>
  );
}

function renderComponent(
  component: UiComponentPayload,
  callbacks: RegistryCallbacks
) {
  const { type, props } = component;

  switch (type) {
    case 'application_progress':
      return null;

    case 'personal_document_upload':
    case 'document_extraction_review':
      return (
        <PersonalDocumentUploadCard
          props={props}
          onUploadFile={(docType, uri, name, mimeType) =>
            callbacks.onUploadFile(docType, uri, name, mimeType)
          }
          onConfirmDocuments={(data) =>
            callbacks.onPatchLoan(
              { ...data, pan_verified: true },
              `PAN ${data.pan_number.slice(0, 2)}***${data.pan_number.slice(5)} & demo Aadhaar confirmed`
            )
          }
        />
      );

    case 'employment_type_selector':
      return (
        <EmploymentTypeSelectorCard
          onSelect={(empType) =>
            callbacks.onPatchLoan(
              { employment_type: empType },
              empType === 'SALARIED' ? 'Salaried' : 'Self-employed'
            )
          }
        />
      );

    case 'employment_details_form':
      return (
        <EmploymentDetailsFormCard
          key={`${component.id}-${props.employment_type ?? 'unselected'}`}
          props={props}
          onSubmit={(patch) => callbacks.onPatchLoan(patch, 'Saved applicant details')}
        />
      );

    case 'address_confirmation':
      return (
        <AddressConfirmationCard
          props={props}
          onConfirm={(residential_address, pin_code) =>
            callbacks.onPatchLoan(
              { residential_address, pin_code },
              `Confirmed address (${pin_code})`
            )
          }
        />
      );

    case 'loan_purpose_selector':
      return (
        <LoanPurposeSelectorCard
          props={props}
          onSelect={(loan_purpose, loan_purpose_other) =>
            callbacks.onPatchLoan(
              { loan_purpose, loan_purpose_other },
              loan_purpose_other ? `Other: ${loan_purpose_other}` : loan_purpose
            )
          }
        />
      );

    case 'loan_amount_slider':
      return <ImmersiveLoanAmountSlider props={props} callbacks={callbacks} />;

    case 'loan_tenure_selector':
      return <ImmersiveTenureSelector props={props} callbacks={callbacks} />;

    case 'loan_cost_breakdown':
      return (
        <LoanCostBreakdownCard
          {...(props as unknown as LoanCostBreakdownProps)}
          onAskExplanation={callbacks.onAskExplanation}
        />
      );

    case 'loan_offer_comparison':
      return <OfferComparisonCard props={props} callbacks={callbacks} />;

    case 'digilocker_kyc':
    case 'otp_demo_component':
      return <DigiLockerKycCard props={props} onAction={callbacks.onKycAction} />;

    case 'selfie_capture':
      return <SelfieCaptureCard props={props} onCapture={callbacks.onSelfieCapture} />;

    case 'bank_account_selector':
    case 'bank_details_upload':
    case 'bank_details_manual_form':
    case 'bank_account_review':
      return (
        <BankAccountSelectorCard
          props={props}
          onSelectLinked={callbacks.onSelectLinkedBank}
          onSubmitManual={callbacks.onSubmitBankDetails}
          onUploadBankDoc={(uri, name, mimeType) =>
            callbacks.onUploadFile('passbook', uri, name, mimeType)
          }
        />
      );

    case 'application_summary':
      return (
        <ApplicationSummaryCard
          props={props}
          onSubmitApplication={callbacks.onSubmitApplication}
          onChangeDetails={callbacks.onChangeDetails}
        />
      );

    case 'application_edit_selector':
      return <EditSelectorCard callbacks={callbacks} />;

    case 'disbursement_loader':
      return <DisbursementLoaderCard />;

    case 'loan_disbursement_success':
      return <DisbursementSuccessCard props={props} onActionPrompt={callbacks.onSendPrompt} />;

    case 'transaction_history_item':
      return (
        <View style={[immStyles.smallCard, { borderColor: DS.successLight }]}>
          <Text style={{ color: DS.text, fontWeight: '700', fontSize: 13 }}>
            {props.title || 'Personal Loan Disbursement'}
          </Text>
          <Text style={{ color: DS.success, fontSize: 12 }}>
            {props.status || 'Successful — Demo'} · {formatINR(Number(props.amount || 0))}
          </Text>
        </View>
      );

    case 'existing_loans_summary':
    case 'existing_loan_details':
      return <ExistingLoansCard props={props} onAskFollowUp={callbacks.onSendPrompt} />;

    case 'recovery_card':
      return <RecoveryCard props={props} callbacks={callbacks} />;

    default:
      return null;
  }
}

// ─── Shared immersive styles ───────────────────────────────────────────────────
const immStyles = StyleSheet.create({
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DS.border,
    backgroundColor: DS.white,
    shadowColor: DS.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  cardHeaderLabel: {
    color: DS.white,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  emiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(79,142,247,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  emiPillText: {
    color: DS.blueLight,
    fontSize: 12,
    fontWeight: '700',
  },
  cardBody: {
    padding: 14,
    gap: 14,
  },
  amountDisplay: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  amountLabel: {
    color: DS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amountValue: {
    color: DS.navy,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  tenureLabel: {
    color: DS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tenureRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  tenurePill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: DS.border,
    backgroundColor: DS.surface,
  },
  tenurePillActive: {
    backgroundColor: DS.navy,
    borderColor: DS.navy,
  },
  tenurePillText: {
    color: DS.navy,
    fontSize: 13,
    fontWeight: '700',
  },
  tenurePillTextActive: {
    color: DS.white,
  },
  proceedBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 4,
  },
  proceedBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    gap: 6,
  },
  proceedBtnText: {
    color: DS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  smallCard: {
    backgroundColor: DS.white,
    borderRadius: 14,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: DS.border,
    shadowColor: DS.navy,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  smallCardTitle: {
    color: DS.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: DS.border,
    backgroundColor: DS.surface,
  },
  offerRowActive: {
    borderColor: DS.success,
    backgroundColor: DS.successLight,
  },
  offerBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerBadgeText: {
    color: DS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  offerLender: {
    color: DS.navy,
    fontSize: 13,
    fontWeight: '700',
  },
  offerDetail: {
    color: DS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  offerTag: {
    marginTop: 4,
    backgroundColor: DS.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  offerTagText: {
    color: DS.blue,
    fontSize: 10,
    fontWeight: '700',
  },
  progressCard: {
    backgroundColor: DS.surfaceLight,
    borderRadius: 14,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: DS.border,
  },
  progressTitle: {
    color: DS.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  progressSub: {
    color: DS.blue,
    fontSize: 12,
    fontWeight: '600',
  },
  editOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DS.surface,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DS.border,
    gap: 8,
  },
  editOptionText: {
    color: DS.navy,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DS.amber,
  },
  retryBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
