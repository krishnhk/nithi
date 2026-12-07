import type { Account, Category, Txn } from './types';

export const sumT = (l: Txn[], type: Txn['type']) => l.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
export const txnsIn = (txns: Txn[], from: string, to: string) => txns.filter(t => t.date >= from && t.date <= to);

function effectOn(t: Txn, id: string) {
  if (t.type === 'transfer') return (t.accountId === id ? -t.amount : 0) + (t.toAccountId === id ? t.amount : 0);
  if (t.accountId !== id) return 0;
  return t.type === 'expense' ? -t.amount : t.amount;
}
export const balanceOf = (a: Account, txns: Txn[]) => txns.reduce((b, t) => b + effectOn(t, a.id), a.opening);
export const totalBalance = (accts: Account[], txns: Txn[]) => accts.filter(a => !a.archived).reduce((s, a) => s + balanceOf(a, txns), 0);

export function totals(l: Txn[]) {
  const income = sumT(l, 'income'), expense = sumT(l, 'expense'), savings = income - expense;
  return { income, expense, savings, rate: income > 0 ? Math.round((savings / income) * 100) : 0 };
}
const rootOf = (cats: Category[], id: string) => cats.find(c => c.id === id)?.parentId ?? id;
export const catMatch = (cats: Category[], cid: string | null, fid: string) =>
  !!cid && (cid === fid || cats.find(c => c.id === cid)?.parentId === fid);

export function byCategory(l: Txn[], cats: Category[], type: 'income' | 'expense') {
  const m: Record<string, number> = {};
  l.forEach(t => { if (t.type === type && t.categoryId) { const r = rootOf(cats, t.categoryId); m[r] = (m[r] ?? 0) + t.amount; } });
  return Object.entries(m).map(([id, value]) => ({ id, value, name: cats.find(c => c.id === id)?.name ?? '', color: cats.find(c => c.id === id)?.color ?? '#5B6770' }))
    .sort((a, b) => b.value - a.value);
}
