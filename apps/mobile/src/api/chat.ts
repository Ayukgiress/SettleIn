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

export interface ChatHistoryResponse {
  messages: Array<{
    id: string;
    role: 'user' | 'assistant';
    content: string;
    sources?: string[];
    createdAt: string;
  }>;
}

export function askChat(data: ChatRequest) {
  return apiFetch<ChatResponse>('/chat/ask', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function getChatHistory() {
  return apiFetch<ChatHistoryResponse>('/chat/history');
}

export function sendMessage(data: ChatRequest) {
  return apiFetch<ChatResponse>('/chat/ask', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}