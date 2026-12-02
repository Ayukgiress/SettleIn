import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ProfileState {
  profile: {
    id: string;
    email: string;
    name: string;
    country: string;
    region: string;
    arrivalDate: string;
  } | null;
  setProfile: (profile: ProfileState['profile']) => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: null,
      setProfile: (profile) => set({ profile }),
    }),
    { name: 'profile-storage' },
  ),
);