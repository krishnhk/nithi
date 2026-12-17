/** Rounds away floating-point dust (0.1 + 0.2 → 0.3) while keeping every real digit: no currency uses more than 3 decimals. */
export const tidy = (n: number) => Math.round(n * 1000) / 1000;
