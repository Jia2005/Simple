import type {
  ActiveLoan,
  AiActionChip,
  AiIntent,
  Beneficiary,
  InsuranceApplication,
  LoanApplication,
} from '@/types';
import { translate, type AppLanguage } from '@/i18n';

// ---------- EMI & Repayment Math ----------

export function calculateMonthlyEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number
): number {
  const monthlyRate = annualRatePercent / 12 / 100;
  if (monthlyRate === 0) return Math.round(principal / tenureMonths);
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  return Math.round((principal * monthlyRate * factor) / (factor - 1));
}

// ---------- Personal Loan Mock Lenders & FAQs ----------

export interface MockLoanOffer {
  id: string;
  lenderName: string;
  tag: string;
  interestRate: number;
  processingFeePercent: number;
  disbursalEta: string;
  maxAmount: number;
}

export const PERSONAL_LOAN_OFFERS: MockLoanOffer[] = [
  {
    id: 'pl-abfl',
    lenderName: 'Aditya Birla Capital',
    tag: 'Lowest Rate',
    interestRate: 11.49,
    processingFeePercent: 2.0,
    disbursalEta: 'Estimated 2–4 hrs (Demo)',
    maxAmount: 1000000,
  },
  {
    id: 'pl-hero',
    lenderName: 'Hero FinCorp',
    tag: 'Fastest Digital KYC',
    interestRate: 12.25,
    processingFeePercent: 1.75,
    disbursalEta: 'Estimated 1–2 hrs (Demo)',
    maxAmount: 750000,
  },
  {
    id: 'pl-clix',
    lenderName: 'Clix Capital',
    tag: 'Zero Pre-closure Fee',
    interestRate: 12.95,
    processingFeePercent: 1.5,
    disbursalEta: 'Estimated 4–6 hrs (Demo)',
    maxAmount: 600000,
  },
  {
    id: 'pl-cs',
    lenderName: 'Credit Saison India',
    tag: 'Flexible Tenure',
    interestRate: 13.4,
    processingFeePercent: 1.5,
    disbursalEta: 'Estimated Same Day (Demo)',
    maxAmount: 800000,
  },
];

export const PERSONAL_LOAN_FAQS = [
  {
    q: 'Does checking eligibility affect my CIBIL score?',
    a: 'In this demo, eligibility is a simulated soft check with zero bureau impact.',
  },
  {
    q: 'What is the demo loan amount and tenure range?',
    a: 'You can simulate loans from ₹25,000 up to ₹10,00,000 with tenures from 6 to 60 months.',
  },
  {
    q: 'Are any real loans approved or disbursed?',
    a: 'No. This is a frontend hackathon demonstration with mock lenders and simulated verification.',
  },
];

// ---------- Merchant / Business Loan Data ----------

export const BUSINESS_CATEGORIES = [
  'Retail',
  'Grocery',
  'Restaurant',
  'Clothing',
  'Electronics',
  'Services',
  'Wholesale',
  'Other',
] as const;

export const MERCHANT_LOAN_OFFERS: MockLoanOffer[] = [
  {
    id: 'ml-abfl',
    lenderName: 'Aditya Birla Business Finance',
    tag: 'Recommended for QR Merchants',
    interestRate: 15.5,
    processingFeePercent: 2.0,
    disbursalEta: 'Auto-debit via Daily QR Settlement',
    maxAmount: 1000000,
  },
  {
    id: 'ml-clix',
    lenderName: 'Clix Merchant Capital',
    tag: 'Low Daily EDI',
    interestRate: 16.25,
    processingFeePercent: 1.8,
    disbursalEta: 'Flexible Daily / Weekly Collection',
    maxAmount: 800000,
  },
  {
    id: 'ml-fullerton',
    lenderName: 'SMFG India Credit',
    tag: 'High Limit',
    interestRate: 16.9,
    processingFeePercent: 1.5,
    disbursalEta: 'Zero Collateral Working Capital',
    maxAmount: 1200000,
  },
];

