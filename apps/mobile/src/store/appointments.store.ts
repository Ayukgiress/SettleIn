import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface Appointment {
  taskKey: string;
  datetime: string; // ISO
  location?: string;
  notes?: string;
  reminderMinutes: number; // 0 = no reminder
  calendarEventId?: string;
  notificationId?: string;
}

interface AppointmentState {
  appointments: Record<string, Appointment>; // taskKey -> Appointment
  setAppointment: (appt: Appointment) => void;
  removeAppointment: (taskKey: string) => void;
}

export const useAppointmentStore = create<AppointmentState>()(
  persist(
    (set) => ({
      appointments: {},
      setAppointment: (appt) =>
        set((s) => ({
          appointments: { ...s.appointments, [appt.taskKey]: appt },
        })),
      removeAppointment: (taskKey) =>
        set((s) => {
          const next = { ...s.appointments };
          delete next[taskKey];
          return { appointments: next };
        }),
    }),
    {
      name: "appointments-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
