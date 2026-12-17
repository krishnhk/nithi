import type { Account, Category, LedgerEntry, Txn } from './types';
import { tidy } from './tidy';

/** What a transaction counts for in reports: your share when it was split with friends, else the full amount. */
export const myShare = (t: Txn) => t.myShare ?? t.amount;
export const sumT = (l: Txn[], type: Txn['type']) => tidy(l.filter(t => t.type === type && !t.loanWith).reduce((s, t) => s + myShare(t), 0));
export const txnsIn = (txns: Txn[], from: string, to: string) => txns.filter(t => t.date >= from && t.date <= to);

function effectOn(t: Txn, id: string) {
  if (t.type === 'transfer') return (t.accountId === id ? -t.amount : 0) + (t.toAccountId === id ? t.amount : 0);
  if (t.accountId !== id) return 0; // also skips expenses a friend paid (no account of mine)
  return t.type === 'expense' ? -t.amount : t.amount;
}
/** Settling up with a friend moves money in or out of an account but is not income or an expense. */
const settledEffect = (ledger: LedgerEntry[], id: string) => ledger.reduce((s, e) => (e.kind === 'settle' && e.accountId === id ? s - e.amount : s), 0);
export const balanceOf = (a: Account, txns: Txn[], ledger: LedgerEntry[] = []) => tidy(txns.reduce((b, t) => b + effectOn(t, a.id), a.opening) + settledEffect(ledger, a.id));
/** True when nothing has ever been recorded on the account: no transactions in or out, and no settle-ups. Only such an account can be deleted. */
export const accountIsEmpty = (id: string, txns: Txn[], ledger: LedgerEntry[] = []) => !txns.some(t => t.accountId === id || t.toAccountId === id) && !ledger.some(e => e.accountId === id);
export const totalBalance = (accts: Account[], txns: Txn[], ledger: LedgerEntry[] = []) => tidy(accts.filter(a => !a.archived).reduce((s, a) => s + balanceOf(a, txns, ledger), 0));

export function totals(l: Txn[]) {
  const income = sumT(l, 'income'), expense = sumT(l, 'expense'), savings = income - expense;
  return { income, expense, savings, rate: income > 0 ? Math.round((savings / income) * 100) : 0 };
}
const rootOf = (cats: Category[], id: string) => cats.find(c => c.id === id)?.parentId ?? id;
export const catMatch = (cats: Category[], cid: string | null, fid: string) =>
  !!cid && (cid === fid || cats.find(c => c.id === cid)?.parentId === fid);

export function byCategory(l: Txn[], cats: Category[], type: 'income' | 'expense') {
  const m: Record<string, number> = {};
  l.forEach(t => { if (t.type === type && t.categoryId && !t.loanWith) { const r = rootOf(cats, t.categoryId); m[r] = (m[r] ?? 0) + myShare(t); } });
  return Object.entries(m).map(([id, value]) => ({ id, value, name: cats.find(c => c.id === id)?.name ?? '', color: cats.find(c => c.id === id)?.color ?? '#5B6770' }))
    .sort((a, b) => b.value - a.value);
}

/** What was spent in `list` (already limited to one month) against a budget: everything for the overall one, otherwise that category and its subcategories. Your share of splits, no loans. */
export const budgetSpent = (list: Txn[], cats: Category[], categoryId: string | null) =>
  list.filter(t => t.type === 'expense' && !t.loanWith && (categoryId === null || catMatch(cats, t.categoryId, categoryId))).reduce((n, t) => n + myShare(t), 0);

export type BudgetState = 'ok' | 'near' | 'over';
/** Over at 100%, near at 80%. */
export const budgetState = (spent: number, limit: number): BudgetState => (limit > 0 && spent >= limit ? 'over' : limit > 0 && spent >= limit * 0.8 ? 'near' : 'ok');
