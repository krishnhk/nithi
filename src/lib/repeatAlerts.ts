import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { nextDate } from '../domain/repeat';
import type { Repeat } from '../domain/types';
import { inr } from '../ui/format';

const native = Platform.OS !== 'web', PREFIX = 'rep-', AT_HOUR = 9;

/** 9 AM on the given date, or null when that moment has already passed. */
export function alertTime(date: string, now = new Date()): Date | null {
  const [y, m, d] = date.split('-').map(Number), at = new Date(y, m - 1, d, AT_HOUR, 0, 0, 0);
  return at.getTime() > now.getTime() + 60_000 ? at : null;
}

/** Keeps one "due today" notification per active repeat, for its next date at 9 AM. Automatic ones are added when the app is opened; the others wait to be added or skipped. */
export async function syncRepeatAlerts(repeats: Repeat[]) {
  if (!native) return;
  const wanted = repeats.filter(r => r.active).map(r => { const d = nextDate(r); return { r, at: d ? alertTime(d) : null }; }).filter((x): x is { r: Repeat; at: Date } => !!x.at);
  const old = (await Notifications.getAllScheduledNotificationsAsync()).filter(n => n.identifier.startsWith(PREFIX));
  await Promise.all(old.map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (!wanted.length) return;
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return;
  // eslint-disable-next-line import/namespace -- same as the other notification files: the rule can't see this enum
  await Notifications.setNotificationChannelAsync('repeats', { name: 'Repeating transactions', importance: Notifications.AndroidImportance.DEFAULT });
  for (const { r, at } of wanted) {
    await Notifications.scheduleNotificationAsync({
      identifier: PREFIX + r.id,
      content: { title: `${r.title} is due today`, body: r.auto ? `${inr(r.amount)} will be added when you open nithi.` : `${inr(r.amount)}. Open nithi to add or skip it.` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'repeats' },
    });
  }
}
