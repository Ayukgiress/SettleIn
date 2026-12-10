import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { revokeToken } from "../api/auth";
import { REFRESH_KEY, secureStorage, TOKEN_KEY } from "../lib/storage";

import { useOutboxStore } from "../store/outbox.store";
import { usePackStore } from "../store/pack.store";
import { useProfileStore } from "../store/profile.store";
import { useTimelineStore } from "../store/timeline.store";

const STORAGE_KEYS = [
  "auth-storage",
  "profile-storage",
  "pack-storage",
  "timeline-storage",
  "outbox-storage",
  "settings-storage",
];

interface AuthUser {
  id: string;
  email: string;
  name?: string;
  language: string;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  _hasHydrated: boolean;
  setAuth: (
    token: string,
    refreshToken: string,
    user: AuthUser,
  ) => Promise<void>;
  clearAuth: () => Promise<void>;
  setHasHydrated: (v: boolean) => void;
  patchUser: (patch: Partial<AuthUser>) => void;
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
        const normalizedUser = { ...user, name: user.name?.trim() ?? "" };
        set({ token: "present", user: normalizedUser });
        const profile = useProfileStore.getState().profile;
        if (profile && normalizedUser.name) {
          useProfileStore
            .getState()
            .patchProfile({ name: normalizedUser.name });
        }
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
        const { cancelAllNotifications } = await import("../lib/notifications");
        await cancelAllNotifications();
        useProfileStore.getState().setProfile(null);
        usePackStore.getState().setPack(null);
        useTimelineStore.getState().setItems([]);
        useTimelineStore.getState().setLastSyncedAt(null);
        useOutboxStore.getState().clearChanges();
        set({ token: null, user: null });
      },
      setHasHydrated: (v) => set({ _hasHydrated: v }),
      patchUser: (patch) =>
        set((state) =>
          state.user
            ? {
                user: {
                  ...state.user,
                  ...patch,
                  name: patch.name?.trim() ?? state.user.name,
                },
              }
            : state,
        ),
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ token: s.token, user: s.user }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
