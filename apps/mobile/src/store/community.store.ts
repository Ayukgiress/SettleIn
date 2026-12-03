import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { CommunityQuestion } from '../api/community';

interface CommunityState {
  questions: CommunityQuestion[];
  status: 'idle' | 'loading' | 'success' | 'error';
  error: string | null;

  setQuestions: (questions: CommunityQuestion[]) => void;
  upsertQuestion: (question: CommunityQuestion) => void;
  applyVote: (answerId: string, upvotes: number, downvotes: number, userVote: 1 | -1 | null) => void;
  setStatus: (status: CommunityState['status'], error?: string | null) => void;
}

export const useCommunityStore = create<CommunityState>()(
  persist(
    (set) => ({
      questions: [],
      status: 'idle',
      error: null,

      setQuestions: (questions) => set({ questions }),

      upsertQuestion: (question) =>
        set((s) => {
          const exists = s.questions.some((q) => q.id === question.id);
          return {
            questions: exists
              ? s.questions.map((q) => (q.id === question.id ? question : q))
              : [question, ...s.questions],
          };
        }),

      applyVote: (answerId, upvotes, downvotes, userVote) =>
        set((s) => ({
          questions: s.questions.map((q) => ({
            ...q,
            answers: q.answers.map((a) =>
              a.id === answerId ? { ...a, upvotes, downvotes, userVote } : a,
            ),
          })),
        })),

      setStatus: (status, error = null) => set({ status, error }),
    }),
    {
      name: 'community-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ questions: s.questions }),
    },
  ),
);
