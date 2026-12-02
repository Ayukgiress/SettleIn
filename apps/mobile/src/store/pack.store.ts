import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface PackState {
  pack: {
    id: string;
    country: string;
    region: string;
  } | null;
  setPack: (pack: PackState['pack']) => void;
}

export const usePackStore = create<PackState>()(
  persist(
    (set) => ({
      pack: null,
      setPack: (pack) => set({ pack }),
    }),
    { name: 'pack-storage' },
  ),
);