export const MERCHANT_TIMELINE_STEPS = [
  'Application Started',
  'Personal Details Completed',
  'Business Details Completed',
  'Documents Submitted',
  'Verification Pending',
  'Under Review',
  'Offer Available',
  'Application Submitted',
] as const;

export const INITIAL_ACTIVE_LOANS: ActiveLoan[] = [
  {
    id: 'loan-act-1',
    type: 'personal',
    lenderName: 'Aditya Birla Capital',
    loanAccountNo: 'PTM-PL-884210',
    sanctionedAmount: 200000,
    outstandingAmount: 142500,
    emiAmount: 9415,
    nextEmiDate: '05 Dec 2026',
    tenureRemaining: '16 of 24 EMIs left',
    interestRate: 11.49,
    repayments: [
      { id: 'rep-1', date: '05 Nov 2026', amount: 9415, status: 'Paid' },
      { id: 'rep-2', date: '05 Oct 2026', amount: 9415, status: 'Paid' },
      { id: 'rep-3', date: '05 Sep 2026', amount: 9415, status: 'Paid' },
    ],
  },
];

export const INITIAL_LOAN_APPLICATIONS: LoanApplication[] = [];

// ---------- Insurance Plans Data ----------

export interface HealthPlan {
  id: string;
  insurer: string;
  planName: string;
  baseAnnualPremium: number;
  sumInsuredLakhs: number;
  roomRentLimit: string;
  waitingPeriod: string;
  claimSettlement: string;
  cashlessHospitals: string;
  benefits: string[];
  exclusions: string[];
  addons: { id: string; label: string; price: number }[];
}

export const HEALTH_INSURANCE_PLANS: HealthPlan[] = [
  {
    id: 'hl-care',
    insurer: 'Care Health Insurance',
    planName: 'Care Supreme Direct',
    baseAnnualPremium: 8490,
    sumInsuredLakhs: 10,
    roomRentLimit: 'Single Private AC Room',
    waitingPeriod: '3 Years (Pre-existing)',
    claimSettlement: '96.4% CSR',
    cashlessHospitals: '11,400+ Hospitals',
    benefits: [
      'No Claim Bonus up to 500% cumulative',
      'Unlimited Automatic Recharge of Sum Insured',
      'Annual Preventive Health Check-up included',
      'Day-care procedures & AYUSH covered',
    ],
    exclusions: [
      'Cosmetic or aesthetic surgeries',
      'Self-inflicted injuries',
      'Initial 30-day waiting period (non-accidental)',
    ],
    addons: [
      { id: 'add-instant', label: 'Instant Cover (Day 1 PED Reduction)', price: 1250 },
      { id: 'add-opd', label: 'OPD & Diagnostics Cover (₹10,000)', price: 1490 },
    ],
  },
  {
    id: 'hl-hdfc',
    insurer: 'HDFC ERGO General',
    planName: 'Optima Secure',
    baseAnnualPremium: 10250,
    sumInsuredLakhs: 10,
    roomRentLimit: 'No Room Rent Capping',
    waitingPeriod: '3 Years (Pre-existing)',
    claimSettlement: '98.1% CSR',
    cashlessHospitals: '13,000+ Hospitals',
    benefits: [
      '2X Coverage from Day 1 (Secure Benefit)',
      'Zero Deduction on Non-Medical Consumables',
      '100% Restore Benefit on partial exhaustion',
      'Free Ambulance & Organ Donor cover',
    ],
    exclusions: [
      'Non-allopathic unproven treatments',
      'Injuries from adventure sports',
      '30-day initial waiting period',
    ],
    addons: [
      { id: 'add-shield', label: 'Consumables Shield Plus', price: 890 },
      { id: 'add-crit', label: 'Critical Illness Rider (₹5L)', price: 1650 },
    ],
  },
  {
    id: 'hl-niva',
    insurer: 'Niva Bupa Health',
    planName: 'ReAssure 2.0 Titanium+',
    baseAnnualPremium: 9180,
    sumInsuredLakhs: 10,
    roomRentLimit: 'Any Room (No Limit)',
    waitingPeriod: '2 Years (Pre-existing)',
    claimSettlement: '95.8% CSR',
    cashlessHospitals: '10,500+ Hospitals',
    benefits: [
      'Lock the Clock — pay age-at-entry premium',
      'Booster+ carries forward unused Sum Insured',
      'Cashless approval within 30 minutes',
      'Maternity & newborn optional cover',
    ],
    exclusions: [
      'Dental treatment unless due to accident',
      'Substance abuse related hospitalization',
      'Experimental procedures',
    ],
    addons: [
      { id: 'add-safeguard', label: 'Safeguard+ Inflation Protection', price: 1120 },
      { id: 'add-hospcash', label: 'Hospital Daily Cash (₹2,000/day)', price: 780 },
    ],
  },
];

