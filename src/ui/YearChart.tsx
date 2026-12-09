import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (n: number) => (n >= 1e7 ? `${+(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `${+(n / 1e5).toFixed(1)}L` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(Math.round(n)));

/** Money in and money out for each month of one year, as two smooth lines. Tap a month to read it. */
export function YearChart({ income, expense, last, sel, onSel, height = 150 }: { income: number[]; expense: number[]; last: number; sel: number; onSel: (m: number) => void; height?: number }) {
  const t = useTheme(), [w, setW] = useState(0), H = height, L = 34, R = 10, T = 10, B = 8;
  const max = Math.max(1, ...income.slice(0, last + 1), ...expense.slice(0, last + 1)) * 1.12;
  const x = (m: number) => L + (m + 0.5) * ((w - L - R) / 12), y = (v: number) => T + (1 - v / max) * (H - T - B);
  const curve = (v: number[]) => { let d = `M${x(0)},${y(v[0])}`; for (let m = 1; m <= last; m++) { const mx = (x(m - 1) + x(m)) / 2; d += ` C${mx},${y(v[m - 1])} ${mx},${y(v[m])} ${x(m)},${y(v[m])}`; } return d; };
  const lines = [{ k: 'Income', v: income, c: t.income }, { k: 'Spent', v: expense, c: t.expense }];
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
        {w > 0 && (
          <Svg width={w} height={H}>
            {[0, 0.5, 1].map(f => <Line key={f} x1={L} x2={w - R} y1={T + (1 - f) * (H - T - B)} y2={T + (1 - f) * (H - T - B)} stroke={t.line} strokeWidth={1} strokeDasharray={f ? '3 5' : undefined} />)}
            {[0.5, 1].map(f => <SvgText key={f} x={0} y={T + (1 - f) * (H - T - B) + 4} fontSize={10} fontFamily={t.font.body} fill={t.muted}>{short(max * f)}</SvgText>)}
            <Line x1={x(sel)} x2={x(sel)} y1={T} y2={H - B} stroke={t.muted} strokeOpacity={0.45} strokeWidth={1} />
            {lines.map(l => <Path key={l.k} d={curve(l.v)} fill="none" stroke={l.c} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />)}
            {lines.map(l => sel <= last && <Circle key={l.k} cx={x(sel)} cy={y(l.v[sel])} r={4.5} fill={l.c} stroke={t.surface} strokeWidth={2} />)}
          </Svg>
        )}
        {w > 0 && <View style={{ position: 'absolute', left: L, right: R, top: 0, bottom: 0, flexDirection: 'row' }}>{MON.map((m, i) => <Pressable key={m} onPress={() => onSel(i)} accessibilityLabel={m} style={{ flex: 1 }} />)}</View>}
      </View>
      <View style={{ flexDirection: 'row', paddingLeft: L, paddingRight: R }}>
        {MON.map((m, i) => <View key={m} style={{ flex: 1, alignItems: 'center' }}><Txt v="caption" color={i === sel ? 'text' : 'muted'} style={{ fontSize: 9.5, width: 28, textAlign: 'center' }}>{m}</Txt></View>)}
      </View>
    </View>
  );
}
