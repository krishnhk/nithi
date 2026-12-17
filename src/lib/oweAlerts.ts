import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { owedItems, personBalance } from '../domain/people';
import type { LedgerEntry, Person } from '../domain/types';
import { inr } from '../ui/format';

const native = Platform.OS !== 'web', PREFIX = 'owe-', AFTER_DAYS = 14, AT_HOUR = 10;
const dayStart = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };

/** Next time a "they owe you" notification should fire: 14 days after the oldest unpaid item at 10:00, or the next 10:00 if that has passed. */
export function nextAlertAt(oldest: string, now = new Date()): Date {
  const due = dayStart(oldest); due.setDate(due.getDate() + AFTER_DAYS); due.setHours(AT_HOUR, 0, 0, 0);
  if (due.getTime() > now.getTime()) return due;
  const next = new Date(now); next.setHours(AT_HOUR, 0, 0, 0);
  if (next.getTime() <= now.getTime() + 60_000) next.setDate(next.getDate() + 1);
  return next;
}

/** Replaces the scheduled "X has owed you" notifications to match the current ledger. Anyone who has owed for 14+ days gets one. */
export async function syncOweAlerts(people: Person[], ledger: LedgerEntry[]) {
  if (!native) return;
  const wanted = people.map(p => ({ p, bal: personBalance(ledger, p.id), oldest: owedItems(ledger, p.id).map(e => e.date).sort()[0] })).filter(x => x.bal > 0 && x.oldest);
  const old = (await Notifications.getAllScheduledNotificationsAsync()).filter(n => n.identifier.startsWith(PREFIX));
  await Promise.all(old.map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  if (!wanted.length) return;
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== 'granted') return;
  await Notifications.setNotificationChannelAsync('owed', { name: 'Money owed to you', importance: AndroidImportance.DEFAULT });
  for (const { p, bal, oldest } of wanted) {
    const at = nextAlertAt(oldest), days = Math.round((at.getTime() - dayStart(oldest).getTime()) / 864e5);
    await Notifications.scheduleNotificationAsync({
      identifier: PREFIX + p.id,
      content: { title: `${p.name} owes you ${inr(bal)}`, body: `Pending for ${days} days. Tap to send a reminder.`, data: { personId: p.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'owed' },
    });
  }
}