export interface LifePlan {
  id: string;
  insurer: string;
  planName: string;
  baseMonthlyPerCr: number;
  claimSettlement: string;
  payoutOptions: string;
  highlights: string[];
}

export const LIFE_INSURANCE_PLANS: LifePlan[] = [
  {
    id: 'lf-hdfc',
    insurer: 'HDFC Life',
    planName: 'Click 2 Protect Super',
    baseMonthlyPerCr: 890,
    claimSettlement: '99.5% CSR',
    payoutOptions: 'Lump Sum + Monthly Income',
    highlights: [
      'Terminal illness payout included',
      'Life stage cover upgrade on marriage/childbirth',
      'Special non-smoker rates',
    ],
  },
  {
    id: 'lf-max',
    insurer: 'Axis Max Life',
    planName: 'Smart Secure Plus',
    baseMonthlyPerCr: 840,
    claimSettlement: '99.6% CSR',
    payoutOptions: 'Lump Sum / Increasing Income',
    highlights: [
      'Instant payout on claim intimation',
      'Zero-cost exit option available',
      'Accidental death rider optional',
    ],
  },
  {
    id: 'lf-icici',
    insurer: 'ICICI Prudential Life',
    planName: 'iProtect Smart',
    baseMonthlyPerCr: 870,
    claimSettlement: '99.2% CSR',
    payoutOptions: 'Flexible 4 Payout Modes',
    highlights: [
      '34 Critical Illnesses optional cover',
      'Waiver of premium on permanent disability',
      '1-day claim settlement track record',
    ],
  },
];

export const MOTOR_MAKES: Record<'car' | 'bike', Record<string, string[]>> = {
  car: {
    'Maruti Suzuki': ['Swift', 'Baleno', 'Brezza', 'Grand Vitara'],
    Hyundai: ['Creta', 'i20', 'Venue', 'Verna'],
    'Tata Motors': ['Nexon', 'Punch', 'Harrier', 'Altroz'],
    Honda: ['City', 'Elevate', 'Amaze'],
  },
  bike: {
    'Royal Enfield': ['Classic 350', 'Hunter 350', 'Meteor 350'],
    Honda: ['Activa 6G', 'CB350', 'Shine 125'],
    TVS: ['Jupiter', 'Apache RTR 160', 'iQube Electric'],
    Bajaj: ['Pulsar N160', 'Chetak EV', 'Dominar 400'],
  },
};

export interface MotorPlan {
  id: string;
  insurer: string;
  planType: 'Comprehensive' | 'Third-Party' | 'Own Damage';
  premium: number;
  idv: number;
  garages: string;
  benefits: string[];
}

export const MOTOR_INSURANCE_PLANS: MotorPlan[] = [
  {
    id: 'mt-icici',
    insurer: 'ICICI Lombard',
    planType: 'Comprehensive',
    premium: 4890,
    idv: 540000,
    garages: '6,800+ Cashless Garages',
    benefits: ['Own Damage + Third-Party Cover', 'Instant InstaSpect Digital Claim', '₹15L Personal Accident Cover'],
  },
  {
    id: 'mt-hdfc',
    insurer: 'HDFC ERGO Motor',
    planType: 'Comprehensive',
    premium: 5150,
    idv: 565000,
    garages: '7,400+ Cashless Garages',
    benefits: ['Overnight Repair Guarantee', '24x7 Roadside Assistance option', 'Zero Paperwork Renewal'],
  },
  {
    id: 'mt-digit',
    insurer: 'Go Digit General',
    planType: 'Own Damage',
    premium: 3490,
    idv: 525000,
    garages: '6,200+ Cashless Garages',
    benefits: ['Smartphone Self-Inspection', 'Fast Doorstep Pick & Drop', 'Flexible Deductible'],
  },
  {
    id: 'mt-bajaj',
    insurer: 'Bajaj Allianz',
    planType: 'Third-Party',
    premium: 2094,
    idv: 0,
    garages: 'Mandatory Statutory Cover',
    benefits: ['IRDAI Standard Third-Party Liability', 'Instant Digital Policy Copy', 'Zero Inspection Needed'],
  },
];

