import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { NotificationRequestInput } from 'expo-notifications';
import { reminderSchedule } from './dates';

const MAX_IOS_PENDING = 64;

export function isNotificationSupported(): boolean {
  return Platform.OS !== 'web';
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;
  const result = await Notifications.requestPermissionsAsync();
  return result.granted === true;
}

export async function cancelAllNotifications(): Promise<void> {
  if (!isNotificationSupported()) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleReminders(dueDates: string[]): Promise<void> {
  if (!isNotificationSupported()) return;
  const granted = await ensureNotificationPermission();
  if (!granted) return;

  await Notifications.cancelAllScheduledNotificationsAsync();

  const requests: NotificationRequestInput[] = dueDates.flatMap((dueDate) =>
    reminderSchedule(dueDate).map(({ offset, at }) => ({
      identifier: `settlein-${dueDate}-d${offset}`,
      content: {
        title: `SettleIn — due in ${offset} day${offset === 1 ? '' : 's'}`,
        body: 'A checklist item is coming up. Open SettleIn to review it.',
        data: { dueDate },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
    }))
  );

  const ordered = requests.sort(
    (a, b) => (a.trigger as { date: Date }).date.getTime() - (b.trigger as { date: Date }).date.getTime(),
  );
  const toSchedule = Platform.OS === 'ios' ? ordered.slice(0, MAX_IOS_PENDING) : ordered;

  for (const request of toSchedule) {
    await Notifications.scheduleNotificationAsync(request);
  }
}
