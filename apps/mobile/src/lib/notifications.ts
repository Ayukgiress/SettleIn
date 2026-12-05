import { Platform } from 'react-native';
import * as Device from 'expo-device';
import type * as NotificationsType from 'expo-notifications';
import type { NotificationRequestInput } from 'expo-notifications';
import { reminderSchedule } from './dates';

const MAX_IOS_PENDING = 64;
let pushRegistrationPromise: Promise<string | null> | null = null;

async function getNotifications(): Promise<typeof NotificationsType> {
  return import('expo-notifications');
}

export function isNotificationSupported(): boolean {
  return Platform.OS !== 'web';
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!isNotificationSupported()) return false;
  const Notifications = await getNotifications();
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;
  const result = await Notifications.requestPermissionsAsync();
  return result.granted === true;
}

export async function cancelAllNotifications(): Promise<void> {
  if (!isNotificationSupported()) return;
  const Notifications = await getNotifications();
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export function registerForPushNotifications(): Promise<string | null> {
  if (pushRegistrationPromise) return pushRegistrationPromise;
  pushRegistrationPromise = registerPushToken().finally(() => {
    pushRegistrationPromise = null;
  });
  return pushRegistrationPromise;
}

async function registerPushToken(): Promise<string | null> {
  if (!isNotificationSupported()) return null;
  if (!Device.isDevice) return null;

  const granted = await ensureNotificationPermission();
  if (!granted) return null;

  const Notifications = await getNotifications();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'SettleIn',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync();

  const { useSettingsStore } = await import('../store/settings.store');
  const { registerPushToken } = await import('../api/profile');
  const deviceId = useSettingsStore.getState().deviceId;
  await registerPushToken(token, deviceId);
  useSettingsStore.getState().setPushToken(token);

  return token;
}

export function setupNotificationHandler(router: { push: (href: string) => void }): () => void {
  if (!isNotificationSupported()) return () => {};

  let cleanup = () => {};

  getNotifications().then((Notifications) => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown>;
      if (data?.screen === 'community' && typeof data.search === 'string') {
        router.push(`/(tabs)/community?search=${encodeURIComponent(data.search)}`);
      } else if (data?.itemKey && typeof data.itemKey === 'string') {
        router.push(`/item/${data.itemKey}`);
      } else {
        router.push('/(tabs)');
      }
    });

    cleanup = () => sub.remove();
  });

  return () => cleanup();
}

export async function scheduleReminders(dueDates: string[]): Promise<void> {
  if (!isNotificationSupported()) return;
  const granted = await ensureNotificationPermission();
  if (!granted) return;

  const Notifications = await getNotifications();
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
