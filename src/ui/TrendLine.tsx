import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { Amt } from './Amt';
import { Txt } from './Txt';

export interface TrendPoint { key: string; label: string; full: string; value: number }

/** A sharp-angled line with a dot per period. Tap a period to read it; nothing is selected until tapped; tap again to clear. */
const GUT = 40, TH = 26;
/** Round the top of the scale up to a tidy number (15,676 -> 20,000) so the axis reads cleanly. */
const nice = (n: number) => { if (n <= 1) return 1; const e = 10 ** Math.floor(Math.log10(n)), f = n / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e; };
/** 1500 -> 1.5k, 150000 -> 1.5L. */
const short = (n: number) => (n >= 10000000 ? `${+(n / 10000000).toFixed(1)}Cr` : n >= 100000 ? `${+(n / 100000).toFixed(1)}L` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(Math.round(n)));

export function TrendLine({ data, color }: { data: TrendPoint[]; color: string }) {
  const t = useTheme(); const [w, setW] = useState(0), [sel, setSel] = useState<number | null>(null), [tw, setTw] = useState(80);
  const active = Math.min(sel ?? 0, data.length - 1), H = 92, PAD = 14, n = data.length;
  const max = nice(Math.max(1, ...data.map(d => d.value)));
  const x = (i: number) => (n === 1 ? w / 2 : PAD + (i / (n - 1)) * Math.max(0, w - PAD * 2)), y = (v: number) => 10 + (1 - v / max) * (H - 20);
  const flip = y(data[active].value) - TH - 6 < -30;
  return (
    <View>
      <View style={{ flexDirection: 'row', height: H, marginTop: 30 }}>
        <View style={{ width: GUT }}>
          {[1, 0.5, 0].map(f => <Txt key={f} v="caption" color="muted" style={{ position: 'absolute', left: 0, top: y(max * f) - 8, fontSize: 10.5 }}>{short(max * f)}</Txt>)}
        </View>
        <View style={{ flex: 1, minWidth: 0, overflow: 'hidden' }} onLayout={e => setW(Math.floor(e.nativeEvent.layout.width))}>
          {w > 0 && (
            <Svg width={w} height={H} style={{ position: 'absolute', top: 0, left: 0 }}>
              {[0, 0.5, 1].map(f => <Line key={f} x1={0} x2={w} y1={y(max * f)} y2={y(max * f)} stroke={t.line} strokeWidth={1} strokeDasharray="3 5" />)}
              <Polyline points={data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ')} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="miter" strokeLinecap="butt" />
              {data.map((d, i) => <Circle key={d.key} cx={x(i)} cy={y(d.value)} r={sel !== null && i === active ? 5.5 : 3.5} fill={sel !== null && i === active ? color : t.bg} stroke={color} strokeWidth={2} />)}
            </Svg>
          )}
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' }}>
            {data.map((d, i) => <Pressable key={d.key} onPress={() => setSel(sel === i ? null : i)} accessibilityLabel={d.full} style={{ flex: 1 }} />)}
          </View>
        </View>
        {w > 0 && sel !== null && (() => {
          const cx = x(active), L = Math.min(Math.max(cx - tw / 2, 0), Math.max(0, w - tw));
          return (
            <>
              <View pointerEvents="none" onLayout={e => setTw(Math.ceil(e.nativeEvent.layout.width))} style={{ position: 'absolute', left: GUT + L, top: flip ? y(data[active].value) + 12 : y(data[active].value) - TH - 8, height: TH, paddingHorizontal: 10, justifyContent: 'center', alignItems: 'center', backgroundColor: color, borderRadius: 8 }}>
                <Amt value={data[active].value} v="semi" style={{ color: '#FFFFFF' }} />
                <View style={{ position: 'absolute', [flip ? 'top' : 'bottom']: -4, left: Math.min(Math.max(cx - L, 10), tw - 10) - 4, width: 8, height: 8, backgroundColor: color, transform: [{ rotate: '45deg' }] }} />
              </View>
            </>
          );
        })()}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 6, paddingLeft: GUT }}>
        {data.map((d, i) => <View key={d.key} style={{ flex: 1, alignItems: 'center' }}><Txt v="caption" color={sel !== null && i === active ? 'text' : 'muted'} style={{ fontSize: 10.5 }}>{d.label}</Txt></View>)}
      </View>
    </View>
  );
}
