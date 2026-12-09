import type { LedgerEntry, Person } from './types';

/** Positive: they owe me. Negative: I owe them. Zero: settled. */
export const personBalance = (ledger: LedgerEntry[], id: string) => ledger.filter(e => e.personId === id).reduce((s, e) => s + e.amount, 0);

export function ledgerTotals(ledger: LedgerEntry[], people: Person[]) {
  let owed = 0, owe = 0;
  people.forEach(p => { const b = personBalance(ledger, p.id); if (b > 0) owed += b; else owe -= b; });
  return { owed, owe };
}
const dayNum = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;
/** Days since the oldest expense a friend still owes me for (0 when they owe nothing). */
export function oldestOwedDays(ledger: LedgerEntry[], id: string, today: string) {
  if (personBalance(ledger, id) <= 0) return 0;
  const dates = owedItems(ledger, id).map(e => e.date).sort();
  return dates.length ? Math.max(0, dayNum(today) - dayNum(dates[0])) : 0;
}

/** One due and how much of it has been paid. `left` and `paid` are positive whichever way the money flows. */
export interface DueRow { due: LedgerEntry; paid: number; left: number; done: boolean; payments: LedgerEntry[] }
export function dueRows(ledger: LedgerEntry[], id: string): DueRow[] {
  return ledger.filter(e => e.personId === id && e.kind === 'due').map(due => {
    const payments = ledger.filter(e => e.kind === 'settle' && e.applyTo === due.id).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    const left = Math.max(0, Math.abs(due.amount) - payments.reduce((s, e) => s + Math.abs(e.amount), 0));
    return { due, payments, left, paid: Math.abs(due.amount) - left, done: left === 0 };
  }).sort((a, b) => a.due.date.localeCompare(b.due.date) || a.due.id.localeCompare(b.due.id));
}
/** Things a friend still owes me for: shared expenses, loans and the unpaid part of each due. Amounts are what is left. */
export function owedItems(ledger: LedgerEntry[], id: string): LedgerEntry[] {
  const left = new Map(dueRows(ledger, id).map(r => [r.due.id, r.left]));
  return ledger.filter(e => e.personId === id && e.kind !== 'settle' && e.amount > 0 && (e.kind !== 'due' || (left.get(e.id) ?? 0) > 0))
    .map(e => (e.kind === 'due' ? { ...e, amount: left.get(e.id) ?? e.amount } : e));
}
