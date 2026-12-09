const pad = (n: number) => String(n).padStart(2, '0');
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
export const monthOf = (iso: string) => iso.slice(0, 7);
export function monthBounds(key: string): [string, string] {
  const [y, m] = key.split('-').map(Number);
  return [ymd(y, m, 1), ymd(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate())];
}
export function shiftMonth(key: string, n: number) {
  const [y, m] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}`;
}
export const mLabel = (key: string) => { const [y, m] = key.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const dayIdx = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
export const diffDays = (a: string, b: string) => dayIdx(b) - dayIdx(a);
export function fdate(iso: string, f = 'DD MMM YYYY') {
  const [y, m, d] = iso.split('-').map(Number);
  if (f === 'DD/MM/YYYY') return `${pad(d)}/${pad(m)}/${y}`;
  if (f === 'MM/DD/YYYY') return `${pad(m)}/${pad(d)}/${y}`;
  if (f === 'YYYY-MM-DD') return iso;
  return `${pad(d)} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
}
/** "09 Dec" for this year, "09 Dec 2025" for any other. */
export function fdateShort(iso: string, thisYear: number = new Date().getFullYear()) { return +iso.slice(0, 4) === thisYear ? fdate(iso).slice(0, 6) : fdate(iso); }
export const mShort = (key: string) => { const [y, m] = key.split('-').map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${y}`; };
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** e.g. "Monday, 7 December" */
export const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${DOW[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${MONTHS[m - 1]}`; };
/** "Today", "Yesterday", otherwise e.g. "Fri, 04 Dec". */
export function dayLabel(iso: string, today: string) {
  if (iso === today) return 'Today';
  const y = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10) - 1)).toISOString().slice(0, 10);
  if (iso === y) return 'Yesterday';
  const [yy, m, d] = iso.split('-').map(Number);
  return `${DOW[new Date(Date.UTC(yy, m - 1, d)).getUTCDay()].slice(0, 3)}, ${String(d).padStart(2, '0')} ${MONTHS[m - 1].slice(0, 3)}${yy !== +today.slice(0, 4) ? ' ' + yy : ''}`;
}

/* ---- time of day: stored as 24h "HH:mm", shown in 12h ---- */
export function to12(hhmm: string) { const [h, m] = hhmm.split(':').map(Number); return { h: h % 12 === 0 ? 12 : h % 12, m, pm: h >= 12 }; }
export function from12(h: number, m: number, pm: boolean) { return `${String((h % 12) + (pm ? 12 : 0)).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
export function fmtTime(hhmm: string) { const t = to12(hhmm); return `${t.h}:${String(t.m).padStart(2, '0')} ${t.pm ? 'PM' : 'AM'}`; }
export function nowHHmm() { const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; }
