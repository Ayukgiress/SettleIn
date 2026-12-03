import { syncTimeline } from '../api/timeline';
import type { SyncResponse } from '../api/timeline';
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
    changes: changes
      .filter((c) => c.type === 'item_status')
      .map((c) => ({
        itemKey: c.payload.key,
        status: c.payload.status as 'not_started' | 'in_progress' | 'done',
        clientUpdatedAt: c.payload.client_updated_at,
      })),
    documents: changes
      .filter((c) => c.type === 'document_status')
      .map((c) => {
        const [itemKey, documentKey] = c.payload.key.split(':');
        return {
          itemKey,
          documentKey,
          state: c.payload.status as 'have' | 'need',
          clientUpdatedAt: c.payload.client_updated_at,
        };
      }),
  };

  const res: SyncResponse = await syncTimeline(body);

  if (res.timeline?.length) {
    const formatTitle = (raw: string) =>
      raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    useTimelineStore.getState().setItems(
      res.timeline.map((item) => ({
        key: item.itemKey,
        title: item.title?.includes('_') ? formatTitle(item.title) : item.title,
        description: item.summary,
        category: '',
        priority: item.priority >= 3 ? 'high' as const : item.priority === 2 ? 'medium' as const : 'low' as const,
        status: item.status === 'done' ? 'completed' as const : item.status === 'in_progress' ? 'in_progress' as const : 'pending' as const,
        dueDate: item.dueDate,
        dayOffset: 0,
      })),
    );
  }
  useOutboxStore.getState().clearChanges();
  return true;
}
