import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { inr } from './format';
import { onTipDismiss } from '../lib/tipDismiss';
import { Txt } from './Txt';

export interface DonutPart { key: string; name: string; value: number; color: string }

const SIZE = 196, C = SIZE / 2, RP = 90, START = -Math.PI / 2;
const at = (a: number, r: number) => [C + Math.cos(a) * r, C + Math.sin(a) * r];
const wedge = (a0: number, a1: number) => { const [x0, y0] = at(a0, RP), [x1, y1] = at(a1, RP); return `M${C} ${C} L${x0} ${y0} A${RP} ${RP} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1} Z`; };

/** A solid pie split by share, drawn clockwise from the top, with a soft shadow under it. It redraws whenever `replay` changes (the period or the expense/income tab). */
/** `hex` blended towards `into` by `k` (0 to 1), as a solid colour, so a faded slice has no see-through overlap seams. */
function mix(hex: string, into: string, k: number) {
  const n = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  if (!/^#[0-9a-f]{6}$/i.test(hex) || !/^#[0-9a-f]{6}$/i.test(into)) return hex;
  const a = n(hex), b = n(into);
  return '#' + a.map((v, i) => Math.round(v * (1 - k) + b[i] * k).toString(16).padStart(2, '0')).join('');
}

export function Donut({ parts, total, label, replay }: { parts: DonutPart[]; total: number; label: string; replay: string }) {
  const t = useTheme(); const [p, setP] = useState(0); const [v] = useState(() => new Animated.Value(0)); const [pick, setPick] = useState<{ key: string; replay: string } | null>(null);
  useEffect(() => {
    v.setValue(0);
    const id = v.addListener(({ value }) => setP(value));
    Animated.timing(v, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => { v.removeListener(id); v.stopAnimation(); };
  }, [replay, v]);
  const sum = parts.reduce((x, y) => x + y.value, 0) || 1;
  // Every slice gets at least a sliver wide enough to see and tap; the bigger ones give up the difference.
  const floor = Math.min(0.012, 0.5 / Math.max(parts.length, 1)), small = parts.filter(x => x.value / sum < floor).length;
  const bigSum = parts.reduce((m, x) => (x.value / sum < floor ? m : m + x.value / sum), 0) || 1;
  const share = parts.map(x => (x.value / sum < floor ? floor : (x.value / sum) * ((1 - small * floor) / bigSum)));
  const arcs = parts.map((x, i) => ({ key: x.key, color: x.color, f0: share.slice(0, i).reduce((m, y) => m + y, 0), f1: share.slice(0, i + 1).reduce((m, y) => m + y, 0) }));
  const sel = pick && pick.replay === replay ? parts.find(x => x.key === pick.key) : undefined;
  // Coming back to this screen always starts with no tooltip open.
  useFocusEffect(useCallback(() => { setPick(null); }, []));
  const touchedRing = useRef(false);
  // A touch anywhere else on the screen closes the tooltip and still reaches whatever was tapped. Touches on the ring itself are handled by `tap`.
  useEffect(() => onTipDismiss(() => { if (touchedRing.current) touchedRing.current = false; else setPick(null); }), []);
  const box = useRef<React.ComponentRef<typeof Pressable>>(null);
  // Tap a slice to pick it; tap it again or outside the pie to clear. The slice is found from the tap position (page coordinates minus the pie's own position), which behaves the same on the phone and the web.
  const tap = (pageX: number, pageY: number) => box.current?.measure((_x, _y, _w, _h, left, top) => {
    const dx = pageX - left - C, dy = pageY - top - C, d = Math.hypot(dx, dy);
    if (d > RP) { setPick(null); return; }
    const f = ((Math.atan2(dy, dx) - START) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    const hit = arcs.find(z => f >= z.f0 && f < z.f1);
    setPick(hit && hit.key !== sel?.key ? { key: hit.key, replay } : null);
  });
  return (
    <View style={{ alignItems: 'center', zIndex: sel ? 10 : 0, paddingVertical: 22, borderRadius: 20, borderWidth: 1, borderColor: t.line, backgroundColor: t.dark ? t.accent + '14' : t.segOn }}>
      <View onStartShouldSetResponderCapture={() => { touchedRing.current = true; return false; }}>
      <Pressable ref={box} onPress={e => tap(e.nativeEvent.pageX, e.nativeEvent.pageY)} accessibilityRole="image" accessibilityLabel={`${label} ${inr(total)}. ` + parts.map(x => `${x.name} ${inr(x.value)}`).join(', ')} style={{ width: SIZE, height: SIZE }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: C - RP, top: C - RP, width: RP * 2, height: RP * 2, borderRadius: RP, backgroundColor: t.surface2, shadowColor: '#000', shadowOpacity: t.dark ? 0.5 : 0.28, shadowRadius: 7, shadowOffset: { width: 0, height: 4 }, elevation: 6 }} />
        <Svg width={SIZE} height={SIZE} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          {arcs.map(x => {
            const f1 = Math.min(x.f1, p);
            if (f1 <= x.f0) return null;
            // Each slice runs a hair into the next one, which is drawn over it, so no thin line shows where two meet.
            const a0 = START + x.f0 * Math.PI * 2, over = parts.length > 1 && f1 >= x.f1 ? 0.012 : 0, a1 = Math.min(START + f1 * Math.PI * 2 + over, parts.length > 1 ? Infinity : START + Math.PI * 2 - 0.001);
            return a1 > a0 ? <Path key={x.key} d={wedge(a0, a1)} fill={sel && sel.key !== x.key ? mix(x.color, t.dark ? '#1D2321' : '#FFFFFF', 0.7) : x.color} /> : null;
          })}
        </Svg>
        {sel ? (() => {
          const f = arcs.find(z => z.key === sel.key), m = START + ((f ? f.f0 + f.f1 : 0) / 2) * Math.PI * 2, [px, py] = at(m, RP * 0.7);
          return (
            <View pointerEvents="none" style={{ position: 'absolute', top: py - 40, ...(px < C ? { right: SIZE - px } : { left: px }) }}>
              <View style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 11, ...(px < C ? { borderBottomRightRadius: 2 } : { borderBottomLeftRadius: 2 }), backgroundColor: t.ink }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: sel.color }} />
                  <Txt v="caption" numberOfLines={1} style={{ color: t.inkText, opacity: 0.75, fontSize: 12 }}>{sel.name}</Txt>
                </View>
                <Txt v="semi" numberOfLines={1} style={{ fontSize: 15, color: t.inkText }}>{inr(sel.value)}</Txt>
              </View>
            </View>
          );
        })() : null}
      </Pressable>
      </View>
    </View>
  );
}
