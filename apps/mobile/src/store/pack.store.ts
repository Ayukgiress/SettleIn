import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ActivePackResponse } from '../api/packs';

export type Pack = ActivePackResponse;

type PackStatus = 'idle' | 'loading' | 'success' | 'error';

interface PackState {
  pack: Pack | null;
  status: PackStatus;
  error: string | null;
  setPack: (pack: Pack | null) => void;
  setStatus: (status: PackStatus, error: string | null) => void;
  fetchPack: (country: string, region: string) => Promise<void>;
}

export const usePackStore = create<PackState>()(
  persist(
    (set) => ({
      pack: null,
      status: 'idle',
      error: null,
      setPack: (pack) => set({ pack }),
      setStatus: (status, error) => set({ status, error }),
      fetchPack: async (country, region) => {
        set({ status: 'loading', error: null });
        try {
          const { getActivePack } = await import('../api/packs');
          const pack = await getActivePack(country, region);
          set({ pack, status: 'success', error: null });
        } catch (err) {
          set({
            status: 'error',
            error: err instanceof Error ? err.message : 'Unable to load pack',
          });
        }
      },
    }),
    {
      name: 'pack-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
