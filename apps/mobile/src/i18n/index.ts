import en from './en.json';
import fr from './fr.json';
import { useSettingsStore } from '../store/settings.store';

type Translations = typeof en;

const translations: Record<string, Translations> = { en, fr };

function get(obj: Record<string, unknown>, path: string): string {
  return path.split('.').reduce((acc: unknown, key) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[key];
    return '';
  }, obj) as string ?? path;
}

export function t(key: string, vars?: Record<string, string | number>): string {  const lang = useSettingsStore.getState().language;
  const dict = translations[lang] ?? translations.en;
  let str = get(dict as unknown as Record<string, unknown>, key);
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replace(`{{${k}}}`, String(v));
    });
  }
  return str || key;
}

export { translations };
export type { Translations };

export function useT() {
  const language = useSettingsStore((s) => s.language);

  return (key: string, vars?: Record<string, string | number>): string => {
    const dict = translations[language] ?? translations.en;
    let str = get(dict as unknown as Record<string, unknown>, key);
    if (vars) {
      Object.entries(vars).forEach(([k, v]) => {
        str = str.replace(`{{${k}}}`, String(v));
      });
    }
    return str || key;
  };
}
