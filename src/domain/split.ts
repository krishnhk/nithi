/** Split maths, to the paisa. Index 0 is always "me", so any leftover paise land on me. */
export type SplitMode = 'equal' | 'exact' | 'shares';
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
/** Money as whole paise, so the sums stay exact. */
const paise = (n: number) => Math.round(n * 100);
const rupees = (p: number) => p / 100;

export function equalSplit(total: number, n: number): number[] {
  const t = paise(total), each = Math.floor(t / n), out = Array<number>(n).fill(each);
  out[0] += t - each * n;
  return out.map(rupees);
}
export function weightedSplit(total: number, weights: number[]): number[] {
  const t = paise(total), w = weights.map(x => Math.min(9, Math.max(1, Math.round(x)))), all = sum(w);
  const out = w.map(x => Math.floor((t * x) / all));
  out[0] += t - sum(out);
  return out.map(rupees);
}
/** Positive: still to assign. Negative: amount over the total. Zero: exact split is valid. */
export const exactDiff = (total: number, amounts: number[]) => rupees(paise(total) - sum(amounts.map(paise)));
