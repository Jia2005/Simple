export const MOBILE_OPERATORS = ['Jio', 'Airtel', 'Vi', 'BSNL'] as const;
export type MobileOperator = (typeof MOBILE_OPERATORS)[number];

export const TELECOM_CIRCLES = [
  'Maharashtra & Goa',
  'Delhi NCR',
  'Karnataka',
  'Tamil Nadu',
  'Gujarat',
  'Mumbai',
] as const;

export function detectOperatorFromPhone(phone: string): MobileOperator | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 2) return null;
  const prefix = digits.slice(0, 2);
  if (['70', '89', '98', '63'].includes(prefix)) return 'Jio';
  if (['99', '88', '90', '91'].includes(prefix)) return 'Airtel';
  if (['97', '96', '95', '75'].includes(prefix)) return 'Vi';
  if (['94', '80'].includes(prefix)) return 'BSNL';
  return 'Jio';
}

export interface DemoRechargePlan {
  id: string;
  price: number;
  validity: string;
  data: string;
  calls: string;
  tag: string;
}

export const DEMO_MOBILE_PLANS: DemoRechargePlan[] = [
  {
    id: 'plan-199',
    price: 199,
    validity: '28 days',
    data: '1.5 GB/day',
    calls: 'Unlimited Calls • 100 SMS/day',
    tag: 'Starter Demo Plan',
  },
  {
    id: 'plan-299',
    price: 299,
    validity: '28 days',
    data: '2 GB/day • 5G Data',
    calls: 'Unlimited Calls • 100 SMS/day',
    tag: 'Popular',
  },
  {
    id: 'plan-399',
    price: 399,
    validity: '56 days',
    data: '2 GB/day • 5G Data',
    calls: 'Unlimited Calls • 100 SMS/day',
    tag: 'Value Pack',
  },
  {
    id: 'plan-599',
    price: 599,
    validity: '84 days',
    data: '2.5 GB/day • Weekend Rollover',
    calls: 'Unlimited Calls • 100 SMS/day',
    tag: 'Long Validity',
  },
];

export const ELECTRICITY_STATES: Record<string, string[]> = {
  Maharashtra: ['Tata Power Mumbai', 'MSEDCL Mahavitaran', 'Adani Electricity'],
  Delhi: ['BSES Rajdhani', 'BSES Yamuna', 'Tata Power DDL'],
  Karnataka: ['BESCOM Bangalore', 'MESCOM Mangalore', 'HESCOM'],
  Gujarat: ['Torrent Power Ahmedabad', 'UGVCL', 'DGVCL'],
};

export interface DemoCreditCard {
  id: string;
  bank: string;
  cardName: string;
  maskedNumber: string;
  totalDue: number;
  minimumDue: number;
  dueDate: string;
}

export const DEMO_CREDIT_CARDS: DemoCreditCard[] = [
  {
    id: 'cc-hdfc',
    bank: 'HDFC Bank',
    cardName: 'Regalia Gold Credit Card',
    maskedNumber: '•••• •••• •••• 7741',
    totalDue: 14820,
    minimumDue: 1480,
    dueDate: '09 Dec 2026',
  },
  {
    id: 'cc-icici',
    bank: 'ICICI Bank',
    cardName: 'Coral RuPay Credit Card',
    maskedNumber: '•••• •••• •••• 3910',
    totalDue: 6450,
    minimumDue: 650,
    dueDate: '14 Dec 2026',
  },
  {
    id: 'cc-sbi',
    bank: 'SBI Card',
    cardName: 'Cashback SBI Card',
    maskedNumber: '•••• •••• •••• 8204',
    totalDue: 9120,
    minimumDue: 920,
    dueDate: '18 Dec 2026',
  },
];

export const FASTAG_ISSUERS = [
  { id: 'ft-hdfc', name: 'HDFC Bank FASTag', mockBalance: 420 },
  { id: 'ft-icici', name: 'ICICI Bank FASTag', mockBalance: 685 },
  { id: 'ft-sbi', name: 'SBI FASTag', mockBalance: 290 },
  { id: 'ft-axis', name: 'Axis Bank FASTag', mockBalance: 510 },
] as const;

export const DTH_PROVIDERS = [
  'Tata Play',
  'Airtel Digital TV',
  'Dish TV',
  'Sun Direct',
] as const;

export const DTH_PLANS = [
  { id: 'dth-1', price: 249, name: 'Hindi Family Lite', validity: '30 Days • 165 Channels' },
  { id: 'dth-2', price: 399, name: 'HD Sports & Movies', validity: '30 Days • 240+ Channels' },
  { id: 'dth-3', price: 549, name: 'All-in-One Ultra HD', validity: '30 Days • 310+ Channels' },
  { id: 'dth-4', price: 1099, name: 'Quarterly Family HD', validity: '90 Days • 240+ Channels' },
] as const;

export type UtilityBillType = 'gas' | 'water' | 'broadband' | 'landline';

