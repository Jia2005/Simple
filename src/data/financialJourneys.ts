import type {
  ActiveLoan,
  AiActionChip,
  Beneficiary,
  InsuranceApplication,
  LoanApplication,
} from '@/types';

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

export function buildAiAssistantReply(prompt: string): {
  text: string;
  actions: AiActionChip[];
} {
  const q = prompt.toLowerCase();

  if (q.includes('merchant') || q.includes('business loan') || q.includes('working capital') || q.includes('shop')) {
    return {
      text: 'I can help you explore Paytm Merchant / Business Loans designed for QR merchants and small businesses. You can calculate daily repayments, verify your mock business profile, and compare lender offers.',
      actions: [
        { label: 'Apply for Business Loan', route: '/loans/merchant', subtitle: 'Full 11-step merchant flow' },
        { label: 'Calculate Repayment', route: '/loans/merchant?step=1', subtitle: 'Daily & monthly EMI estimator' },
        { label: 'Track Loan Status', route: '/loans/status', subtitle: 'View application timeline' },
      ],
    };
  }

  if (q.includes('personal loan') || q.includes('loan') || q.includes('emi') || q.includes('credit')) {
    return {
      text: 'Sure! Let’s explore your Personal Loan options. You can estimate monthly EMIs, run a simulated eligibility check (with zero CIBIL impact), and compare mock offers from RBI-registered partner lenders.',
      actions: [
        { label: 'Apply for Personal Loan', route: '/loans/personal', subtitle: 'Up to ₹10 Lakh demo journey' },
        { label: 'Calculate EMI', route: '/loans/personal?step=1', subtitle: 'Interactive loan calculator' },
        { label: 'My Loans Dashboard', route: '/loans/my-loans', subtitle: 'Active loans & EMIs' },
      ],
    };
  }

  if (q.includes('health insurance') || q.includes('medical') || q.includes('hospital')) {
    return {
      text: 'Let’s find the right Health Insurance plan for you or your family. Compare mock policies from Care Health, HDFC ERGO, and Niva Bupa with room rent limits, waiting periods, and add-ons.',
      actions: [
        { label: 'Compare Health Plans', route: '/insurance/health', subtitle: 'Individual & Family Floater' },
        { label: 'Explore All Insurance', route: '/insurance', subtitle: 'Health, Term, Car & Bike' },
      ],
    };
  }

  if (q.includes('life') || q.includes('term insurance') || q.includes('term plan')) {
    return {
      text: 'Term Life Insurance helps protect your family’s financial future. Use the built-in premium calculator to estimate cover up to ₹2 Crore and compare mock quotes from HDFC Life, Axis Max Life, and ICICI Pru.',
      actions: [
        { label: 'Calculate Term Premium', route: '/insurance/life', subtitle: 'Full Term Insurance journey' },
        { label: 'Insurance Hub', route: '/insurance', subtitle: 'All insurance categories' },
      ],
    };
  }

  if (q.includes('car') || q.includes('bike') || q.includes('motor') || q.includes('vehicle') || q.includes('insurance')) {
    return {
      text: 'You can compare Health, Term Life, Car, and Bike Insurance right inside Paytm Insurance. Choose a category below to start a guided quote & proposal flow.',
      actions: [
        { label: 'Car & Bike Insurance', route: '/insurance/motor', subtitle: 'Comprehensive, OD & Third-Party' },
        { label: 'Health Insurance', route: '/insurance/health', subtitle: 'Cashless hospital cover' },
        { label: 'Term Life Insurance', route: '/insurance/life', subtitle: 'High cover, low premium' },
      ],
    };
  }

  if (q.includes('beneficiar') || q.includes('saved account')) {
    return {
      text: 'You can view, add, edit, or delete your saved mock beneficiaries and start an instant bank transfer in one tap.',
      actions: [
        { label: 'Manage Beneficiaries', route: '/payments/beneficiaries', subtitle: 'Add, edit or pay saved accounts' },
        { label: 'Bank Transfer Hub', route: '/payments/bank-transfer', subtitle: 'IMPS, UPI ID & Self Transfer' },
      ],
    };
  }

  if (q.includes('transfer') || q.includes('bank') || q.includes('upi') || q.includes('send') || q.includes('pay') || q.includes('scan')) {
    return {
      text: 'Ready to send money? Choose how you would like to transfer — Bank Account (with IFSC lookup & verification), UPI ID, Mobile Number, Self Transfer, or Scan QR.',
      actions: [
        { label: 'Bank Transfer', route: '/payments/bank-transfer', subtitle: 'Account, IFSC, Self & Beneficiaries' },
        { label: 'Transfer to Mobile', route: '/payments/contacts', subtitle: 'Pay any contact or phone' },
        { label: 'Scan & Pay QR', route: '/payments/scan', subtitle: 'Camera or Demo QR scan' },
      ],
    };
  }

  if (q.includes('recharge') || q.includes('mobile') || q.includes('fastag') || q.includes('dth')) {
    return {
      text: 'You can recharge Prepaid Mobile, FASTag, or DTH in seconds with zero convenience fee.',
      actions: [
        { label: 'Mobile Recharge', route: '/recharge', subtitle: 'Auto-detect operator & plans' },
        { label: 'FASTag Recharge', route: '/recharge/fastag', subtitle: 'Instant toll top-up' },
        { label: 'DTH Recharge', route: '/recharge/dth', subtitle: 'Tata Play, Airtel & more' },
      ],
    };
  }

  if (q.includes('bill') || q.includes('electricity') || q.includes('credit card') || q.includes('gas') || q.includes('water')) {
    return {
      text: 'Pay your monthly utility bills via Bharat BillPay (BBPS) with instant simulated bill fetching.',
      actions: [
        { label: 'Electricity Bill', route: '/bills/electricity', subtitle: 'Fetch & pay state board bills' },
        { label: 'Credit Card Bill', route: '/bills/credit-card', subtitle: 'Full, minimum or custom due' },
        { label: 'All Bills', route: '/bills', subtitle: 'Gas, Water, Broadband & Landline' },
      ],
    };
  }

  if (q.includes('history') || q.includes('balance') || q.includes('transaction') || q.includes('statement')) {
    return {
      text: 'View your mock total balance, linked bank accounts, and filterable transaction history across UPI, Bank Transfers, Loans, Insurance, Recharges, and Bills.',
      actions: [
        { label: 'Balance & History', route: '/history', subtitle: 'Passbook & mock balances' },
        { label: 'Manage Banks', route: '/bank', subtitle: 'HDFC, ICICI, SBI & Axis' },
      ],
    };
  }

  if (q.includes('help') || q.includes('support') || q.includes('dispute') || q.includes('issue')) {
    return {
      text: 'I’m here to help! For any demo transaction, loan application, or account setting, jump straight to the relevant screen below.',
      actions: [
        { label: 'Transaction History', route: '/history', subtitle: 'Inspect receipts & raise help' },
        { label: 'My Loans & Support', route: '/loans/my-loans', subtitle: 'Track EMIs & applications' },
        { label: 'Profile & FAQs', route: '/(tabs)/profile', subtitle: '24x7 Demo Support & FAQs' },
      ],
    };
  }

  return {
    text: 'Welcome to Paytm AI Assistant! Ask me anything like "I want a personal loan", "I need a merchant loan", "Compare health insurance", "Transfer money to a bank account", or "Pay electricity bill" — or tap a quick journey below.',
    actions: [
      { label: 'Personal & Merchant Loans', route: '/loans', subtitle: 'EMI calculator & mock offers' },
      { label: 'Insurance Hub', route: '/insurance', subtitle: 'Health, Term, Car & Bike' },
      { label: 'Bank & UPI Transfers', route: '/payments/bank-transfer', subtitle: 'IMPS, UPI, Self & Beneficiaries' },
      { label: 'Recharges & Bills', route: '/services', subtitle: 'All Paytm services' },
    ],
  };
}
