import { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { from12, to12 } from '../domain/dates';
import { Segmented } from './Segmented';
import { noOutline } from './TextField';
import { Txt } from './Txt';

/** Inline 12-hour time entry: hour, minute and AM/PM. Emits "HH:mm" (24h) whenever the entry is valid. */
export function TimePanel({ value, onChange }: { value: string; onChange: (hhmm: string) => void }) {
  const t = useTheme(); const cur = to12(value);
  const [h, setH] = useState(String(cur.h)); const [m, setM] = useState(String(cur.m).padStart(2, '0'));
  // Re-sync only when the value changed from outside; if it already matches what is typed, leave the text alone
  // (otherwise typing the first minute digit "3" would be rewritten to "03" before the second digit goes in).
  useEffect(() => { const c = to12(value); if (Number(h) === c.h && Number(m) === c.m && m !== '') return; setH(String(c.h)); setM(String(c.m).padStart(2, '0')); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const emit = (hs: string, ms: string, pm: boolean) => { const hh = Number(hs), mm = Number(ms); if (hs !== '' && ms !== '' && hh >= 1 && hh <= 12 && mm >= 0 && mm <= 59) onChange(from12(hh, mm, pm)); };
  const box = { width: 64, height: 52, borderRadius: 14, backgroundColor: t.surface2, textAlign: 'center', fontFamily: t.font.title, fontSize: 24, color: t.text, padding: 0, ...noOutline } as const;
  return (
    <View style={{ paddingVertical: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput value={h} onChangeText={v => { const n = v.replace(/[^0-9]/g, '').slice(0, 2); setH(n); emit(n, m, cur.pm); }} keyboardType="number-pad" maxLength={2} onFocus={() => setH('')} onBlur={() => setH(String(cur.h))} accessibilityLabel="Hour" style={box} />
        <Txt style={{ fontFamily: t.font.title, fontSize: 24 }}>:</Txt>
        <TextInput value={m} onChangeText={v => { const n = v.replace(/[^0-9]/g, '').slice(0, 2); setM(n); emit(h, n, cur.pm); }} keyboardType="number-pad" maxLength={2} onFocus={() => setM('')} onBlur={() => setM(String(cur.m).padStart(2, '0'))} accessibilityLabel="Minute" style={box} />
        <View style={{ flex: 1, marginLeft: 6 }}>
          <Segmented options={[{ key: 'AM', label: 'AM' }, { key: 'PM', label: 'PM' }]} value={cur.pm ? 'PM' : 'AM'} onChange={k => emit(h, m, k === 'PM')} />
        </View>
      </View>
    </View>
  );
}
