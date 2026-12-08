/** Split maths. Whole rupees only. Index 0 is always "me", so any leftover rupees land on me. */
export type SplitMode = 'equal' | 'exact' | 'shares';
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

export function equalSplit(total: number, n: number): number[] {
  const each = Math.floor(total / n), out = Array<number>(n).fill(each);
  out[0] += total - each * n;
  return out;
}
export function weightedSplit(total: number, weights: number[]): number[] {
  const w = weights.map(x => Math.min(9, Math.max(1, Math.round(x)))), all = sum(w);
  const out = w.map(x => Math.floor((total * x) / all));
  out[0] += total - sum(out);
  return out;
}
/** Positive: rupees still to assign. Negative: amount over the total. Zero: exact split is valid. */
export const exactDiff = (total: number, amounts: number[]) => total - sum(amounts);
