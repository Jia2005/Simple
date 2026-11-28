import { useCallback } from 'react';
import { translate, type AppLanguage } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

export function useTranslation() {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      translate(language, key, params),
    [language]
  );

  return { t, language, setLanguage };
}

export type { AppLanguage };
