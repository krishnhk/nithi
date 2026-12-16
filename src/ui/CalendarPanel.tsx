import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { TODAY } from '../domain/clock';
import { mLabel, monthOf, shiftMonth, ymd } from '../domain/dates';
import { Icon } from './Icon';
import { Txt } from './Txt';

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Inline month calendar (Monday-first). Renders in place so it can expand inside a card. */
export function CalendarPanel({ value, onChange, min }: { value: string; onChange: (iso: string) => void; /** Earlier days cannot be chosen. */ min?: string }) {
  const t = useTheme(); const [view, setView] = useState(monthOf(value));
  const [y, m] = view.split('-').map(Number);
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length < 42) cells.push(null); // always six week rows, so the calendar keeps one height in every month
  const rows = Array.from({ length: cells.length / 7 }, (_, r) => cells.slice(r * 7, r * 7 + 7));
  const arrow = (name: 'chevron-left' | 'chevron-right', label: string, delta: number) => (
    <Pressable onPress={() => setView(shiftMonth(view, delta))} hitSlop={8} accessibilityLabel={label} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={18} />
    </Pressable>
  );
  return (
    <View style={{ paddingTop: 14, paddingBottom: 8, gap: 14 }}>
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          {arrow('chevron-left', 'Previous month', -1)}
          <Txt v="h" style={{ fontSize: 15 }}>{mLabel(view)}</Txt>
          {arrow('chevron-right', 'Next month', 1)}
        </View>
        <View style={{ flexDirection: 'row' }}>{WEEK.map((d, i) => <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}><Txt v="caption" color="muted" style={{ fontSize: 11.5 }}>{d}</Txt></View>)}</View>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {row.map((d, i) => {
              if (!d) return <View key={i} style={{ flex: 1, height: 40 }} />;
              const iso = ymd(y, m, d), sel = iso === value, today = iso === TODAY, future = iso > TODAY, off = !!min && iso < min;
              return (
                <Pressable key={i} onPress={() => onChange(iso)} disabled={off} accessibilityLabel={iso} accessibilityState={{ selected: sel, disabled: off }} style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.3 : 1 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? t.accent : 'transparent', borderWidth: today && !sel ? 1.5 : 0, borderColor: t.accent }}>
                    <Txt style={{ fontFamily: sel || today ? t.font.bold : t.font.medium, fontSize: 14, color: sel ? t.onAccent : future ? t.muted : t.text }}>{d}</Txt>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
