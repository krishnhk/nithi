export const ACC_TYPES = ['Savings account', 'Current account', 'Cash', 'Digital wallet', 'Other'] as const;
export type AccountType = (typeof ACC_TYPES)[number];

/** One fixed icon and colour per account type, so accounts of a kind always look alike. */
const STYLE: Record<AccountType, { icon: string; color: string }> = {
  'Savings account': { icon: 'mc:bank', color: '#3B82E8' },
  'Current account': { icon: 'briefcase', color: '#5FA320' },
  Cash: { icon: 'mc:currency-inr', color: '#E3920F' },
  'Digital wallet': { icon: 'smartphone', color: '#8B5CF6' },
  Other: { icon: 'mc:wallet-outline', color: '#64748B' },
};
export const accountStyle = (type: string) => STYLE[type as AccountType] ?? STYLE.Other;
