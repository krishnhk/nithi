import { fdate } from '../domain/dates';
import { inr } from '../ui/format';

export type Tone = 'Friendly' | 'Neutral' | 'Firm';
export const TONES: Tone[] = ['Friendly', 'Neutral', 'Firm'];
export interface RemindItem { label: string; amount: number; date: string }

/** UPI payment link. Tapping it on a phone lets the user pick any UPI app they have installed. */
export const upiLink = (upi: string, amount: number) => `upi://pay?pa=${upi.trim()}&am=${amount}&cu=INR&tn=${encodeURIComponent('Shared expenses')}`;

/** Caption that travels with the shared image. */
export const upiCaption = (upi: string | undefined, amount: number) => (upi?.trim() ? `Pay ${inr(amount)} via UPI. Tap the link and choose your UPI app:
${upiLink(upi, amount)}` : '');

type Args = { name: string; balance: number; items: RemindItem[]; tone: Tone; upi?: string; days?: number };

/** The reminder split into its parts, shared by the text message and the image card. */
export function remindParts({ name, balance, items, tone, days }: Args) {
  const amt = inr(balance), since = days && days > 0 ? ` for ${days} day${days === 1 ? '' : 's'}` : '';
  const head = {
    Friendly: `Hi ${name} 👋 Hope you're doing well! A gentle reminder that ${amt} is pending from our shared expenses.`,
    Neutral: `Hi ${name}, this is a reminder that ${amt} is pending from our shared expenses.`,
    Firm: `Hi ${name}, ${amt} from our shared expenses has been pending${since}. Please pay it back today.`,
  }[tone];
  const lines = items.slice(0, 3).map(i => `${i.label} (${fdate(i.date).slice(0, 6)}): ${inr(i.amount)}`);
  if (items.length > 3) lines.push(`and ${items.length - 3} more`);
  const listed = items.reduce((s, i) => s + i.amount, 0);
  if (items.length && listed !== balance) lines.push(`Already adjusted: ${listed > balance ? '−' : '+'}${inr(Math.abs(listed - balance))}`);
  const closing = { Friendly: 'Thank you! 🙏', Neutral: 'Thanks.', Firm: 'Thank you for clearing this soon.' }[tone];
  return { head, lines, closing, amount: amt };
}

/** Plain-text version, for copying. */
export function remindMessage(a: Args) {
  const { head, lines, closing } = remindParts(a), out = [head];
  if (lines.length) out.push('', 'What it covers:', ...lines.map(l => `• ${l}`));
  if (a.upi?.trim()) out.push('', `Pay by UPI (tap and choose your app): ${upiLink(a.upi, a.balance)}`);
  out.push('', closing);
  return out.join('\n');
}
