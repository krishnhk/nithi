import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { alertPlan, type AlertKind } from '../domain/repeat';
import type { Repeat } from '../domain/types';
import { inr } from '../ui/format';

const native = Platform.OS !== 'web', PREFIX = 'rep-';

const TEXT: Record<AlertKind, (r: Repeat) => { title: string; body: string }> = {
  before: r => ({ title: `${r.title} is due tomorrow`, body: `${inr(r.amount)}${r.auto ? ' will be added when you open nithi.' : '. Open nithi to add or skip it.'}` }),
  due: r => ({ title: `${r.title} is due today`, body: r.auto ? `${inr(r.amount)} will be added when you open nithi.` : `${inr(r.amount)}. Open nithi to add or skip it.` }),
  late: r => ({ title: `${r.title} is still waiting`, body: `${inr(r.amount)} was due. Open nithi to add or skip it.` }),
};

/** Keeps the reminders of every active repeat up to date: the day before, the day itself, and for ones that wait for you the morning after. Automatic ones are added when the app is opened; the others wait to be added or skipped. */
export async function syncRepeatAlerts(repeats: Repeat[]) {
  if (!native) return;
  const wanted = repeats.filter(r => r.active).flatMap(r => alertPlan(r).map(p => ({ r, ...p })));
  const old = (await Notifications.getAllScheduledNotificationsAsync()).filter(n => n.identifier.startsWith(PREFIX));
  await Promise.all(old.map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (!wanted.length) return;
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return;
  // eslint-disable-next-line import/namespace -- same as the other notification files: the rule can't see this enum
  await Notifications.setNotificationChannelAsync('repeats', { name: 'Repeating transactions', importance: Notifications.AndroidImportance.DEFAULT });
  for (const { r, kind, at } of wanted) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${PREFIX}${r.id}-${kind}`,
      content: TEXT[kind](r),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'repeats' },
    });
  }
}
