import type { Href } from 'expo-router';

export type TransactionType = 'debit' | 'credit';
export type TransactionStatus = 'completed' | 'pending' | 'failed';
export type TransactionCategory =
  | 'upi'
  | 'recharge'
  | 'bills'
  | 'merchant'
  | 'gold'
  | 'travel'
  | 'cashback'
  | 'bank'
  | 'loan'
  | 'insurance';

export interface Transaction {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  category: TransactionCategory;
  date: string;
  time: string;
  upiRef: string;
  bankName: string;
  avatarInitials: string;
  avatarColor?: string;
}

export type ServiceIconName =
  | 'ScanLine'
  | 'Smartphone'
  | 'Landmark'
  | 'UserCheck'
  | 'Wallet'
  | 'Zap'
  | 'Tv'
  | 'CreditCard'
  | 'Flame'
  | 'Wifi'
  | 'Droplets'
  | 'Plane'
  | 'TrainFront'
  | 'Bus'
  | 'Coins'
  | 'ShieldCheck'
  | 'BadgeIndianRupee'
  | 'FileText'
  | 'ArrowUpRight'
  | 'Building2'
  | 'Gift'
  | 'Ticket'
  | 'Car'
  | 'HeartPulse'
  | 'History'
  | 'Settings'
  | 'TrendingUp'
  | 'Hotel'
  | 'Briefcase'
  | 'Phone'
  | 'Clapperboard'
  | 'CalendarDays'
  | 'ShoppingBag';

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  category: 'payment' | 'offers' | 'recharge' | 'bill' | 'rewards';
  read: boolean;
  route?: Href;
}

export interface RewardItem {
  id: string;
  title: string;
  subtitle: string;
  amount: number;
  status: 'earned' | 'redeemed';
  date: string;
  code?: string;
}

export interface FinancialServiceItem {
  id: string;
  title: string;
  subtitle: string;
  highlight: string;
  icon: ServiceIconName;
  tintBg: string;
  iconColor: string;
  route: Href;
}

export interface ServiceItem {
  id: string;
  label: string;
  subtitle?: string;
  icon: ServiceIconName;
  route: Href;
  badge?: string;
  tintBg?: string;
  iconColor?: string;
  category:
    | 'upi'
    | 'recharge'
    | 'bills'
    | 'bank'
    | 'travel'
    | 'wealth'
    | 'credit'
    | 'insurance';
}

export interface OfferItem {
  id: string;
  title: string;
  subtitle: string;
  brand: string;
  cashbackLabel: string;
  code: string;
  category: 'upi' | 'recharge' | 'travel' | 'shopping' | 'bills';
  expiry: string;
  gradient: readonly [string, string, ...string[]];
  minSpend: number;
  claimed?: boolean;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountType: string;
  maskedNumber: string;
  ifsc: string;
  balance: number;
  isPrimary: boolean;
  upiPinSet: boolean;
}

export interface QuickContact {
  id: string;
  name: string;
  phone: string;
  upiId: string;
  initials: string;
  color: string;
  lastPaid?: string;
}

export interface DemoMerchant {
  id: string;
  name: string;
  category: string;
  upiId: string;
  initials: string;
  color: string;
  verified: boolean;
  suggestedAmount?: number;
}

export interface UserProfile {
  name: string;
  phone: string;
  email: string;
  upiId: string;
  paytmHandle: string;
  kycVerified: boolean;
  upiLiteBalance: number;
  cashbackPoints: number;
  walletBalance: number;
  postpaidLimit: number;
  postpaidUsed: number;
  goldGrams: number;
  goldValue: number;
}

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastState {
  id: string;
  message: string;
  description?: string;
  variant: ToastVariant;
}

export interface ConfirmationDialogConfig {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export type AppMode = 'classic' | 'ai';

export interface Beneficiary {
  id: string;
  name: string;
  accountNumber: string;
  ifsc: string;
  bankName: string;
  nickname?: string;
  addedOn: string;
}

export interface LoanApplication {
  id: string;
  type: 'personal' | 'merchant';
  lenderName: string;
  amount: number;
  tenureMonths: number;
  interestRate: number;
  emiOrInstallment: number;
  installmentLabel: string;
  processingFee: number;
  submittedDate: string;
  status:
    | 'Submitted'
    | 'Under Review'
    | 'Documents Submitted'
    | 'Verification Pending'
    | 'Offer Available';
  applicantName: string;
  businessName?: string;
  bankSummary: string;
}

export interface ActiveLoan {
  id: string;
  type: 'personal' | 'merchant';
  lenderName: string;
  loanAccountNo: string;
  sanctionedAmount: number;
  outstandingAmount: number;
  emiAmount: number;
  nextEmiDate: string;
  tenureRemaining: string;
  interestRate: number;
  repayments: {
    id: string;
    date: string;
    amount: number;
    status: 'Paid' | 'Upcoming';
  }[];
}

export interface InsuranceApplication {
  id: string;
  productType: 'health' | 'life' | 'car' | 'bike';
  insurer: string;
  planName: string;
  coverageLabel: string;
  premium: number;
  submittedDate: string;
  status: 'Application Submitted' | 'Policy Processing';
  holderName: string;
}

export type AiIntent =
  | 'welcome'
  | 'merchant_loan'
  | 'personal_loan'
  | 'existing_loans'
  | 'health_insurance'
  | 'life_insurance'
  | 'motor_insurance'
  | 'beneficiaries'
  | 'transfer'
  | 'recharge'
  | 'bills'
  | 'history'
  | 'help';

export interface AiActionChip {
  label: string;
  route: Href;
  subtitle?: string;
}

export interface AiUiComponent {
  id: string;
  type: string;
  props: Record<string, any>;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  actions?: AiActionChip[];
  intent?: AiIntent;
  uiComponents?: AiUiComponent[];
  applicationId?: string | null;
}
