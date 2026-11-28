export const colors = {
  // Brand core
  primary: '#00BAF2',
  deepBlue: '#002970',
  darkNavy: '#062B72',

  // Surfaces & neutrals
  white: '#FFFFFF',
  background: '#F6F7F9',
  surfaceSubtle: '#F2F5F9',
  surfaceTint: '#EBF5FF',
  surfaceBlueLight: '#E0F2FE',
  surfaceNavyTint: '#EDF2FA',

  // Text
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  textOnPrimary: '#FFFFFF',

  // Borders & dividers
  border: '#EDF0F5',
  borderStrong: '#D5DCE6',
  divider: '#F0F2F6',

  // Semantic
  success: '#16A34A',
  successLight: '#DCFCE7',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  info: '#00BAF2',
  infoLight: '#E0F7FF',

  // Accents for service icons
  indigoTint: '#EEF2FF',
  indigo: '#4F46E5',
  amberTint: '#FFFBEB',
  amber: '#D97706',
  emeraldTint: '#ECFDF5',
  emerald: '#059669',
  roseTint: '#FFF1F2',
  rose: '#E11D48',
  purpleTint: '#F5F3FF',
  purple: '#7C3AED',

  // Overlay
  overlay: 'rgba(6, 43, 114, 0.45)',
  skeletonBase: '#E6ECF3',
  skeletonHighlight: '#F3F6FA',
} as const;

export const gradients = {
  navyPromo: ['#002970', '#062B72', '#0A3E96'] as const,
  paytmBlue: ['#00BAF2', '#0095D9'] as const,
  goldPromo: ['#1E293B', '#334155'] as const,
  cashbackPromo: ['#002970', '#0056A3'] as const,
} as const;

export const darkColors: Record<keyof typeof colors, string> = {
  primary: '#00BAF2',
  deepBlue: '#38BDF8',
  darkNavy: '#0EA5E9',

  white: '#111B2E',
  background: '#091120',
  surfaceSubtle: '#162238',
  surfaceTint: '#122A44',
  surfaceBlueLight: '#163554',
  surfaceNavyTint: '#182742',

  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textOnPrimary: '#FFFFFF',

  border: '#1E2D45',
  borderStrong: '#2C3F5E',
  divider: '#1A2840',

  success: '#22C55E',
  successLight: '#113322',
  error: '#F87171',
  errorLight: '#3B181C',
  warning: '#FBBF24',
  warningLight: '#3A2B11',
  info: '#38BDF8',
  infoLight: '#0F2E46',

  indigoTint: '#1E2245',
  indigo: '#818CF8',
  amberTint: '#342712',
  amber: '#FBBF24',
  emeraldTint: '#113026',
  emerald: '#34D399',
  roseTint: '#3A1722',
  rose: '#FB7185',
  purpleTint: '#261D42',
  purple: '#A78BFA',

  overlay: 'rgba(0, 0, 0, 0.68)',
  skeletonBase: '#1C2A42',
  skeletonHighlight: '#243654',
};

export type ThemeColors = Record<keyof typeof colors, string>;
export type ColorToken = keyof typeof colors;