export const MOTOR_ADDONS = [
  { id: 'ma-zd', label: 'Zero Depreciation Cover', price: 1180 },
  { id: 'ma-ep', label: 'Engine & Gearbox Protect', price: 690 },
  { id: 'ma-rsa', label: '24x7 Roadside Assistance', price: 399 },
  { id: 'ma-rti', label: 'Return to Invoice (RTI)', price: 850 },
] as const;

export const INITIAL_INSURANCE_APPLICATIONS: InsuranceApplication[] = [];

// ---------- Saved Beneficiaries ----------

export const INITIAL_BENEFICIARIES: Beneficiary[] = [
  {
    id: 'ben-1',
    name: 'Rohan Mehta',
    accountNumber: '50100294810482',
    ifsc: 'HDFC0000240',
    bankName: 'HDFC Bank',
    nickname: 'Rohan Rent',
    addedOn: '12 Nov 2026',
  },
  {
    id: 'ben-2',
    name: 'Ananya Nair',
    accountNumber: '001801529401',
    ifsc: 'ICIC0000018',
    bankName: 'ICICI Bank',
    nickname: 'Ananya Savings',
    addedOn: '04 Nov 2026',
  },
  {
    id: 'ben-3',
    name: 'Kadam Electronics Pvt Ltd',
    accountNumber: '30948271654',
    ifsc: 'SBIN0001428',
    bankName: 'State Bank of India',
    nickname: 'Vendor Account',
    addedOn: '28 Oct 2026',
  },
];

// ---------- AI Mode Assistant Logic ----------

