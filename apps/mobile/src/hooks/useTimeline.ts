import { useState, useCallback } from 'react';
import { useTimelineStore } from '../store/timeline.store';
import { useSync } from './useSync';
import { useNetwork } from './useNetwork';
import { startOfDay, daysBetween } from '../lib/dates';

type TimelineGroup = 'overdue' | 'dueSoon' | 'upcoming' | 'done';

export function useTimeline() {
  const items = useTimelineStore((s) => s.items);
  const today = startOfDay(new Date());

  const overdue = items.filter(
    (item) => item.status !== 'completed' && new Date(item.dueDate) < today,
  );
  const dueSoon = items.filter(
    (item) =>
      item.status !== 'completed' &&
      new Date(item.dueDate) >= today &&
      daysBetween(today, new Date(item.dueDate)) <= 7,
  );
  const upcoming = items.filter(
    (item) => item.status !== 'completed' && daysBetween(today, new Date(item.dueDate)) > 7,
  );
  const done = items.filter((item) => item.status === 'completed');

  const groups = { overdue, dueSoon, upcoming, done };

  const total = items.length;
  const doneCount = groups.done.length;

  return { groups, total, done: doneCount };
}

export function useTimelineScreen() {
  const { groups, total, done } = useTimeline();
  const status = useTimelineStore((s) => s.status);
  const error = useTimelineStore((s) => s.error);
  const fetchTimeline = useTimelineStore((s) => s.fetchTimeline);
  const { sync } = useSync();
  const { online } = useNetwork();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (online) {
        await sync();
        await fetchTimeline();
      }
    } finally {
      setRefreshing(false);
    }
  }, [online, sync, fetchTimeline]);

  const retry = useCallback(() => {
    void fetchTimeline();
  }, [fetchTimeline]);

  return { groups, total, done, status, error, refreshing, onRefresh, online, retry };
}

export type { TimelineGroup };
