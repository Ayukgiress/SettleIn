import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  language: 'en' | 'fr';
  consentGiven: boolean;
  setLanguage: (language: 'en' | 'fr') => void;
  setConsent: (given: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      consentGiven: false,
      setLanguage: (language) => set({ language }),
      setConsent: (consentGiven) => set({ consentGiven }),
    }),
    { name: 'settings-storage' },
  ),
);