export function detectAiIntent(prompt: string): AiIntent {
  const q = prompt.toLowerCase();

  if (
    q.includes('merchant') ||
    q.includes('business loan') ||
    q.includes('working capital') ||
    q.includes('shop') ||
    q.includes('व्यापार') ||
    q.includes('बिजनेस') ||
    q.includes('व्यवसाय') ||
    q.includes('मर्चेंट') ||
    q.includes('दुकान')
  ) {
    return 'merchant_loan';
  }

  if (
    q.includes('personal loan') ||
    q.includes('loan') ||
    q.includes('emi') ||
    q.includes('credit') ||
    q.includes('पर्सनल लोन') ||
    q.includes('लोन') ||
    q.includes('वैयक्तिक कर्ज') ||
    q.includes('कर्ज')
  ) {
    return 'personal_loan';
  }

  if (
    q.includes('health insurance') ||
    q.includes('medical') ||
    q.includes('hospital') ||
    q.includes('हेल्थ') ||
    q.includes('स्वास्थ्य') ||
    q.includes('आरोग्य')
  ) {
    return 'health_insurance';
  }

  if (
    q.includes('life') ||
    q.includes('term insurance') ||
    q.includes('term plan') ||
    q.includes('जीवन') ||
    q.includes('टर्म')
  ) {
    return 'life_insurance';
  }

  if (
    q.includes('car') ||
    q.includes('bike') ||
    q.includes('motor') ||
    q.includes('vehicle') ||
    q.includes('insurance') ||
    q.includes('कार') ||
    q.includes('बाइक') ||
    q.includes('गाड़ी') ||
    q.includes('गाडी') ||
    q.includes('इंश्योरेंस') ||
    q.includes('बीमा') ||
    q.includes('विमा')
  ) {
    return 'motor_insurance';
  }

  if (q.includes('beneficiar') || q.includes('saved account') || q.includes('लाभार्थी')) {
    return 'beneficiaries';
  }

  if (
    q.includes('transfer') ||
    q.includes('bank') ||
    q.includes('upi') ||
    q.includes('send') ||
    q.includes('pay') ||
    q.includes('scan') ||
    q.includes('पैसे') ||
    q.includes('ट्रांसफर') ||
    q.includes('ट्रान्सफर') ||
    q.includes('बैंक') ||
    q.includes('बँक') ||
    q.includes('भेज') ||
    q.includes('पाठव')
  ) {
    return 'transfer';
  }

  if (
    q.includes('recharge') ||
    q.includes('mobile') ||
    q.includes('fastag') ||
    q.includes('dth') ||
    q.includes('रिचार्ज') ||
    q.includes('मोबाइल') ||
    q.includes('मोबाईल')
  ) {
    return 'recharge';
  }

  if (
    q.includes('bill') ||
    q.includes('electricity') ||
    q.includes('credit card') ||
    q.includes('gas') ||
    q.includes('water') ||
    q.includes('बिजली') ||
    q.includes('वीज') ||
    q.includes('बिल') ||
    q.includes('गैस') ||
    q.includes('गॅस')
  ) {
    return 'bills';
  }

  if (
    q.includes('history') ||
    q.includes('balance') ||
    q.includes('transaction') ||
    q.includes('statement') ||
    q.includes('बैलेंस') ||
    q.includes('बॅलन्स') ||
    q.includes('इतिहास') ||
    q.includes('लेन-देन') ||
    q.includes('व्यवहार')
  ) {
    return 'history';
  }

  if (
    q.includes('help') ||
    q.includes('support') ||
    q.includes('dispute') ||
    q.includes('issue') ||
    q.includes('मदद') ||
    q.includes('मदत') ||
    q.includes('सहायता')
  ) {
    return 'help';
  }

  return 'welcome';
}

