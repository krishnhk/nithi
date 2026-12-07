import Svg, { Circle } from 'react-native-svg';
import { View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { Amt } from './Amt';

const SIZE = 150, SW = 12, R = (SIZE - SW) / 2 - 2, C = 2 * Math.PI * R, GAP = SW + 5; // GAP = round-cap overhang + a 5px visible gap

/** Thin ring of rounded segments separated by small gaps, with the total and category count in the middle. */
export function Donut({ items, total, label, unit = 'category' }: { items: { value: number; color: string }[]; total: number; label: string; unit?: string }) {
  const t = useTheme(); const n = items.filter(i => i.value > 0).length; let off = 0;
  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={t.surface2} strokeWidth={SW} fill="none" />
        {items.map((it, i) => {
          const share = total ? (it.value / total) * C : 0, o = off; off += share;
          if (share <= 0) return null;
          const whole = n === 1, len = whole ? C : Math.max(0.5, share - GAP);
          return <Circle key={i} cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={it.color} strokeWidth={SW} fill="none" strokeLinecap={whole ? 'butt' : 'round'}
            strokeDasharray={`${len} ${C - len}`} strokeDashoffset={C / 4 - (whole ? 0 : o + GAP / 2)} />;
        })}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center', gap: 2 }}>
        <Txt v="caption" color="muted" style={{ fontSize: 11 }}>{label}</Txt>
        <Amt value={total} v="display" style={{ fontSize: 22, lineHeight: 28, letterSpacing: -0.6 }} />
        <Txt v="caption" color="muted" style={{ fontSize: 11 }}>{n} {n === 1 ? unit : unit === 'category' ? 'categories' : unit + 's'}</Txt>
      </View>
    </View>
  );
}
