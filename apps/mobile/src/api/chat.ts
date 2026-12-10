import { apiFetch } from "./client";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  message: string;
  context?: string;
}

export type ChatAnswerKind = "verified" | "suggestion" | "unknown";

export interface ChatResponse {
  answer: string;
  sources: string[];
  fallback: boolean;
  answerKind?: ChatAnswerKind;
  packVerifiedOn?: string;
}

export interface ChatHistoryResponse {
  messages: {
    id: string;
    role: "user" | "assistant";
    content: string;
    sources?: string[];
    answerKind?: ChatAnswerKind;
    packVerifiedOn?: string;
    createdAt: string;
  }[];
}

export function askChat(data: ChatRequest) {
  return apiFetch<ChatResponse>("/chat/ask", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getChatHistory() {
  return apiFetch<ChatHistoryResponse>("/chat/history");
}
