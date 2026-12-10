export interface Currency { code: string; name: string; symbol: string; locale: string; decimals: number }

/** Currencies the app can show. Amounts are only formatted with the chosen symbol; nothing is converted. */
export const CURRENCIES: Currency[] = [
  { code: 'INR', name: 'Indian rupee', symbol: '₹', locale: 'en-IN', decimals: 2 },
  { code: 'USD', name: 'US dollar', symbol: '$', locale: 'en-US', decimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', locale: 'en-IE', decimals: 2 },
  { code: 'GBP', name: 'British pound', symbol: '£', locale: 'en-GB', decimals: 2 },
  { code: 'AED', name: 'UAE dirham', symbol: 'AED ', locale: 'en-AE', decimals: 2 },
  { code: 'SAR', name: 'Saudi riyal', symbol: 'SAR ', locale: 'en-SA', decimals: 2 },
  { code: 'SGD', name: 'Singapore dollar', symbol: 'S$', locale: 'en-SG', decimals: 2 },
  { code: 'AUD', name: 'Australian dollar', symbol: 'A$', locale: 'en-AU', decimals: 2 },
  { code: 'CAD', name: 'Canadian dollar', symbol: 'C$', locale: 'en-CA', decimals: 2 },
  { code: 'JPY', name: 'Japanese yen', symbol: '¥', locale: 'ja-JP', decimals: 0 },
];
export const DEFAULT_CURRENCY = 'INR';
export const currencyOf = (code?: string): Currency => CURRENCIES.find(c => c.code === code) ?? CURRENCIES[0];

/** `1,24,300` style grouping for rupees, the local grouping for the others. `sign` adds a + to positive amounts. */
export function money(n: number, code?: string, sign = false): string {
  const c = currencyOf(code);
  return `${n < 0 ? '−' : sign ? '+' : ''}${c.symbol}${Math.abs(n).toLocaleString(c.locale, { maximumFractionDigits: c.decimals })}`;
}
