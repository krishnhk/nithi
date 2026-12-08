import { inr } from '../ui/format';

export type Tone = 'Friendly' | 'Neutral' | 'Firm';
export const TONES: Tone[] = ['Friendly', 'Neutral', 'Firm'];

/** WhatsApp / clipboard text asking a friend to pay back. Lists the first two items, then "and N more". */
export function remindMessage({ name, balance, items, tone, upi }: { name: string; balance: number; items: { label: string; amount: number }[]; tone: Tone; upi?: string }) {
  const first = { Friendly: `Hi ${name}! Quick reminder about our shared expenses: you owe me ${inr(balance)}.`, Neutral: `Hi ${name}, a reminder that you owe me ${inr(balance)} for shared expenses.`, Firm: `${name}, you still owe me ${inr(balance)} for shared expenses. Please settle it today.` }[tone];
  const lines = [first, '', ...items.slice(0, 2).map(i => `• ${i.label}: ${inr(i.amount)}`)];
  if (items.length > 2) lines.push(`and ${items.length - 2} more`);
  if (upi?.trim()) lines.push('', `upi://pay?pa=${upi.trim()}&am=${balance}&cu=INR`);
  if (tone === 'Friendly') lines.push('', 'Thanks! 🙏');
  return lines.join('\n');
}
