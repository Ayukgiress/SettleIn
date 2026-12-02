import { useSettingsStore } from '../store/settings.store';
import { t, translations } from '../i18n';
import type { Translations } from '../i18n';

export { t };
export type { Translations };

export function useLocalized() {
  const language = useSettingsStore((s) => s.language);
  const dict = translations[language] ?? translations.en;

  return {
    language,
    t: (key: string, vars?: Record<string, string | number>): string => t(key, vars),
    dict,
  };
}

export function packText(
  content: { en: string; fr?: string } | string | null | undefined,
  language: 'en' | 'fr',
): { text: string; fallback: boolean } {
  if (content == null) return { text: '', fallback: false };
  if (typeof content === 'string') return { text: content, fallback: false };
  if (language === 'fr' && content.fr) return { text: content.fr, fallback: false };
  return { text: content.en, fallback: language === 'fr' };
}
