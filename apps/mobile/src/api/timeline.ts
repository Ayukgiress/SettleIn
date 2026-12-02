import { apiFetch } from './client';

export interface TimelineItem {
  key: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in_progress' | 'completed';
  dayOffset: number;
  documents: TimelineDocument[];
}

export interface TimelineDocument {
  key: string;
  title: string;
  type: 'have' | 'need';
  status: 'pending' | 'completed';
}

export interface TimelineResponse {
  items: TimelineItem[];
  arrivalDate: string;
}

export function getTimeline() {
  return apiFetch<TimelineResponse>('/me/timeline');
}

export interface SyncRequest {
  items: { key: string; status: string }[];
  documents: { key: string; status: string }[];
}

export function sync(data: SyncRequest) {
  return apiFetch<void>('/me/sync', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}