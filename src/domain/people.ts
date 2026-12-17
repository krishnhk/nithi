import type { LedgerEntry, Person } from './types';
import { tidy } from './tidy';

/** Positive: they owe me. Negative: I owe them. Zero: settled. */
export const personBalance = (ledger: LedgerEntry[], id: string) => tidy(ledger.filter(e => e.personId === id).reduce((s, e) => s + e.amount, 0));

export function ledgerTotals(ledger: LedgerEntry[], people: Person[]) {
  let owed = 0, owe = 0;
  people.forEach(p => { const b = personBalance(ledger, p.id); if (b > 0) owed += b; else owe -= b; });
  return { owed, owe };
}
const dayNum = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;
/** Days since the oldest expense a friend still owes me for (0 when they owe nothing). */
export function oldestOwedDays(ledger: LedgerEntry[], id: string, today: string) {
  if (personBalance(ledger, id) <= 0) return 0;
  const dates = ledger.filter(e => e.personId === id && e.kind !== 'settle' && e.amount > 0).map(e => e.date).sort();
  return dates.length ? Math.max(0, dayNum(today) - dayNum(dates[0])) : 0;
}
export const owedItems = (ledger: LedgerEntry[], id: string) => ledger.filter(e => e.personId === id && e.kind !== 'settle' && e.amount > 0);