export const UTILITY_BILL_CONFIG: Record<
  UtilityBillType,
  {
    title: string;
    subtitle: string;
    idLabel: string;
    idPlaceholder: string;
    providers: string[];
    baseAmount: number;
  }
> = {
  gas: {
    title: 'Gas Bill & Cylinder',
    subtitle: 'Piped Gas & LPG Cylinder Booking',
    idLabel: 'CA Number / Consumer ID',
    idPlaceholder: 'e.g. 1100482910',
    providers: ['Mahanagar Gas (MGL)', 'Indraprastha Gas (IGL)', 'HP Gas', 'Indane Gas'],
    baseAmount: 845,
  },
  water: {
    title: 'Water Bill Payment',
    subtitle: 'Municipal Water Boards (BBPS)',
    idLabel: 'K Number / Connection ID',
    idPlaceholder: 'e.g. WB9023145',
    providers: ['MCGM Water Mumbai', 'Delhi Jal Board', 'BWSSB Bangalore', 'PMC Water'],
    baseAmount: 620,
  },
  broadband: {
    title: 'Broadband & WiFi',
    subtitle: 'Instant Fiber & Postpaid Bills',
    idLabel: 'Account Number / Registered Phone',
    idPlaceholder: 'e.g. 02248912034',
    providers: ['JioFiber', 'Airtel Xstream Fiber', 'ACT Fibernet', 'Tata Play Fiber'],
    baseAmount: 1178,
  },
  landline: {
    title: 'Landline Bill',
    subtitle: 'Fixed-line & STD Postpaid Bills',
    idLabel: 'Landline Number with STD Code',
    idPlaceholder: 'e.g. 02226401290',
    providers: ['Airtel Landline', 'BSNL Landline', 'MTNL Mumbai', 'Jio FixedLine'],
    baseAmount: 499,
  },
};

export interface SimulatedBill {
  customerName: string;
  billNumber: string;
  billingPeriod: string;
  dueDate: string;
  amount: number;
  provider: string;
  consumerId: string;
}

export function generateSimulatedBill(
  provider: string,
  consumerId: string,
  baseAmount: number
): SimulatedBill {
  const hash = consumerId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const variance = (hash % 9) * 115;
  return {
    customerName: 'Srushti Kadam',
    billNumber: `BBPS${String(100000 + (hash * 73) % 899999)}`,
    billingPeriod: '01 Nov 2026 – 30 Nov 2026',
    dueDate: '08 Dec 2026',
    amount: baseAmount + variance,
    provider,
    consumerId,
  };
}

export const MOCK_FLIGHTS = [
  { id: 'fl-1', airline: 'IndiGo 6E-5312', depart: '06:45', arrive: '08:30', duration: '1h 45m', stops: 'Non-stop', price: 4290 },
  { id: 'fl-2', airline: 'Air India AI-639', depart: '11:15', arrive: '13:05', duration: '1h 50m', stops: 'Non-stop', price: 4850 },
  { id: 'fl-3', airline: 'Akasa Air QP-1108', depart: '18:20', arrive: '20:10', duration: '1h 50m', stops: 'Non-stop', price: 3990 },
];

export const MOCK_TRAINS = [
  { id: 'tr-1', name: '12123 Deccan Queen', depart: '17:10', arrive: '20:25', duration: '3h 15m', classInfo: 'CC • Available 42', price: 465 },
  { id: 'tr-2', name: '22225 Vande Bharat Exp', depart: '06:00', arrive: '09:05', duration: '3h 05m', classInfo: 'EC / CC • Available 18', price: 890 },
  { id: 'tr-3', name: '11007 Deccan Express', depart: '07:00', arrive: '11:05', duration: '4h 05m', classInfo: '2S / CC • Available 64', price: 215 },
];

export const MOCK_BUSES = [
  { id: 'bs-1', operator: 'VRL Travels • Volvo Multi-Axle', depart: '22:00', arrive: '06:15', rating: '4.6★', seats: '14 seats left', price: 980 },
  { id: 'bs-2', operator: 'Zingbus Plus • AC Sleeper', depart: '23:15', arrive: '07:30', rating: '4.8★', seats: '8 seats left', price: 1120 },
  { id: 'bs-3', operator: 'Neeta Tours • AC Seater', depart: '07:30', arrive: '11:45', rating: '4.3★', seats: '21 seats left', price: 540 },
];

export const MOCK_HOTELS = [
  { id: 'ht-1', name: 'Taj Lands End', area: 'Bandra West • Sea View', rating: '4.8★ (1.9k)', perks: 'Free Breakfast • Free Cancellation', price: 9450 },
  { id: 'ht-2', name: 'Novotel International', area: 'City Center • Pool & Spa', rating: '4.5★ (1.2k)', perks: 'Pay at Hotel • Instant Confirm', price: 6290 },
  { id: 'ht-3', name: 'Bloom Boutique Hotel', area: 'Tech Park • Express Check-in', rating: '4.4★ (860)', perks: 'Free WiFi • Early Check-in', price: 3490 },
];
