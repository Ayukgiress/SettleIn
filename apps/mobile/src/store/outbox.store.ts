import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface OutboxChange {
  id: string;
  type: 'item_status' | 'document_status' | 'profile';
  payload: Record<string, unknown>;
  timestamp: number;
}

interface OutboxState {
  changes: OutboxChange[];
  addChange: (change: Omit<OutboxChange, 'id' | 'timestamp'>) => void;
  clearChanges: () => void;
}

export const useOutboxStore = create<OutboxState>()(
  persist(
    (set) => ({
      changes: [],
      addChange: (change) =>
        set((state) => ({
          changes: [
            ...state.changes,
            { ...change, id: crypto.randomUUID(), timestamp: Date.now() },
          ],
        })),
      clearChanges: () => set({ changes: [] }),
    }),
    { name: 'outbox-storage' },
  ),
);