import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { generateTimeline } from '@settlein/timeline-engine';
import type { Profile as SharedProfile, TimelineItem as SharedTimelineItem } from '@settlein/shared-types';
import { addDays, formatDateISO } from '../lib/dates';
import type { Pack } from './pack.store';
import type { UserProfile } from './profile.store';

export type ItemStatus = 'pending' | 'in_progress' | 'completed';

export interface TimelineEntry {
  key: string;
  title: string;
  titleFr?: string;
  description: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  status: ItemStatus;
  dueDate: string; // ISO date string
  dayOffset: number;
}

type TimelineStatus = 'idle' | 'loading' | 'success' | 'error';

interface TimelineState {
  items: TimelineEntry[];
  lastSyncedAt: string | null;
  documentStatuses: Record<string, string>;
  status: TimelineStatus;
  error: string | null;
  setItems: (items: TimelineEntry[]) => void;
  updateItemStatus: (key: string, status: ItemStatus) => void;
  setDocumentStatus: (itemKey: string, docKey: string, status: string) => void;
  setLastSyncedAt: (iso: string | null) => void;
  setStatus: (status: TimelineStatus, error: string | null) => void;
  fetchTimeline: () => Promise<void>;
  replaceTimeline: (pack: Pack, profile: UserProfile) => void;
}

export const useTimelineStore = create<TimelineState>()(
  persist(
    (set) => ({
      items: [],
      lastSyncedAt: null,
      documentStatuses: {},
      status: 'idle',
      error: null,
      setItems: (items) => set({ items }),
      updateItemStatus: (key, status) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.key === key ? { ...item, status } : item,
          ),
        })),
      setDocumentStatus: (itemKey, docKey, status) =>
        set((state) => ({
          documentStatuses: {
            ...state.documentStatuses,
            [`${itemKey}:${docKey}`]: status,
          },
        })),
      setLastSyncedAt: (iso: string | null) => set({ lastSyncedAt: iso }),
      setStatus: (status, error) => set({ status, error }),
      fetchTimeline: async () => {
        set({ status: 'loading', error: null });
        try {
          const { getTimeline } = await import('../api/timeline');
          const response = await getTimeline();
          const base = response.arrivalDate ? new Date(response.arrivalDate) : new Date();
          set({
            items: response.items.map((item) => ({
              ...item,
              priority: 'medium' as const,
              dueDate: formatDateISO(addDays(base, item.dayOffset)),
            })),
            lastSyncedAt: response.arrivalDate ?? new Date().toISOString(),
            status: 'success',
            error: null,
          });
        } catch (err) {
          set({
            status: 'error',
            error: err instanceof Error ? err.message : 'Unable to load timeline',
          });
        }
      },
      replaceTimeline: (pack, profile) => {
        set((state) => {
          const sharedItems: SharedTimelineItem[] = pack.items.map((item) => ({
            key: item.key,
            title: item.title.en,
            description: item.steps?.[0]?.en ?? '',
            category: item.module,
            dayOffset: item.due_offset_days,
          }));
          const sharedProfile: SharedProfile = {
            country: profile.country,
            region: profile.region,
            arrivalDate: profile.arrivalDate ?? new Date().toISOString().slice(0, 10),
          };
          const generated = generateTimeline(sharedItems, sharedProfile);
          const base = new Date(sharedProfile.arrivalDate);
          const byKey = new Map(state.items.map((i) => [i.key, i.status]));
          const items = generated.map((item) => {
            const packItem = pack.items.find((p) => p.key === item.key);
            return {
              key: item.key,
              title: item.title,
              titleFr: packItem?.title.fr,
              description: item.description,
              category: item.category,
              priority: packItem?.priority ?? ('medium' as const),
              status: byKey.get(item.key) ?? 'pending',
              dueDate: formatDateISO(addDays(base, item.dayOffset)),
              dayOffset: item.dayOffset,
            };
          });
          return { items, lastSyncedAt: new Date().toISOString() };
        });
      },
    }),
    {
      name: 'timeline-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
