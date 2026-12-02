import { useState, useCallback, useEffect } from "react";
import { useProfileStore } from "../store/profile.store";
import { usePackStore } from "../store/pack.store";
import { useTimelineStore } from "../store/timeline.store";
import { useNetwork } from "./useNetwork";
import { useReminders } from "./useReminders";
import { useSync } from "./useSync";

type InitStatus = "idle" | "loading" | "ready" | "error";

export function useSessionInit() {
  const [status, setStatus] = useState<InitStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const profile = useProfileStore((s) => s.profile);
  const fetchPack = usePackStore((s) => s.fetchPack);
  const fetchTimeline = useTimelineStore((s) => s.fetchTimeline);
  const setLastSyncedAt = useTimelineStore((s) => s.setLastSyncedAt);
  const { online } = useNetwork();
  const { schedule } = useReminders();
  const { sync } = useSync();

  const init = useCallback(async () => {
    if (!profile) {
      setStatus("idle");
      return;
    }

    const currentPack = usePackStore.getState().pack;
    const currentItems = useTimelineStore.getState().items;
    const hasCache = currentPack !== null && currentItems.length > 0;
    if (hasCache && !online) {
      setStatus("ready");
      return;
    }

    setStatus("loading");
    setError(null);

    try {
      if (online) {
        await fetchPack(profile.country, profile.region);
        await fetchTimeline();
        setLastSyncedAt(new Date().toISOString());
      }

      setStatus("ready");
      await schedule(currentItems);
    } catch (err) {
      const packAfter = usePackStore.getState().pack;
      const itemsAfter = useTimelineStore.getState().items;
      if (packAfter !== null || itemsAfter.length > 0) {
        setStatus("ready");
        setError("Using cached data. Go online to sync.");
      } else {
        setStatus("error");
        setError(
          err instanceof Error ? err.message : "Unable to load your timeline",
        );
      }
    }
  // `schedule` closes over `items`, which `fetchTimeline` updates; including it in
  // deps would retrigger `init` endlessly. `schedule(currentItems)` passes items as
  // an override, so the stale closure is safe.
  },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [
    profile,
    online,
    fetchPack,
    fetchTimeline,
    setLastSyncedAt,
  ]);

  const retry = useCallback(() => {
    void init();
  }, [init]);

  useEffect(() => {
    if (profile) {
      const timer = setTimeout(() => void init(), 0);
      return () => clearTimeout(timer);
    }
  }, [profile, init]);

  useEffect(() => {
    if (!online) return;
    let flushed = false;
    const timer = setTimeout(async () => {
      if (flushed) return;
      flushed = true;
      try {
        await sync();
      } catch {
        // Swallow — sync errors are surfaced by the pull-to-refresh UI.
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [online, sync]);

  return { status, error, init, retry };
}
