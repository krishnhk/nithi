export const ACC_TYPES = ['Savings account', 'Current account', 'Cash', 'Digital wallet', 'Other'] as const;
export type AccountType = (typeof ACC_TYPES)[number];

/** One fixed icon and colour per account type, so accounts of a kind always look alike. */
const STYLE: Record<AccountType, { icon: string; color: string }> = {
  'Savings account': { icon: 'mc:bank', color: '#2B6CB0' },
  'Current account': { icon: 'briefcase', color: '#1B7F47' },
  Cash: { icon: 'mc:currency-inr', color: '#D08A2E' },
  'Digital wallet': { icon: 'smartphone', color: '#9B5DB0' },
  Other: { icon: 'mc:wallet-outline', color: '#5B6770' },
};
export const accountStyle = (type: string) => STYLE[type as AccountType] ?? STYLE.Other;
