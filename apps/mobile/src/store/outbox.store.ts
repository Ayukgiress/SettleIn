import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type OutboxChangeType = 'item_status' | 'document_status';

export interface OutboxChange {
  id: string;
  type: OutboxChangeType;
  deviceId: string;
  payload: {
    key: string;
    status: string;
    client_updated_at: string;
  };
}

interface OutboxState {
  changes: OutboxChange[];
  addChange: (type: OutboxChangeType, key: string, status: string, deviceId: string) => void;
  removeChange: (id: string) => void;
  clearChanges: () => void;
}

export const useOutboxStore = create<OutboxState>()(
  persist(
    (set) => ({
      changes: [],
      addChange: (type, key, status, deviceId) =>
        set((state) => {
          const filtered = state.changes.filter(
            (c) => !(c.type === type && c.payload.key === key),
          );
          return {
            changes: [
              ...filtered,
              {
                id: `${type}:${key}:${Date.now()}`,
                type,
                deviceId,
                payload: { key, status, client_updated_at: new Date().toISOString() },
              },
            ],
          };
        }),
      removeChange: (id) =>
        set((state) => ({ changes: state.changes.filter((c) => c.id !== id) })),
      clearChanges: () => set({ changes: [] }),
    }),
    {
      name: 'outbox-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
