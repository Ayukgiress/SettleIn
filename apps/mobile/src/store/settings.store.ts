import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface SettingsState {
  language: 'en' | 'fr';
  consentGiven: boolean;
  _hasHydrated: boolean;
  setLanguage: (language: 'en' | 'fr') => void;
  setConsent: (given: boolean) => void;
  setHasHydrated: (v: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      consentGiven: false,
      _hasHydrated: false,
      setLanguage: (language) => set({ language }),
      setConsent: (consentGiven) => set({ consentGiven }),
      setHasHydrated: (v) => set({ _hasHydrated: v }),
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);