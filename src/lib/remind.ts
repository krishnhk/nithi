import { fdate } from '../domain/dates';
import { inr } from '../ui/format';

export type Tone = 'Friendly' | 'Neutral' | 'Firm';
export const TONES: Tone[] = ['Friendly', 'Neutral', 'Firm'];
export interface RemindItem { label: string; amount: number; date: string }

/** WhatsApp / clipboard text asking a friend to pay back. Lists up to three items, then "and N more". */
export function remindMessage({ name, balance, items, tone, upi, days }: { name: string; balance: number; items: RemindItem[]; tone: Tone; upi?: string; days?: number }) {
  const amt = inr(balance), since = days && days > 0 ? ` for ${days} day${days === 1 ? '' : 's'}` : '';
  const head = {
    Friendly: `Hi ${name} 👋 Hope you're doing well! A gentle reminder that ${amt} is pending from our shared expenses.`,
    Neutral: `Hi ${name}, this is a reminder that ${amt} is pending from our shared expenses.`,
    Firm: `Hi ${name}, ${amt} from our shared expenses has been pending${since}. Please pay it back today.`,
  }[tone];
  const lines = [head];
  if (items.length) {
    lines.push('', 'What it covers:');
    items.slice(0, 3).forEach(i => lines.push(`• ${i.label} (${fdate(i.date).slice(0, 6)}): ${inr(i.amount)}`));
    if (items.length > 3) lines.push(`• and ${items.length - 3} more`);
    const listed = items.reduce((s, i) => s + i.amount, 0);
    if (listed !== balance) lines.push(`• Already adjusted: ${listed > balance ? '−' : '+'}${inr(Math.abs(listed - balance))}`);
  }
  if (upi?.trim()) lines.push('', `Pay by UPI: upi://pay?pa=${upi.trim()}&am=${balance}&cu=INR`);
  lines.push('', { Friendly: 'Thank you! 🙏', Neutral: 'Thanks.', Firm: 'Thank you for clearing this soon.' }[tone]);
  return lines.join('\n');
}
