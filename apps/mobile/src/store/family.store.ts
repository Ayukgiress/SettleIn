import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface ChildProfile {
  id: string;
  name: string;
  dateOfBirth: string; // ISO date
  schoolName?: string;
  schoolDistrict?: string;
  gradeLevel?: string;
  enrolledAt?: string; // ISO date
}

export interface SpouseProfile {
  name: string;
  permitType: string;
  arrivalDate?: string;
  employmentStatus?: "employed" | "seeking" | "student" | "not_working";
}

interface FamilyState {
  spouse: SpouseProfile | null;
  children: ChildProfile[];
  sharedMemberIds: string[];
  setSpouse: (spouse: SpouseProfile | null) => void;
  addChild: (child: ChildProfile) => void;
  updateChild: (id: string, patch: Partial<ChildProfile>) => void;
  removeChild: (id: string) => void;
  setMemberSharing: (memberId: string, shared: boolean) => void;
}

export const useFamilyStore = create<FamilyState>()(
  persist(
    (set) => ({
      spouse: null,
      children: [],
      sharedMemberIds: [],
      setSpouse: (spouse) => set({ spouse }),
      addChild: (child) => set((s) => ({ children: [...s.children, child] })),
      updateChild: (id, patch) =>
        set((s) => ({
          children: s.children.map((c) =>
            c.id === id ? { ...c, ...patch } : c,
          ),
        })),
      removeChild: (id) =>
        set((s) => ({
          children: s.children.filter((c) => c.id !== id),
          sharedMemberIds: s.sharedMemberIds.filter(
            (memberId) => memberId !== id,
          ),
        })),
      setMemberSharing: (memberId, shared) =>
        set((s) => ({
          sharedMemberIds: shared
            ? [...new Set([...s.sharedMemberIds, memberId])]
            : s.sharedMemberIds.filter((id) => id !== memberId),
        })),
    }),
    {
      name: "family-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
