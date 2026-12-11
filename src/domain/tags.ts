import type { Txn } from './types';
import { myShare } from './calc';

/** Tags are plain labels: trimmed, spaces collapsed, lower-cased, no leading #. */
export const normTag = (s: string) => s.trim().replace(/^#+/, '').replace(/\s+/g, ' ').toLowerCase().slice(0, 24);

export const cleanTags = (l: string[] | undefined) => [...new Set((l ?? []).map(normTag).filter(Boolean))];

/** Every tag in use, most used first. */
export function allTags(txns: Txn[]) {
  const m = new Map<string, number>();
  txns.forEach(t => (t.tags ?? []).forEach(g => m.set(g, (m.get(g) ?? 0) + 1)));
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
}

/** Totals per tag for one kind. A transaction with several tags counts under each; untagged ones go under "No tag". Loans are left out like everywhere in reports. */
export function byTag(l: Txn[], type: 'income' | 'expense') {
  const m: Record<string, number> = {};
  l.forEach(t => {
    if (t.type !== type || t.loanWith) return;
    const g = t.tags?.length ? t.tags : [''];
    g.forEach(k => { m[k] = (m[k] ?? 0) + myShare(t); });
  });
  return Object.entries(m).map(([id, value]) => ({ id, value, name: id || 'No tag' })).sort((a, b) => b.value - a.value);
}
