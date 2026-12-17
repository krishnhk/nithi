import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

const native = Platform.OS !== 'web', DAILY = 'daily-log-';
if (native) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });

/** Fixed times of the day for the spending reminder. */
export const REMINDER_HOURS = [10, 14, 18, 22];
export const REMINDER_LABEL = '10 AM, 2 PM, 6 PM, 10 PM';
const BODY: Record<number, string> = {
  10: 'Spent anything this morning? Add it to nithi.',
  14: 'Lunch or a quick buy? Log it while you remember.',
  18: 'Evening check: add today’s expenses so far.',
  22: 'Before bed, make sure today’s spending is logged.',
};

/** Schedules the four daily reminders (replacing any earlier ones). Returns false if notification permission was refused. */
export async function scheduleDaily(): Promise<boolean> {
  if (!native) return false;
  await Notifications.setNotificationChannelAsync('daily', { name: 'Daily reminder', importance: AndroidImportance.HIGH });
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return false;
  await cancelDaily();
  // A single daily reminder scheduled by an older version has no known id: clear any leftover repeating one.
  for (const n of await Notifications.getAllScheduledNotificationsAsync()) if (!n.identifier.startsWith('owe-') && (n.trigger as { type?: string } | null)?.type === 'daily') await Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {});
  for (const hour of REMINDER_HOURS) {
    await Notifications.scheduleNotificationAsync({
      identifier: DAILY + hour,
      content: { title: 'Log today’s spending', body: BODY[hour] },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: 'daily' },
    });
  }
  return true;
}

export async function cancelDaily() { if (native) await Promise.all(REMINDER_HOURS.map(h => Notifications.cancelScheduledNotificationAsync(DAILY + h).catch(() => {}))); }

/** Whether the daily reminders are already scheduled on the device. The store is in memory, so Settings checks this on open. */
export async function remindersScheduled(): Promise<boolean> {
  if (!native) return false;
  const list = await Notifications.getAllScheduledNotificationsAsync();
  return list.some(n => n.identifier.startsWith(DAILY));
}
