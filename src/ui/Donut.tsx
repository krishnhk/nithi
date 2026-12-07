import Svg, { Circle } from 'react-native-svg';
import { View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { Amt } from './Amt';

export function Donut({ items, total, label }: { items: { value: number; color: string }[]; total: number; label: string }) {
  const t = useTheme(); const C = 2 * Math.PI * 40; let off = 0;
  return (
    <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={120} height={120} viewBox="0 0 120 120">
        <Circle cx={60} cy={60} r={40} stroke={t.surface2} strokeWidth={16} fill="none" />
        {items.map((it, i) => { const len = total ? (it.value / total) * C : 0; const o = off; off += len;
          return <Circle key={i} cx={60} cy={60} r={40} stroke={it.color} strokeWidth={16} fill="none" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={C / 4 - o} />; })}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}><Txt v="caption" color="muted" style={{ fontSize: 10 }}>{label}</Txt><Amt value={total} v="label" style={{ fontWeight: '700' }} /></View>
    </View>
  );
}
