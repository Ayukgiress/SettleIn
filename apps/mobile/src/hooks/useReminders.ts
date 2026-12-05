import { useEffect } from 'react';
import { useTimelineStore } from '../store/timeline.store';
import { useSettingsStore } from '../store/settings.store';
import { useAuthStore } from '../store/auth.store';
import { scheduleReminders, cancelAllNotifications, registerForPushNotifications } from '../lib/notifications';
import { startOfDay } from '../lib/dates';
import { DEMO_MODE } from '../lib/demo';
import { getNotificationPreferences, updateNotificationPreferences } from '../api/profile';

let preferenceSyncPromise: Promise<void> | null = null;

async function persistDirtyPreferences(): Promise<void> {
  while (true) {
    const state = useSettingsStore.getState();
    if (!state.notifPrefsDirty) return;
    const submitted = state.notifPrefs;
    const saved = await updateNotificationPreferences(submitted);
    const latest = useSettingsStore.getState();
    if (latest.notifPrefs !== submitted) continue;
    latest.setNotifPrefs(saved);
    return;
  }
}

async function synchronizePreferences(): Promise<void> {
  if (preferenceSyncPromise) return preferenceSyncPromise;
  preferenceSyncPromise = (async () => {
    const settings = useSettingsStore.getState();
    if (settings.notifPrefsDirty) {
      await persistDirtyPreferences();
    } else {
      const remote = await getNotificationPreferences();
      if (useSettingsStore.getState().notifPrefsDirty) {
        await persistDirtyPreferences();
      } else {
        useSettingsStore.getState().setNotifPrefs(remote);
      }
    }
  })().finally(() => {
    preferenceSyncPromise = null;
  });
  return preferenceSyncPromise;
}

export function useReminders() {
  const items = useTimelineStore((s) => s.items);
  const notifPrefs = useSettingsStore((s) => s.notifPrefs);
  const token = useAuthStore((s) => s.token);

  // Register and sync when an authenticated session becomes available.
  useEffect(() => {
    if (!token || DEMO_MODE) return;
    registerForPushNotifications().catch(() => { /* retry on next launch */ });
    synchronizePreferences().catch(() => { /* retain local preferences offline */ });
  }, [token]);

  async function schedule(itemsOverride?: typeof items): Promise<void> {
    // If dueSoon is disabled, cancel all local reminders and bail.
    if (!notifPrefs.dueSoon) {
      await cancelAllNotifications();
      return;
    }

    const list = itemsOverride ?? items;
    const now = startOfDay(new Date());

    const dueDates = list
      .filter((item) => {
        if (item.status === 'completed') return false;
        const due = new Date(item.dueDate);
        // overdue: past due date — only include if overdue pref is on
        if (due < now) return notifPrefs.overdue;
        return true;
      })
      .map((item) => item.dueDate);

    await scheduleReminders(dueDates);
  }

  async function cancelAll(): Promise<void> {
    await cancelAllNotifications();
  }

  async function savePreferences(): Promise<void> {
    if (!token || DEMO_MODE) return;
    try {
      await persistDirtyPreferences();
    } catch {
      // Keep local changes marked dirty so they can be retried on next launch.
    }
  }

  return { schedule, cancelAll, savePreferences };
}
