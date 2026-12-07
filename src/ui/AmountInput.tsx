import { inr } from './format';
import { TextField } from './TextField';

/** ₹ amount field. Echoes the typed value in Indian number formatting as the hint. */
export function AmountInput({ value, onChange, label, hint, error }: { value: string; onChange: (v: string) => void; label: string; hint?: string; error?: string }) {
  const n = Number(value);
  return (
    <TextField label={label} prefix="₹" big keyboardType="decimal-pad" placeholder="0" value={value} error={error}
      onChangeText={v => onChange(v.replace(/[^0-9.]/g, ''))} hint={value && !isNaN(n) ? inr(n) : hint} />
  );
}
