import { apiFetch } from './client';

export interface TimelineItemResponse {
  itemKey: string;
  title: string;
  summary: string;
  steps: string[];
  documents: Array<{ key: string; title: string; required: boolean }>;
  dueDate: string;
  priority: number;
  status: 'not_started' | 'in_progress' | 'done';
  isOverdue: boolean;
  deadlineType: 'hard' | 'recommended' | 'whenever';
  clientUpdatedAt: string;
}

export interface TimelineResponse {
  items: TimelineItemResponse[];
  serverTime: string;
}

export function getTimeline() {
  return apiFetch<TimelineResponse>('/me/timeline');
}

export interface SyncTimelineChange {
  itemKey: string;
  status: 'not_started' | 'in_progress' | 'done';
  clientUpdatedAt: string;
  deviceId: string;
}

export interface SyncDocumentChange {
  itemKey: string;
  documentKey: string;
  state: 'have' | 'need';
  clientUpdatedAt: string;
  deviceId: string;
}

export interface SyncRequest {
  deviceId: string;
  changes: SyncTimelineChange[];
  documents: SyncDocumentChange[];
}

export interface SyncResponse {
  timeline: TimelineItemResponse[];
  documents: Array<{ itemKey: string; documentKey: string; state: 'have' | 'need'; clientUpdatedAt: string }>;
  serverTime: string;
}

export function syncTimeline(data: SyncRequest) {
  return apiFetch<SyncResponse>('/me/timeline/sync', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function patchTimelineItem(itemKey: string, status: 'not_started' | 'in_progress' | 'done') {
  return apiFetch<void>(`/me/timeline/${itemKey}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, clientUpdatedAt: new Date().toISOString() }),
  });
}

export function updateDocumentMark(itemKey: string, docKey: string, state: 'have' | 'need') {
  return apiFetch<void>(`/me/timeline/documents/${itemKey}/${docKey}`, {
    method: 'PUT',
    body: JSON.stringify({ state, clientUpdatedAt: new Date().toISOString() }),
  });
}