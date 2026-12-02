import { apiFetch } from './client';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  message: string;
  context?: string;
}

export interface ChatResponse {
  answer: string;
  sources: string[];
  fallback: boolean;
}

export function askChat(data: ChatRequest) {
  return apiFetch<ChatResponse>('/chat/ask', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}