import { useEffect, useRef } from 'react';
import { useOutboxStore } from '../store/outbox.store';
import { useSettingsStore } from '../store/settings.store';
import { useNetwork } from './useNetwork';
import { flushOutbox, pullRemote } from '../lib/sync';

export function useSync() {
  const { online } = useNetwork();
  const pendingCount = useOutboxStore((s) => s.changes.length);
  const lastSyncedAt = useSettingsStore((s) => s.lastSyncedAt);
  const hasPulled = useRef(false);

  // On first mount when online, pull remote changes from other devices.
  useEffect(() => {
    if (!online || hasPulled.current) return;
    hasPulled.current = true;
    pullRemote().catch(() => { /* non-fatal */ });
  }, [online]);

  async function sync(): Promise<boolean> {
    return flushOutbox();
  }

  return { pending: pendingCount > 0, pendingCount, lastSyncedAt, sync };
}
