import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureStorage, TOKEN_KEY, REFRESH_KEY } from '../lib/storage';
import { revokeToken } from '../api/auth';

import { useProfileStore } from '../store/profile.store';
import { usePackStore } from '../store/pack.store';
import { useTimelineStore } from '../store/timeline.store';
import { useOutboxStore } from '../store/outbox.store';

const STORAGE_KEYS = [
  'auth-storage',
  'profile-storage',
  'pack-storage',
  'timeline-storage',
  'outbox-storage',
  'settings-storage',
];

interface AuthUser {
  id: string;
  email: string;
  name: string;
  language: string;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  _hasHydrated: boolean;
  setAuth: (token: string, refreshToken: string, user: AuthUser) => Promise<void>;
  clearAuth: () => Promise<void>;
  setHasHydrated: (v: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      _hasHydrated: false,
      setAuth: async (token, refreshToken, user) => {
        await secureStorage.setItem(TOKEN_KEY, token);
        await secureStorage.setItem(REFRESH_KEY, refreshToken);
        set({ token: 'present', user });
      },
      clearAuth: async () => {
        try {
          await revokeToken();
        } catch {
          // Best effort — proceed with local cleanup regardless.
        }
        await secureStorage.removeItem(TOKEN_KEY);
        await secureStorage.removeItem(REFRESH_KEY);
        for (const key of STORAGE_KEYS) {
          await AsyncStorage.removeItem(key);
        }
        const { cancelAllNotifications } = await import('../lib/notifications');
        await cancelAllNotifications();
        useProfileStore.getState().setProfile(null);
        usePackStore.getState().setPack(null);
        useTimelineStore.getState().setItems([]);
        useTimelineStore.getState().setLastSyncedAt(null);
        useOutboxStore.getState().clearChanges();
        set({ token: null, user: null });
      },
      setHasHydrated: (v) => set({ _hasHydrated: v }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ token: s.token, user: s.user }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
