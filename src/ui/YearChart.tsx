import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, Rect, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (n: number) => (n >= 1e7 ? `${+(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `${+(n / 1e5).toFixed(1)}L` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(Math.round(n)));

/** Line colours of the yearly graph (teal for money in, coral for money out); the legend above the chart uses the same. */
export const yearColors = (dark: boolean) => ({ income: dark ? '#4FD1B8' : '#0E8F7A', expense: dark ? '#FF8A73' : '#E5644E' });

/** Money in and money out for each month of one year, as two straight-segment lines with a dot on each month. Tap a month to read it. */
export function YearChart({ income, expense, last, sel, onSel, height = 150, initialWidth = 0, plain }: { income: number[]; expense: number[]; last: number; sel: number; onSel: (m: number) => void; height?: number; initialWidth?: number; /** Just the two lines: no grid, no scale, one-letter months, a dot only on the chosen month. */ plain?: boolean }) {
  const t = useTheme(), [w, setW] = useState(initialWidth), H = height, L = plain ? 10 : 34, R = 10, T = 10, B = 8;
  const max = Math.max(1, ...income.slice(0, last + 1), ...expense.slice(0, last + 1)) * 1.12;
  const x = (m: number) => L + (m + 0.5) * ((w - L - R) / 12), y = (v: number) => T + (1 - v / max) * (H - T - B);
  const line = (v: number[]) => { let d = `M${x(0)},${y(v[0])}`; for (let m = 1; m <= last; m++) d += ` L${x(m)},${y(v[m])}`; return d; }; // straight segments, so peaks and dips stay exact
  const lines = [{ k: 'Income', v: income, c: yearColors(t.dark).income }, { k: 'Spent', v: expense, c: yearColors(t.dark).expense }];
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
        {w > 0 && (
          <Svg width={w} height={H}>
            {!plain && <Defs><Pattern id="dots" x={L} y={T} width={14} height={14} patternUnits="userSpaceOnUse"><Circle cx={1} cy={1} r={1} fill={t.muted} fillOpacity={0.35} /></Pattern></Defs>}
            {!plain && <Rect x={L} y={T} width={Math.max(0, w - L - R)} height={H - T - B} fill="url(#dots)" />}
            {!plain && [0.5, 1].map(f => <SvgText key={f} x={0} y={T + (1 - f) * (H - T - B) + 4} fontSize={10} fontFamily={t.font.body} fill={t.muted}>{short(max * f)}</SvgText>)}
            {lines.map(l => <Path key={l.k} d={line(l.v)} fill="none" stroke={l.c} strokeWidth={plain ? 2.5 : 2} strokeLinejoin="miter" strokeLinecap="butt" />)}
            {lines.map(l => l.v.slice(0, last + 1).map((v, m) => (plain && m !== sel ? null : <Circle key={`${l.k}${m}`} cx={x(m)} cy={y(v)} r={m === sel ? 5 : 3} fill={m === sel ? l.c : t.surface} stroke={l.c} strokeWidth={m === sel ? 2 : 1.6} />)))}
          </Svg>
        )}
        {w > 0 && <View style={{ position: 'absolute', left: L, right: R, top: 0, bottom: 0, flexDirection: 'row' }}>{MON.map((m, i) => <Pressable key={m} onPress={() => onSel(i)} accessibilityLabel={m} style={{ flex: 1 }} />)}</View>}
      </View>
      <View style={{ flexDirection: 'row', paddingLeft: L, paddingRight: R }}>
        {MON.map((m, i) => <View key={m} style={{ flex: 1, alignItems: 'center' }}><Txt v="caption" color={i === sel ? 'text' : 'muted'} style={{ fontSize: 9.5, width: 28, textAlign: 'center' }}>{plain ? m[0] : m}</Txt></View>)}
      </View>
    </View>
  );
}
