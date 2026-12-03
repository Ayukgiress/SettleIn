import { useTimelineStore } from '../store/timeline.store';
import { scheduleReminders, cancelAllNotifications } from '../lib/notifications';
import { startOfDay } from '../lib/dates';

export function useReminders() {
  const items = useTimelineStore((s) => s.items);

  async function schedule(itemsOverride?: typeof items): Promise<void> {
    const list = itemsOverride ?? items;
    const dueDates = list
      .filter((item) => item.status !== 'completed')
      .map((item) => item.dueDate)
      .filter((date) => new Date(date) >= startOfDay(new Date()));
    await scheduleReminders(dueDates);
  }

  async function cancelAll(): Promise<void> {
    await cancelAllNotifications();
  }

  return { schedule, cancelAll };
}
