import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { Amt } from './Amt';
import { Txt } from './Txt';

export interface TrendPoint { key: string; label: string; full: string; value: number }

/** A sharp-angled line with a dot per period. Tap a period to read it; the last one is selected by default. */
export function TrendLine({ data, color }: { data: TrendPoint[]; color: string }) {
  const t = useTheme(); const [w, setW] = useState(0), [sel, setSel] = useState<number | null>(null);
  const active = Math.min(sel ?? data.length - 1, data.length - 1), H = 120, PAD = 14, n = data.length;
  const max = Math.max(1, ...data.map(d => d.value));
  const x = (i: number) => (n === 1 ? w / 2 : PAD + (i / (n - 1)) * Math.max(0, w - PAD * 2)), y = (v: number) => 10 + (1 - v / max) * (H - 20);
  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
        <Txt v="label" color="muted">{data[active].full}</Txt><Amt value={data[active].value} v="h" />
      </View>
      <View style={{ height: H }} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={H}>
            {[0, 0.5, 1].map(f => <Line key={f} x1={0} x2={w} y1={y(max * f)} y2={y(max * f)} stroke={t.line} strokeWidth={1} strokeDasharray="3 5" />)}
            <Polyline points={data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ')} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="miter" strokeLinecap="butt" />
            {data.map((d, i) => <Circle key={d.key} cx={x(i)} cy={y(d.value)} r={i === active ? 5.5 : 3.5} fill={i === active ? color : t.bg} stroke={color} strokeWidth={2} />)}
          </Svg>
        )}
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' }}>
          {data.map((d, i) => <Pressable key={d.key} onPress={() => setSel(i)} accessibilityLabel={d.full} style={{ flex: 1 }} />)}
        </View>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 6, paddingHorizontal: n > 1 ? 0 : 0 }}>
        {data.map((d, i) => <View key={d.key} style={{ flex: 1, alignItems: 'center' }}><Txt v="caption" color={i === active ? 'text' : 'muted'} style={{ fontSize: 10.5 }}>{d.label}</Txt></View>)}
      </View>
    </View>
  );
}
