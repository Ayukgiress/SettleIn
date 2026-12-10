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

export interface NotifPrefs {
  overdue: boolean;
  dueSoon: boolean;
  announcements: boolean;
}

interface SettingsState {
  language: 'en' | 'fr';
  themeMode: 'system' | 'light' | 'dark';
  consentGiven: boolean;
  deviceId: string;
  lastSyncedAt: string | null;
  notifPrefs: NotifPrefs;
  notifPrefsDirty: boolean;
  pushToken: string | null;
  _hasHydrated: boolean;
  setLanguage: (language: 'en' | 'fr') => void;
  setThemeMode: (mode: 'system' | 'light' | 'dark') => void;
  setConsent: (given: boolean) => void;
  setLastSyncedAt: (iso: string) => void;
  setNotifPref: (key: keyof NotifPrefs, value: boolean) => void;
  setNotifPrefs: (prefs: NotifPrefs) => void;
  markNotifPrefsSynced: () => void;
  setPushToken: (token: string | null) => void;
  setHasHydrated: (v: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      themeMode: 'system' as const,
      consentGiven: false,
      deviceId: generateDeviceId(),
      lastSyncedAt: null,
      notifPrefs: { overdue: true, dueSoon: true, announcements: true },
      notifPrefsDirty: false,
      pushToken: null,
      _hasHydrated: false,
      setLanguage: (language) => set({ language }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setConsent: (consentGiven) => set({ consentGiven }),
      setLastSyncedAt: (iso) => set({ lastSyncedAt: iso }),
      setNotifPref: (key, value) =>
        set((s) => ({ notifPrefs: { ...s.notifPrefs, [key]: value }, notifPrefsDirty: true })),
      setNotifPrefs: (notifPrefs) => set({ notifPrefs, notifPrefsDirty: false }),
      markNotifPrefsSynced: () => set({ notifPrefsDirty: false }),
      setPushToken: (pushToken) => set({ pushToken }),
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