import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ArrivalStatus = 'abroad' | 'just_arrived' | 'settled';
export type PermitType =
  | 'work_permit'
  | 'study_permit'
  | 'open_work_permit'
  | 'pr'
  | 'visitor'
  | 'other';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  country: string;
  region: string;
  arrivalDate: string | null;
  status: ArrivalStatus;
  permitType: PermitType;
  language: 'en' | 'fr';
}

interface ProfileState {
  profile: UserProfile | null;
  setProfile: (profile: UserProfile | null) => void;
  patchProfile: (patch: Partial<UserProfile>) => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profile: null,
      setProfile: (profile) => set({ profile }),
      patchProfile: (patch) =>
        set((state) =>
          state.profile ? { profile: { ...state.profile, ...patch } } : state,
        ),
    }),
    {
      name: 'profile-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
