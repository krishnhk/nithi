import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const native = Platform.OS !== 'web', DAILY = 'daily-log';
if (native) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });

/** Schedules (replacing any earlier one) a daily local reminder. Returns false if notification permission was refused. */
export async function scheduleDaily(hhmm: string): Promise<boolean> {
  if (!native) return false;
  await Notifications.setNotificationChannelAsync('daily', { name: 'Daily reminder', importance: Notifications.AndroidImportance.HIGH });
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return false;
  await Notifications.cancelScheduledNotificationAsync(DAILY).catch(() => {});
  const [hour, minute] = hhmm.split(':').map(Number);
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY,
    content: { title: 'Log today’s spending', body: 'Take a moment to add today’s expenses in nithi.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'daily' },
  });
  return true;
}

export async function cancelDaily() { if (native) await Notifications.cancelScheduledNotificationAsync(DAILY).catch(() => {}); }

/** The reminder time already scheduled on the device ("HH:mm"), or null. The store is in memory, so Settings reads this on open. */
export async function scheduledTime(): Promise<string | null> {
  if (!native) return null;
  const list = await Notifications.getAllScheduledNotificationsAsync();
  const tr: any = list.find(n => n.identifier === DAILY)?.trigger; if (!tr || typeof tr.hour !== 'number') return null;
  return `${String(tr.hour).padStart(2, '0')}:${String(tr.minute ?? 0).padStart(2, '0')}`;
}
