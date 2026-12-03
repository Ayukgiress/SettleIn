import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

/** Generates a RFC-4122 v4-like UUID using Math.random (no native module needed). */
function generateDeviceId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

interface SettingsState {
  language: 'en' | 'fr';
  consentGiven: boolean;
  deviceId: string;
  lastSyncedAt: string | null;
  _hasHydrated: boolean;
  setLanguage: (language: 'en' | 'fr') => void;
  setConsent: (given: boolean) => void;
  setLastSyncedAt: (iso: string) => void;
  setHasHydrated: (v: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      consentGiven: false,
      deviceId: generateDeviceId(),
      lastSyncedAt: null,
      _hasHydrated: false,
      setLanguage: (language) => set({ language }),
      setConsent: (consentGiven) => set({ consentGiven }),
      setLastSyncedAt: (iso) => set({ lastSyncedAt: iso }),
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