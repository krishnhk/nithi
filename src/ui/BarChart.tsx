import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import type { Point } from '../domain/series';
import { Amt } from './Amt';
import { Txt } from './Txt';

/** Simple bar series. Tap a bar to read it; the peak is selected by default. */
export function BarChart({ data, color, labelEvery = 1 }: { data: Point[]; color: string; labelEvery?: number }) {
  const t = useTheme(); const [sel, setSel] = useState<number | null>(null);
  const peak = data.reduce((p, d, i) => (d.value > data[p].value ? i : p), 0), active = Math.min(sel ?? peak, data.length - 1);
  const max = Math.max(1, ...data.map(d => d.value)), H = 120, gap = data.length > 16 ? 2 : 6;
  const few = data.length <= 4, cell = { flex: 1, maxWidth: few ? 64 : undefined } as const;
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
        <Txt v="label" color="muted">{data[active].full}</Txt><Amt value={data[active].value} v="h" />
      </View>
      <View style={{ height: H, flexDirection: 'row', alignItems: 'flex-end', gap, justifyContent: few ? 'center' : 'flex-start' }}>
        {data.map((d, i) => (
          <Pressable key={d.key} onPress={() => setSel(i)} accessibilityLabel={d.full} style={{ ...cell, height: H, justifyContent: 'flex-end' }}>
            <View style={{ height: d.value ? Math.max(4, (d.value / max) * H) : 2, borderRadius: 4, backgroundColor: d.value ? (i === active ? color : color + '66') : t.line }} />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap, marginTop: 8, justifyContent: few ? 'center' : 'flex-start' }}>
        {data.map((d, i) => <View key={d.key} style={{ ...cell, alignItems: 'center' }}>{i % labelEvery === 0 ? <Txt v="caption" color={i === active ? 'text' : 'muted'} style={{ fontSize: 10, width: 40, textAlign: 'center' }}>{d.label}</Txt> : null}</View>)}
      </View>
    </View>
  );
}