export function getLocalizedAiReply(
  intent: AiIntent,
  language: AppLanguage = 'en'
): {
  intent: AiIntent;
  text: string;
  actions: AiActionChip[];
} {
  const t = (key: string) => translate(language, key);

  switch (intent) {
    case 'merchant_loan':
      return {
        intent,
        text: t('ai.replyMerchantLoan'),
        actions: [
          { label: t('ai.actionApplyBusinessLoan'), route: '/loans/merchant', subtitle: t('loans.merchantFlowSub') },
          { label: t('ai.actionCalcRepayment'), route: '/loans/merchant?step=1', subtitle: t('loans.dailyRepayment') },
          { label: t('ai.actionTrackStatus'), route: '/loans/status', subtitle: t('loans.applicationStatus') },
        ],
      };

    case 'personal_loan':
      return {
        intent,
        text: t('ai.replyPersonalLoan'),
        actions: [
          { label: t('ai.actionApplyPersonalLoan'), route: '/loans/personal', subtitle: t('loans.upTo10Lakh') },
          { label: t('ai.actionCalcEmi'), route: '/loans/personal?step=1', subtitle: t('loans.loanCalculator') },
          { label: t('ai.actionMyLoans'), route: '/loans/my-loans', subtitle: t('loans.activeLoans') },
        ],
      };

    case 'health_insurance':
      return {
        intent,
        text: t('ai.replyHealthInsurance'),
        actions: [
          { label: t('ai.actionCompareHealth'), route: '/insurance/health', subtitle: t('insurance.healthInsurance') },
          { label: t('ai.actionExploreInsurance'), route: '/insurance', subtitle: t('insurance.insuranceHub') },
        ],
      };

    case 'life_insurance':
      return {
        intent,
        text: t('ai.replyLifeInsurance'),
        actions: [
          { label: t('ai.actionCalcTerm'), route: '/insurance/life', subtitle: t('insurance.lifeInsurance') },
          { label: t('ai.actionExploreInsurance'), route: '/insurance', subtitle: t('insurance.insuranceHub') },
        ],
      };

    case 'motor_insurance':
      return {
        intent,
        text: t('ai.replyMotorInsurance'),
        actions: [
          { label: t('ai.actionMotorInsurance'), route: '/insurance/motor', subtitle: t('insurance.motorInsurance') },
          { label: t('insurance.healthInsurance'), route: '/insurance/health', subtitle: t('insurance.cashlessHospitals') },
          { label: t('insurance.lifeInsurance'), route: '/insurance/life', subtitle: t('insurance.termLifeSub') },
        ],
      };

    case 'beneficiaries':
      return {
        intent,
        text: t('ai.replyBeneficiaries'),
        actions: [
          { label: t('ai.actionManageBeneficiaries'), route: '/payments/beneficiaries', subtitle: t('transfer.savedBeneficiaries') },
          { label: t('nav.bankTransfer'), route: '/payments/bank-transfer', subtitle: t('transfer.bankTransferSub') },
        ],
      };

    case 'transfer':
      return {
        intent,
        text: t('ai.replyTransfer'),
        actions: [
          { label: t('nav.bankTransfer'), route: '/payments/bank-transfer', subtitle: t('transfer.bankTransferSub') },
          { label: t('transfer.toMobile'), route: '/payments/contacts', subtitle: t('transfer.payAnyoneSub') },
          { label: t('nav.scanQr'), route: '/payments/scan', subtitle: t('transfer.scanQrSub') },
        ],
      };

    case 'recharge':
      return {
        intent,
        text: t('ai.replyRecharge'),
        actions: [
          { label: t('home.mobileRecharge').replace('\n', ' '), route: '/recharge', subtitle: t('nav.recharge') },
          { label: t('home.fastagRecharge').replace('\n', ' '), route: '/recharge/fastag', subtitle: 'FASTag' },
          { label: t('home.dthRecharge').replace('\n', ' '), route: '/recharge/dth', subtitle: 'DTH' },
        ],
      };

    case 'bills':
      return {
        intent,
        text: t('ai.replyBills'),
        actions: [
          { label: t('home.electricityBill').replace('\n', ' '), route: '/bills/electricity', subtitle: t('nav.bills') },
          { label: t('home.creditCardBill').replace('\n', ' '), route: '/bills/credit-card', subtitle: t('nav.bills') },
          { label: t('nav.bills'), route: '/bills', subtitle: t('home.broadbandBills').replace('\n', ' ') },
        ],
      };

    case 'history':
      return {
        intent,
        text: t('ai.replyHistory'),
        actions: [
          { label: t('history.title'), route: '/history', subtitle: t('history.passbookSub') },
          { label: t('profile.manageBankAccounts'), route: '/bank', subtitle: 'HDFC, ICICI, SBI, Axis' },
        ],
      };

    case 'help':
      return {
        intent,
        text: t('ai.replyHelp'),
        actions: [
          { label: t('nav.transactions'), route: '/history', subtitle: t('history.passbookSub') },
          { label: t('loans.myLoans'), route: '/loans/my-loans', subtitle: t('loans.trackApplication') },
          { label: t('profile.faqs'), route: '/(tabs)/profile', subtitle: t('profile.helpSupport') },
        ],
      };

    default:
      return {
        intent: 'welcome',
        text: t('ai.welcomeMessage'),
        actions: [
          { label: t('ai.actionPersonalMerchantLoans'), route: '/loans', subtitle: t('loans.loanCalculator') },
          { label: t('ai.actionExploreInsurance'), route: '/insurance', subtitle: t('insurance.insuranceHub') },
          { label: t('ai.actionBankUpiTransfers'), route: '/payments/bank-transfer', subtitle: t('transfer.bankTransferSub') },
          { label: t('home.rechargeAndBills'), route: '/services', subtitle: t('home.seeAllServices').replace('\n', ' ') },
        ],
      };
  }
}

export function buildAiAssistantReply(
  prompt: string,
  language: AppLanguage = 'en'
): {
  intent: AiIntent;
  text: string;
  actions: AiActionChip[];
} {
  const intent = detectAiIntent(prompt);
  return getLocalizedAiReply(intent, language);
}
