import { useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { from12, to12 } from '../domain/dates';
import { Txt } from './Txt';

const ITEM = 36, ROWS = 5, HEIGHT = ITEM * ROWS, PAD = (HEIGHT - ITEM) / 2;
const STEP = 30; // degrees of the drum each row turns through
const R = ITEM / ((STEP * Math.PI) / 180); // drum radius, so rows bunch up toward the edges like a cylinder
const COPIES = 9; // looping wheels repeat their values so 59 runs on to 00 and 12 to 1
const pad = (n: number) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad(i));
const AMPM = ['AM', 'PM'];

/** One drum-style column. Looping wheels carry on past the last value; the centre row is flat and the rows above and below curve away. `onChange` fires once the scroll settles on a new value. */
function Wheel({ items, index, width, label, loop, onChange }: { items: string[]; index: number; width: number; label: string; loop?: boolean; onChange: (i: number) => void }) {
  const t = useTheme(); const n = items.length, copies = loop ? COPIES : 1, mid = loop ? Math.floor(COPIES / 2) * n : 0, total = n * copies;
  const ref = useRef<ScrollViewInstance>(null), timer = useRef<ReturnType<typeof setTimeout> | null>(null), at = useRef(index), placed = useRef(false);
  const [y, setY] = useState((mid + index) * ITEM);
  const jump = (row: number) => { ref.current?.scrollTo({ y: row * ITEM, animated: false }); setY(row * ITEM); };
  useEffect(() => { if (index !== at.current) { at.current = index; jump(mid + index); } }, [index]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  // contentOffset is ignored on web, so scroll to the starting row once the list has laid out.
  const place = () => { if (!placed.current) { placed.current = true; ref.current?.scrollTo({ y: (mid + at.current) * ITEM, animated: false }); } };
  const settle = (offset: number) => {
    const row = Math.max(0, Math.min(total - 1, Math.round(offset / ITEM))), v = row % n;
    ref.current?.scrollTo({ y: row * ITEM, animated: true });
    if (v !== at.current) { at.current = v; onChange(v); }
    if (loop && Math.abs(row - (mid + v)) > n) setTimeout(() => jump(mid + v), 220); // after the snap, step back to the middle copy so the wheel never runs out
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const off = e.nativeEvent.contentOffset.y; setY(off);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => settle(off), 120);
  };
  const first = Math.max(0, Math.round(y / ITEM) - 3), rows = [];
  for (let r = first; r <= Math.min(total - 1, first + 6); r++) {
    const d = (r * ITEM - y) / ITEM, a = Math.min(Math.abs(d) * STEP, 80) * Math.sign(d), near = Math.abs(d) < 0.5;
    rows.push(
      <Pressable key={r} onPress={() => { ref.current?.scrollTo({ y: r * ITEM, animated: true }); }} accessibilityRole="button" accessibilityLabel={`${label} ${items[r % n]}`} accessibilityState={{ selected: r % n === index }}
        style={{ position: 'absolute', left: 0, right: 0, top: PAD + r * ITEM, height: ITEM, alignItems: 'center', justifyContent: 'center', opacity: Math.max(0.12, 1 - Math.abs(d) * 0.4),
          transform: [{ perspective: 520 }, { translateY: R * Math.sin((a * Math.PI) / 180) - d * ITEM }, { rotateX: `${-a}deg` }, { scale: 1 - Math.min(Math.abs(d), 2.5) * 0.04 }] }}>
        <Txt style={{ fontFamily: near ? t.font.title : t.font.medium, fontSize: 21, color: near ? t.text : t.muted }}>{items[r % n]}</Txt>
      </Pressable>,
    );
  }
  return (
    <View style={{ width, height: HEIGHT, overflow: 'hidden' }} accessibilityLabel={label}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: PAD, height: ITEM, borderRadius: 12, backgroundColor: t.surface2 }} />
      <ScrollView ref={ref} showsVerticalScrollIndicator={false} snapToInterval={ITEM} decelerationRate="fast" scrollEventThrottle={16} onScroll={onScroll}
        contentOffset={{ x: 0, y: (mid + index) * ITEM }} onContentSizeChange={place} contentContainerStyle={{ height: total * ITEM + 2 * PAD }}>
        {rows}
      </ScrollView>
    </View>
  );
}

/** Time scroller: hour, minute and AM/PM wheels, Emits "HH:mm" (24h) as the wheels settle. */
export function TimePanel({ value, onChange }: { value: string; onChange: (hhmm: string) => void }) {
  const t = useTheme(); const c = to12(value);
  return (
    <View style={{ paddingBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Wheel label="Hour" items={HOURS} index={c.h - 1} width={70} loop onChange={i => onChange(from12(i + 1, c.m, c.pm))} />
        <Txt style={{ fontFamily: t.font.title, fontSize: 22 }}>:</Txt>
        <Wheel label="Minute" items={MINUTES} index={c.m} width={70} loop onChange={i => onChange(from12(c.h, i, c.pm))} />
        <Wheel label="AM or PM" items={AMPM} index={c.pm ? 1 : 0} width={64} onChange={i => onChange(from12(c.h, c.m, i === 1))} />
      </View>
    </View>
  );
}
