import en from './locales/en.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';

export type AppLanguage = 'en' | 'hi' | 'mr';

export interface LanguageOption {
  code: AppLanguage;
  nativeLabel: string;
  englishLabel: string;
  shortLabel: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    nativeLabel: 'English',
    englishLabel: 'English',
    shortLabel: 'EN',
    flag: '🇬🇧',
  },
  {
    code: 'hi',
    nativeLabel: 'हिन्दी',
    englishLabel: 'Hindi',
    shortLabel: 'हिं',
    flag: '🇮🇳',
  },
  {
    code: 'mr',
    nativeLabel: 'मराठी',
    englishLabel: 'Marathi',
    shortLabel: 'मरा',
    flag: '🇮🇳',
  },
];

const DICTIONARIES: Record<AppLanguage, Record<string, unknown>> = {
  en,
  hi,
  mr,
};

function getByPath(obj: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export function translate(
  lang: AppLanguage,
  key: string,
  params?: Record<string, string | number>
): string {
  const raw =
    getByPath(DICTIONARIES[lang], key) ??
    getByPath(DICTIONARIES.en, key) ??
    key;

  if (!params) return raw;

  return raw.replace(/\{\{(\w+)\}\}/g, (_, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{{${token}}}`
  );
}
