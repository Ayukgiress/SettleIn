import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TimelineItem {
  key: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed';
  dayOffset: number;
}

interface TimelineState {
  items: TimelineItem[];
  setItems: (items: TimelineItem[]) => void;
  updateItemStatus: (key: string, status: TimelineItem['status']) => void;
}

export const useTimelineStore = create<TimelineState>()(
  persist(
    (set) => ({
      items: [],
      setItems: (items) => set({ items }),
      updateItemStatus: (key, status) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.key === key ? { ...item, status } : item,
          ),
        })),
    }),
    { name: 'timeline-storage' },
  ),
);