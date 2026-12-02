import type { TimelineEntry } from '../store/timeline.store';
import { apiFetch } from '../api/client';
import { useOutboxStore } from '../store/outbox.store';
import { useTimelineStore } from '../store/timeline.store';

export type SyncChange = {
  type: 'item_status' | 'document_status';
  key: string;
  status: string;
  client_updated_at: string;
};

export async function flushOutbox(): Promise<boolean> {
  const changes = useOutboxStore.getState().changes;
  if (changes.length === 0) return true;

  const body = {
    items: changes
      .filter((c) => c.type === 'item_status')
      .map((c) => ({ key: c.payload.key, status: c.payload.status })),
    documents: changes
      .filter((c) => c.type === 'document_status')
      .map((c) => ({ key: c.payload.key, status: c.payload.status })),
  };

  const res = await apiFetch<{ items?: TimelineEntry[] }>('/me/sync', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  if (res.items) {
    useTimelineStore.getState().setItems(res.items);
  }
  useOutboxStore.getState().clearChanges();
  return true;
}
