import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface PaymentRecord {
  taskKey: string;
  amount: number;
  currency: string;
  paidAt: string; // ISO
  note?: string;
  mandatory: boolean;
}

interface CostState {
  payments: Record<string, PaymentRecord>; // taskKey -> PaymentRecord
  monthlyBudgets: Record<string, number>; // YYYY-MM -> budget CAD
  setMonthlyBudget: (month: string, amount: number) => void;
  markPaid: (record: PaymentRecord) => void;
  unmarkPaid: (taskKey: string) => void;
}

export const useCostStore = create<CostState>()(
  persist(
    (set) => ({
      payments: {},
      monthlyBudgets: {},
      setMonthlyBudget: (month, amount) =>
        set((s) => ({
          monthlyBudgets: { ...s.monthlyBudgets, [month]: amount },
        })),
      markPaid: (record) =>
        set((s) => ({ payments: { ...s.payments, [record.taskKey]: record } })),
      unmarkPaid: (taskKey) =>
        set((s) => {
          const next = { ...s.payments };
          delete next[taskKey];
          return { payments: next };
        }),
    }),
    {
      name: "cost-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
