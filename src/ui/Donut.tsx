import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { Amt } from './Amt';
import { Txt } from './Txt';

export interface DonutPart { key: string; value: number; color: string }

const SIZE = 168, STROKE = 22, R = (SIZE - STROKE) / 2, C = 2 * Math.PI * R, GAP = 3;

/** A ring split by share, drawn clockwise from the top. It redraws whenever `replay` changes (the period or the expense/income tab). */
export function Donut({ parts, total, label, replay }: { parts: DonutPart[]; total: number; label: string; replay: string }) {
  const t = useTheme(); const [p, setP] = useState(0); const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    v.setValue(0);
    const id = v.addListener(({ value }) => setP(value));
    Animated.timing(v, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => { v.removeListener(id); v.stopAnimation(); };
  }, [replay, v]);
  const sum = parts.reduce((s, x) => s + x.value, 0) || 1, drawn = C * p;
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((a, x) => a + x.value, 0) / sum * C);
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', height: SIZE }}>
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={t.surface2} strokeWidth={STROKE} fill="none" />
        {parts.map((x, i) => {
          const len = (x.value / sum) * C, start = starts[i];
          const vis = Math.max(0, Math.min(len, drawn - start) - (parts.length > 1 ? GAP : 0));
          if (vis <= 0) return null;
          return <Circle key={x.key} cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={x.color} strokeWidth={STROKE} fill="none" strokeDasharray={`${vis} ${C}`} strokeDashoffset={-start} transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} />;
        })}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }} pointerEvents="none">
        <Txt v="caption" color="muted">{label}</Txt>
        <Amt value={total} v="semi" style={{ fontSize: 20 }} />
      </View>
    </View>
  );
}
