import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { Amt } from './Amt';
import { Txt } from './Txt';

export interface DonutPart { key: string; value: number; color: string }

const SIZE = 172, R = 70, N = 72, LEN = 8;

/** A ring of tick marks split by share, drawn clockwise from the top. It redraws whenever `replay` changes (the period or the expense/income tab). */
export function Donut({ parts, total, label, replay }: { parts: DonutPart[]; total: number; label: string; replay: string }) {
  const t = useTheme(); const [p, setP] = useState(0); const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    v.setValue(0);
    const id = v.addListener(({ value }) => setP(value));
    Animated.timing(v, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => { v.removeListener(id); v.stopAnimation(); };
  }, [replay, v]);
  const sum = parts.reduce((x, y) => x + y.value, 0) || 1;
  const colors: string[] = [];
  parts.forEach(x => { const cnt = Math.max(1, Math.round((x.value / sum) * N)); for (let k = 0; k < cnt && colors.length < N; k++) colors.push(x.color); });
  while (colors.length < N && parts.length) colors.push(parts[parts.length - 1].color);
  const shown = Math.round(N * p);
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', height: SIZE }}>
      <Svg width={SIZE} height={SIZE}>
        {colors.map((c, i) => {
          const a = (i / N) * 2 * Math.PI - Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a);
          return <Line key={i} x1={SIZE / 2 + cs * (R - LEN)} y1={SIZE / 2 + sn * (R - LEN)} x2={SIZE / 2 + cs * (R + LEN)} y2={SIZE / 2 + sn * (R + LEN)} stroke={i < shown ? c : t.surface2} strokeWidth={3} strokeLinecap="round" />;
        })}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }} pointerEvents="none">
        <Txt v="caption" color="muted">{label}</Txt>
        <Amt value={total} v="semi" style={{ fontSize: 24, letterSpacing: -0.5 }} />
      </View>
    </View>
  );
}
