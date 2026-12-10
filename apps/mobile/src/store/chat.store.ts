import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type MessageStatus = "sent" | "pending" | "error";
export type ChatAnswerKind = "verified" | "suggestion" | "unknown";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: string[];
  sourceUrls?: string[];
  answerKind?: ChatAnswerKind;
  packVerifiedOn?: string;
  status: MessageStatus;
  createdAt: string;
}

export interface ChatOutboxItem {
  id: string;
  text: string;
  createdAt: string;
}

interface ChatState {
  messages: ChatMessage[];
  outbox: ChatOutboxItem[];
  historyLoaded: boolean;

  addMessage: (msg: ChatMessage) => void;
  updateMessage: (id: string, patch: Partial<ChatMessage>) => void;
  setMessages: (msgs: ChatMessage[]) => void;
  setHistoryLoaded: (loaded: boolean) => void;

  enqueue: (item: ChatOutboxItem) => void;
  dequeue: (id: string) => void;
  clearOutbox: () => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      messages: [],
      outbox: [],
      historyLoaded: false,

      addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),

      updateMessage: (id, patch) =>
        set((s) => ({
          messages: s.messages.map((m) =>
            m.id === id ? { ...m, ...patch } : m,
          ),
        })),

      setMessages: (msgs) => set({ messages: msgs }),

      setHistoryLoaded: (loaded) => set({ historyLoaded: loaded }),

      enqueue: (item) => set((s) => ({ outbox: [...s.outbox, item] })),

      dequeue: (id) =>
        set((s) => ({ outbox: s.outbox.filter((i) => i.id !== id) })),

      clearOutbox: () => set({ outbox: [] }),
    }),
    {
      name: "chat-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        messages: s.messages,
        outbox: s.outbox,
        historyLoaded: s.historyLoaded,
      }),
    },
  ),
);
