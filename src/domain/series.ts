import type { Category, Txn } from './types';
import { TODAY } from './clock';
import { catMatch, myShare, txnsIn } from './calc';
import { MONTHS, ymd } from './dates';
import { RangeKey, rangeOf } from './ranges';

export interface Point { key: string; label: string; full: string; value: number }

/** Transactions for one category (and its subcategories) in a period, plus a chart series that fits the period. */
export function categoryView(txns: Txn[], cats: Category[], catId: string, range: RangeKey, anchor: string) {
  const cat = cats.find(c => c.id === catId);
  const kind = cat?.kind === 'income' ? 'income' : 'expense';
  const [from, to] = rangeOf(range, anchor);
  const list = txnsIn(txns, from, to).filter(t => t.type === kind && catMatch(cats, t.categoryId, catId)).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const sumWhere = (pred: (t: Txn) => boolean) => list.filter(pred).reduce((s, t) => s + myShare(t), 0);
  const points: Point[] = [];
  if (range === 'month') {
    const [y, m] = anchor.split('-').map(Number), last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let d = 1; d <= last; d++) { const iso = ymd(y, m, d); points.push({ key: iso, label: String(d), full: `${d} ${MONTHS[m - 1]}`, value: sumWhere(t => t.date === iso) }); }
  } else if (range === 'year') {
    const y = anchor.slice(0, 4);
    MONTHS.forEach((name, i) => { const key = `${y}-${String(i + 1).padStart(2, '0')}`; points.push({ key, label: name.slice(0, 3), full: `${name} ${y}`, value: sumWhere(t => t.date.startsWith(key)) }); });
  } else {
    const now = +TODAY.slice(0, 4), dataFirst = txns.length ? Math.min(...txns.map(t => +t.date.slice(0, 4))) : now;
    const first = Math.min(dataFirst, now - 4); // always show at least the last five years
    for (let y = first; y <= now; y++) points.push({ key: String(y), label: String(y), full: String(y), value: sumWhere(t => t.date.startsWith(String(y))) });
  }
  return { cat, kind, list, points, total: list.reduce((s, t) => s + myShare(t), 0) };
}
