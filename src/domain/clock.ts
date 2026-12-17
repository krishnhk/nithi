const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Today's date on the device (local time) as YYYY-MM-DD. A live binding: `refreshToday()` moves it when the day changes. */
export let TODAY = iso(new Date());
/** Today's date right now. */
export const todayNow = () => iso(new Date());
/** Brings TODAY up to date. Returns true when the day has changed since the last call. */
export function refreshToday(): boolean { const n = todayNow(); if (n === TODAY) return false; TODAY = n; return true; }
/** Milliseconds until the next local midnight (plus a second of slack). */
export const msToMidnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime() - n.getTime() + 1000; };
