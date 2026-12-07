import { monthBounds, mLabel } from './dates';

export type RangeKey = 'month' | 'year' | 'all';
export const RANGES: { key: RangeKey; label: string }[] = [{ key: 'month', label: 'Month' }, { key: 'year', label: 'Year' }, { key: 'all', label: 'All time' }];

/** Inclusive [from, to] ISO dates for a range around an anchor month ("YYYY-MM"). */
export function rangeOf(key: RangeKey, anchor: string): [string, string] {
  if (key === 'month') return monthBounds(anchor);
  if (key === 'year') return [`${anchor.slice(0, 4)}-01-01`, `${anchor.slice(0, 4)}-12-31`];
  return ['0000-01-01', '9999-12-31'];
}
export const rangeLabel = (key: RangeKey, anchor: string) => (key === 'month' ? mLabel(anchor) : key === 'year' ? anchor.slice(0, 4) : 'All time');
export const RANGE_LABELS = RANGES.map(r => r.label) as readonly string[];
