import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type ItemStatus = "pending" | "in_progress" | "completed";

export interface TimelineEntry {
  key: string;
  title: string;
  titleFr?: string;
  description: string;
  category: string;
  priority: "high" | "medium" | "low";
  status: ItemStatus;
  dueDate: string;
  dayOffset: number;
  deadlineType?: "hard" | "recommended" | "whenever";
  prerequisites?: string[];
  whyRelevant?: string;
}

type TimelineStatus = "idle" | "loading" | "success" | "error";

export interface DocumentUploadOutboxItem {
  id: string;
  itemKey: string;
  docKey: string;
  localUri: string;
  mimeType: string;
  fileName: string;
  createdAt: string;
}

interface TimelineState {
  items: TimelineEntry[];
  _hasHydrated: boolean;
  lastSyncedAt: string | null;
  documentStatuses: Record<string, string>;
  // composite key `itemKey:docKey` -> local URI (before upload) or remote URL (after)
  documentAttachments: Record<string, string>;
  documentUploadOutbox: DocumentUploadOutboxItem[];
  status: TimelineStatus;
  error: string | null;
  setItems: (items: TimelineEntry[]) => void;
  updateItemStatus: (key: string, status: ItemStatus) => void;
  setDocumentStatus: (itemKey: string, docKey: string, status: string) => void;
  setDocumentAttachment: (itemKey: string, docKey: string, uri: string) => void;
  removeDocumentAttachment: (itemKey: string, docKey: string) => void;
  enqueueDocumentUpload: (item: DocumentUploadOutboxItem) => void;
  dequeueDocumentUpload: (id: string) => void;
  setLastSyncedAt: (iso: string | null) => void;
  setStatus: (status: TimelineStatus, error: string | null) => void;
  setHasHydrated: (hydrated: boolean) => void;
  fetchTimeline: () => Promise<void>;
}

export const useTimelineStore = create<TimelineState>()(
  persist(
    (set) => ({
      items: [],
      _hasHydrated: false,
      lastSyncedAt: null,
      documentStatuses: {},
      documentAttachments: {},
      documentUploadOutbox: [],
      status: "idle",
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
      setDocumentAttachment: (itemKey, docKey, uri) =>
        set((state) => ({
          documentAttachments: {
            ...state.documentAttachments,
            [`${itemKey}:${docKey}`]: uri,
          },
        })),
      removeDocumentAttachment: (itemKey, docKey) =>
        set((state) => {
          const next = { ...state.documentAttachments };
          delete next[`${itemKey}:${docKey}`];
          return { documentAttachments: next };
        }),
      enqueueDocumentUpload: (item) =>
        set((state) => ({
          documentUploadOutbox: [...state.documentUploadOutbox, item],
        })),
      dequeueDocumentUpload: (id) =>
        set((state) => ({
          documentUploadOutbox: state.documentUploadOutbox.filter(
            (i) => i.id !== id,
          ),
        })),
      setLastSyncedAt: (iso: string | null) => set({ lastSyncedAt: iso }),
      setStatus: (status, error) => set({ status, error }),
      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),
      fetchTimeline: async () => {
        set({ status: "loading", error: null });
        try {
          const { getTimeline } = await import("../api/timeline");
          const response = await getTimeline();
          const formatTitle = (raw: string) =>
            raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
          set({
            items: response.items.map((item) => ({
              key: item.itemKey,
              title: item.title?.includes("_")
                ? formatTitle(item.title)
                : item.title,
              description: item.summary,
              category: "",
              priority:
                item.priority >= 3
                  ? ("high" as const)
                  : item.priority === 2
                    ? ("medium" as const)
                    : ("low" as const),
              status:
                item.status === "done"
                  ? ("completed" as const)
                  : item.status === "in_progress"
                    ? ("in_progress" as const)
                    : ("pending" as const),
              dueDate: item.dueDate,
              dayOffset: 0,
              deadlineType: ["hard", "recommended", "whenever"].includes(
                item.deadlineType as string,
              )
                ? (item.deadlineType as "hard" | "recommended" | "whenever")
                : "recommended",
            })),
            lastSyncedAt: response.serverTime,
            status: "success",
            error: null,
          });
        } catch (err) {
          set({
            status: "error",
            error:
              err instanceof Error ? err.message : "Unable to load timeline",
          });
        }
      },
    }),
    {
      name: "timeline-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        items: state.items,
        lastSyncedAt: state.lastSyncedAt,
        documentStatuses: state.documentStatuses,
        documentAttachments: state.documentAttachments,
        documentUploadOutbox: state.documentUploadOutbox,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
