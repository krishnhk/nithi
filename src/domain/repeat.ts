// Schedule maths for repeating transactions. Self-contained so it can be tested with: node --test src/domain/repeat.test.ts
export type Freq = 'daily' | 'weekly' | 'monthly' | 'yearly';
export interface Schedule { freq: Freq; every: number; start: string; lastDay?: boolean; endDate?: string; endCount?: number; done: number }

const pad = (n: number) => String(n).padStart(2, '0');
const dim = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const addDays = (s: string, n: number) => { const [y, m, d] = s.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + n)); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };

/** The date of the k-th occurrence (k = 0 is the start date). Months that are too short use their last day, so "the 31st" never skips February. */
export function occurrence(r: Schedule, k: number): string {
  const every = Math.max(1, Math.floor(r.every) || 1);
  if (r.freq === 'daily') return addDays(r.start, k * every);
  if (r.freq === 'weekly') return addDays(r.start, 7 * every * k);
  const [y, m, d] = r.start.split('-').map(Number), months = (r.freq === 'yearly' ? 12 : 1) * every * k, t = new Date(Date.UTC(y, m - 1 + months, 1)), ty = t.getUTCFullYear(), tm = t.getUTCMonth() + 1, last = dim(ty, tm);
  return iso(ty, tm, r.lastDay && r.freq === 'monthly' ? last : Math.min(d, last));
}

/** True when the k-th occurrence is still inside the end rule. */
const within = (r: Schedule, k: number, date: string) => (r.endCount === undefined || k < r.endCount) && (!r.endDate || date <= r.endDate);

/** The occurrences that are due on or before `today` and not added yet, oldest first. At most `cap`, so a wrong rule can never loop for long. */
export function dueOccurrences(r: Schedule, today: string, cap = 366): { k: number; date: string }[] {
  const out: { k: number; date: string }[] = [];
  for (let k = r.done; out.length < cap; k++) {
    const date = occurrence(r, k);
    if (date > today || !within(r, k, date)) break;
    out.push({ k, date });
  }
  return out;
}

/** The next date that has not been added yet, or null when the rule has ended. */
export function nextDate(r: Schedule): string | null { const date = occurrence(r, r.done); return within(r, r.done, date) ? date : null; }

export type AlertKind = 'before' | 'due' | 'late';
/** The reminders still to come for a rule, each at 9 AM: the day before its next date, on the day, and (only for rules that wait for you) the morning after if it still isn't added. Moments already past are left out. */
export function alertPlan(r: Schedule & { auto?: boolean }, now = new Date(), hour = 9): { kind: AlertKind; date: string; at: Date }[] {
  const d = nextDate(r); if (!d) return [];
  const slots: [AlertKind, string][] = [['before', addDays(d, -1)], ['due', d], ...(r.auto ? [] : [['late', addDays(d, 1)] as [AlertKind, string]])];
  return slots.map(([kind, date]) => { const [y, m, dd] = date.split('-').map(Number); return { kind, date, at: new Date(y, m - 1, dd, hour, 0, 0, 0) }; }).filter(x => x.at.getTime() > now.getTime() + 60_000);
}

const ordinal = (n: number) => { const v = n % 100; return `${n}${v >= 11 && v <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`; };
const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A short plain-English summary, for example "Every month on the 1st" or "Every 2 weeks on Monday". */
export function describe(r: Pick<Schedule, 'freq' | 'every' | 'start' | 'lastDay'>): string {
  const every = Math.max(1, Math.floor(r.every) || 1), [y, m, d] = r.start.split('-').map(Number), dow = DOWL[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  if (r.freq === 'daily') return every === 1 ? 'Every day' : `Every ${every} days`;
  if (r.freq === 'weekly') return every === 1 ? `Every ${dow}` : `Every ${every} weeks on ${dow}`;
  if (r.freq === 'monthly') return `Every ${every === 1 ? 'month' : `${every} months`} on ${r.lastDay ? 'the last day' : `the ${ordinal(d)}`}`;
  return `Every ${every === 1 ? 'year' : `${every} years`} on ${d} ${MON[m - 1]}`;
}

/** What the "Ends" setting says, for example "Never", "After 12 times" or "On 31 Dec 2027" (dates are formatted by the caller). */
export const endsText = (r: Pick<Schedule, 'endDate' | 'endCount'>, fmt: (d: string) => string) => (r.endCount !== undefined ? `After ${r.endCount} ${r.endCount === 1 ? 'time' : 'times'}` : r.endDate ? `On ${fmt(r.endDate)}` : 'Never');
