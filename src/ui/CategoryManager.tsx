/* eslint-disable react-hooks/refs -- the drag gesture keeps live geometry and drag state in refs on purpose: PanResponder callbacks run outside React and must read the latest values. */
import { useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';
import { haptic } from '../lib/haptics';

/** Six-dot grip: the drag handle. */
const Grip = ({ color }: { color: string }) => (
  <Svg width={11} height={17.5} viewBox="-0.35 -0.35 1.7 2.7">{[0, 1, 2].flatMap(r => [0, 1].map(c => <Circle key={`${r}${c}`} cx={c} cy={r} r={0.25} fill={color} />))}</Svg>
);

type Geo = { y: number; h: number };
type Drag = { id: string; main: boolean; parent: string | null; origin: number; list: string[] };

/** Manageable category list: edit, remove, and long-press then drag to reorder.
 *  Main categories reorder among themselves (carrying their subcategories); subcategories reorder only inside their parent. */
export function CategoryManager({ kind, onEdit, onRemove, onDragging }: { kind: 'income' | 'expense'; onEdit: (id: string) => void; onRemove: (id: string) => void; onDragging?: (on: boolean) => void }) {
  const t = useTheme(); const { categories, moveCategory } = useStore();
  const [drag, setDrag] = useState<{ id: string; main: boolean; dy: number; drop: number } | null>(null);
  const dragRef = useRef<Drag | null>(null), dropRef = useRef(0), panActive = useRef(false);
  const blocks = useRef<Record<string, Geo>>({}), rows = useRef<Record<string, Geo>>({});
  const moveRef = useRef(moveCategory); moveRef.current = moveCategory;
  const notify = useRef(onDragging); notify.current = onDragging;
  const geo = (id: string, d: Drag): Geo | undefined => (d.main ? blocks.current[id] : rows.current[id] && blocks.current[d.parent!] ? { y: blocks.current[d.parent!].y + rows.current[id].y, h: rows.current[id].h } : undefined);
  const cancel = () => { dragRef.current = null; panActive.current = false; setDrag(null); notify.current?.(false); };
  const begin = (id: string) => {
    const me = categories.find(c => c.id === id); if (!me) return;
    const list = categories.filter(c => c.kind === kind && (c.parentId ?? null) === (me.parentId ?? null)).map(c => c.id);
    dragRef.current = { id, main: !me.parentId, parent: me.parentId ?? null, origin: list.indexOf(id), list };
    haptic.lift(); dropRef.current = list.indexOf(id); setDrag({ id, main: !me.parentId, dy: 0, drop: dropRef.current }); notify.current?.(true);
  };
  const finish = () => {
    const d = dragRef.current;
    if (d) { const diff = dropRef.current - d.origin; for (let i = 0; i < Math.abs(diff); i++) moveRef.current(d.id, diff < 0 ? -1 : 1); }
    cancel();
  };
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: () => !!dragRef.current,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { panActive.current = true; },
    onPanResponderMove: (_, g) => {
      const d = dragRef.current; if (!d) return;
      const me = geo(d.id, d); if (!me) return;
      const center = me.y + me.h / 2 + g.dy;
      const bias = g.dy >= 0 ? 8 : -8; // tip the decision toward the direction of travel, so reaching a neighbour is enough
      const drop = d.list.filter(i => i !== d.id).map(i => geo(i, d)).filter((o): o is Geo => !!o).filter(o => o.y + o.h / 2 < center + bias).length;
      dropRef.current = drop; setDrag({ id: d.id, main: d.main, dy: g.dy, drop });
    },
    onPanResponderRelease: finish, onPanResponderTerminate: finish,
  })).current;

  const roots = categories.filter(c => c.kind === kind && !c.parentId);
  const lifted = (dy: number) => ({ transform: [{ translateY: dy }], zIndex: 20, elevation: 10, backgroundColor: t.surface2, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }) as const;
  const d = dragRef.current;
  const others = drag && d ? d.list.filter(i => i !== d.id).map(i => geo(i, d)).filter((o): o is Geo => !!o) : [];
  const lineY = drag && others.length ? (drag.drop === 0 ? others[0].y : others[drag.drop - 1].y + others[drag.drop - 1].h) : null;

  /** Built-in main categories (and Lent / Borrowed) can't be edited or removed. Subcategories and your own categories can. */
  const locked = (c: (typeof categories)[number]) => !!c.loan || (!c.parentId && !c.custom);
  const row = (c: (typeof categories)[number], indent?: boolean, last?: boolean) => (
    <Pressable key={c.id} onLongPress={() => begin(c.id)} onPressOut={() => { setTimeout(() => { if (dragRef.current && !panActive.current) cancel(); }, 0); }} delayLongPress={280} accessibilityHint="Hold and drag to reorder"
      style={{ minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingLeft: indent ? 30 : 6, paddingRight: 4, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line }}>
      <Pressable onPressIn={() => begin(c.id)} onPressOut={() => { setTimeout(() => { if (dragRef.current && !panActive.current) cancel(); }, 0); }} hitSlop={12} style={{ padding: 4 }} accessibilityLabel={`Reorder ${c.name}`}><Grip color={t.muted} /></Pressable>
      {indent
        ? <View style={{ width: 38, alignItems: 'center' }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.color }} /></View>
        : <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={c.icon as never} size={18} color={c.color} /></View>}
      <Txt v={indent ? 'body' : 'h'} style={{ flex: 1 }} numberOfLines={1}>{c.name}</Txt>
      {!locked(c) && <Pressable onPress={() => onEdit(c.id)} hitSlop={6} accessibilityLabel={`Edit ${c.name}`} style={{ padding: 8 }}><Icon name="edit-2" size={17} color={t.muted} /></Pressable>}
      {!locked(c) && <Pressable onPress={() => onRemove(c.id)} hitSlop={6} accessibilityLabel={`Remove ${c.name}`} style={{ padding: 8 }}><Icon name="trash-2" size={17} color={t.danger} /></Pressable>}
    </Pressable>
  );
  return (
    <View {...pan.panHandlers} style={{ position: 'relative' }}>
      {roots.map(r => { const subs = categories.filter(c => c.parentId === r.id); return (
        <View key={r.id} onLayout={e => { blocks.current[r.id] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height }; }}
          style={[{ backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 20, marginBottom: 12, overflow: 'hidden' }, drag?.main && drag.id === r.id ? lifted(drag.dy) : null]}>
          {row(r, false, !subs.length)}
          {subs.map((c, i) => (
            <View key={c.id} onLayout={e => { rows.current[c.id] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height }; }} style={!drag?.main && drag?.id === c.id ? lifted(drag.dy) : undefined}>{row(c, true, i === subs.length - 1)}</View>
          ))}
        </View>); })}
      {lineY !== null && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: lineY - 1.5, height: 3, borderRadius: 2, backgroundColor: t.accent, zIndex: 30 }} />}
    </View>
  );
}
