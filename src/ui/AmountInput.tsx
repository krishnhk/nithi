import { TextInput, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { inr } from './format';
import { Txt } from './Txt';
import { TextField } from './TextField';

/** ₹ amount field. Echoes the typed value in Indian number formatting as the hint. `hero` shows it large and centred with no box. */
export function AmountInput({ value, onChange, label, hint, error, hero }: { value: string; onChange: (v: string) => void; label: string; hint?: string; error?: string; hero?: boolean }) {
  const t = useTheme(), n = Number(value), echo = value && !isNaN(n) ? inr(n) : hint;
  if (hero) {
    return (
      <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: 4, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontSize: 30, lineHeight: 54, color: t.muted, marginRight: 6 }}>₹</Txt>
          <TextInput value={value} onChangeText={v => onChange(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel={label}
            style={{ fontSize: 46, lineHeight: 54, width: Math.max(1, value.length || 1) * 27 + 6, maxWidth: 240, padding: 0, color: t.text, fontFamily: t.font.semi, textAlign: 'center' }} />
        </View>
        <Txt v="caption" color={error ? 'danger' : 'muted'} style={{ fontSize: 12.5 }}>{error ?? (echo || 'Enter amount')}</Txt>
      </View>
    );
  }
  return (
    <TextField label={label} prefix="₹" big keyboardType="decimal-pad" placeholder="0" value={value} error={error}
      onChangeText={v => onChange(v.replace(/[^0-9.]/g, ''))} hint={echo} />
  );
}
