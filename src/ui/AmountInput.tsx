import { TextInput, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { currencySymbol, inr } from './format';
import { Txt } from './Txt';
import { TextField } from './TextField';

/** Amount field in the chosen currency. Echoes the typed value as the hint. `hero` shows it large and centred with no box. */
export function AmountInput({ value, onChange, label, hint, error, hero, color, compact }: { /** Less space above and below (when inside a card). Hero only. */ compact?: boolean; value: string; onChange: (v: string) => void; label: string; hint?: string; error?: string; hero?: boolean; /** Colour of the typed number (hero only). */ color?: string }) {
  const t = useTheme(), n = Number(value), echo = value && !isNaN(n) ? inr(n) : hint;
  if (hero) {
    return (
      <View style={{ alignItems: 'center', paddingTop: 14, paddingBottom: compact ? 12 : 10, gap: compact ? 0 : 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <Txt style={{ fontSize: 20, lineHeight: 54, color: t.muted, marginRight: 4 }}>{currencySymbol()}</Txt>
          <TextInput maxFontSizeMultiplier={1.3} value={value} onChangeText={v => onChange(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel={label}
            style={{ fontSize: 46, lineHeight: 54, width: Math.max(1, (value || '0').length) * 29 + 14, maxWidth: 260, padding: 0, color: color ?? t.text, fontFamily: t.font.semi, textAlign: 'center' }} />
        </View>
        {error ? <Txt v="caption" color="danger" style={{ fontSize: 13 }}>{error}</Txt> : null}
      </View>
    );
  }
  return (
    <TextField label={label} prefix={currencySymbol()} big keyboardType="decimal-pad" placeholder="0" value={value} error={error}
      onChangeText={v => onChange(v.replace(/[^0-9.]/g, ''))} hint={echo} />
  );
}
