import { fdate } from '../domain/dates';
import { inr } from '../ui/format';

/** `amount` is what is still owed; `of` is the original amount when part of it has been paid. */
export interface RemindItem { label: string; amount: number; date: string; of?: number }

/** UPI payment link. Tapping it on a phone lets the user pick any UPI app they have installed. */
export const upiLink = (upi: string, amount: number) => `upi://pay?pa=${upi.trim()}&am=${amount}&cu=INR&tn=${encodeURIComponent('Shared expenses')}`;

/** Caption that travels with the shared image. */
export const upiCaption = (upi: string | undefined, amount: number, name = '') => (upi?.trim()
  ? `Hi${name ? ` ${name}` : ''} 💸 ${inr(amount)} to settle up!
📷 Scan the QR above
🔗 or tap: ${upiLink(upi, amount)}`
  : '');

type Args = { name: string; balance: number; items: RemindItem[]; upi?: string };

/** The reminder split into its parts, shared by the text message and the image card. */
export function remindParts({ name, balance, items }: Args) {
  const amt = inr(balance);
  const head = `Hi ${name} 👋 Just a gentle reminder about the ${amt} you owe me.`;
  const lines = items.slice(0, 3).map(i => `${i.label} (${fdate(i.date).slice(0, 6)}): ${inr(i.amount)}${i.of ? ` left of ${inr(i.of)}` : ''}`);
  if (items.length > 3) lines.push(`and ${items.length - 3} more`);
  const listed = items.reduce((s, i) => s + i.amount, 0);
  if (items.length && listed !== balance) lines.push(`Already adjusted: ${listed > balance ? '−' : '+'}${inr(Math.abs(listed - balance))}`);
  const closing = 'Thank you! 🙏';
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
