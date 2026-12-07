import { apiFetch } from './client';

export interface CommunityAnswer {
  id: string;
  body: string;
  authorName: string;
  isVerified: boolean;
  upvotes: number;
  downvotes: number;
  userVote: 1 | -1 | null;
  createdAt: string;
}

export interface CommunityQuestion {
  id: string;
  title: string;
  body: string;
  tags: string[];
  authorName: string;
  upvotes: number;
  userVoted: boolean;
  answers: CommunityAnswer[];
  createdAt: string;
}

export interface QuestionsResponse {
  questions: CommunityQuestion[];
  total: number;
}

export function getQuestions(params?: { tag?: string; search?: string; page?: number }) {
  const qs = new URLSearchParams();
  if (params?.tag) qs.set('tag', params.tag);
  if (params?.search) qs.set('search', params.search);
  if (params?.page) qs.set('page', String(params.page));
  const query = qs.toString();
  return apiFetch<QuestionsResponse>(`/community/questions${query ? `?${query}` : ''}`);
}

export function submitQuestion(data: { title: string; body: string; tags: string[] }) {
  return apiFetch<CommunityQuestion>('/community/questions', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function voteQuestion(questionId: string) {
  return apiFetch<{ upvotes: number; userVoted: boolean }>(
    `/community/questions/${questionId}/vote`,
    { method: 'POST' },
  );
}

export function voteAnswer(answerId: string, vote: 1 | -1 | 0) {
  return apiFetch<{ upvotes: number; downvotes: number; userVote: 1 | -1 | null }>(
    `/community/answers/${answerId}/vote`,
    { method: 'POST', body: JSON.stringify({ vote }) },
  );
}

export function submitAnswer(questionId: string, body: string) {
  return apiFetch<CommunityAnswer>(`/community/questions/${questionId}/answers`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}
