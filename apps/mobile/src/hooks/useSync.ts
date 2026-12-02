import { useOutboxStore } from '../store/outbox.store';
import { flushOutbox } from '../lib/sync';

export function useSync() {
  const changes = useOutboxStore((s) => s.changes.length);
  const clearChanges = useOutboxStore((s) => s.clearChanges);

  async function sync(): Promise<boolean> {
    const ok = await flushOutbox();
    if (ok) clearChanges();
    return ok;
  }

  return { pending: changes > 0, sync };
}
