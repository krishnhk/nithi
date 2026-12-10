import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { categoryView } from '../../src/domain/series';
import { RangeKey, rangeLabel } from '../../src/domain/ranges';
import { TODAY } from '../../src/domain/clock';
import { monthOf } from '../../src/domain/dates';
import { PeriodBar } from '../../src/ui/PeriodBar';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { BarChart } from '../../src/ui/BarChart';
import { TxnRow } from '../../src/ui/TxnRow';
import { Card } from '../../src/ui/Card';
import { myShare } from '../../src/domain/calc';

export default function CategoryDetail() {
  const t = useTheme(); const router = useRouter();
  const p = useLocalSearchParams<{ id: string; range: RangeKey; anchor: string }>(); const id = p.id;
  const [range, setRange] = useState<RangeKey>(p.range ?? 'month'); const [anchor, setAnchor] = useState(p.anchor ?? monthOf(TODAY));
  const { txns, categories } = useStore();
  const [sub, setSub] = useState<string | null>(null);
  const base = categoryView(txns, categories, id, range, anchor);
  const kids = categories.filter(c => c.parentId === id);
  const v = sub ? categoryView(txns, categories, sub, range, anchor) : base;
  const root = base.cat, income = base.kind === 'income';
  const name = root?.name ?? 'Category', color = v.cat?.color ?? t.accent, subName = sub ? v.cat?.name : null;
  // Where the main category's money went: each subcategory, plus anything logged on the main category itself.
  const parts = [...kids.map(k => ({ id: k.id, name: k.name, color: k.color, value: base.list.filter(x => x.categoryId === k.id).reduce((n, x) => n + myShare(x), 0) })),
    { id: id, name: `${name} (general)`, color: root?.color ?? color, value: base.list.filter(x => x.categoryId === id).reduce((n, x) => n + myShare(x), 0) }]
    .filter(x => x.value > 0 || x.id !== id).sort((a, b) => b.value - a.value);
  const top = Math.max(1, ...parts.map(x => x.value));
  const barLabel = range === 'month' ? 5 : 1;
  return (
    <Screen header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }} numberOfLines={1}>{name}</Txt>}>
      <PeriodBar range={range} anchor={anchor} onRange={setRange} onAnchor={setAnchor} />
      <View style={{ alignItems: 'center', gap: 4, paddingTop: 10 }}>
        <View style={{ width: 56, height: 56, borderRadius: 19, backgroundColor: color + '2E', alignItems: 'center', justifyContent: 'center' }}><Icon name={(v.cat?.icon ?? 'tag') as never} size={26} color={color} /></View>
        <Txt v="label" color="muted" style={{ marginTop: 6 }}>{subName ? `${name} › ${subName}` : name} · {income ? 'received' : 'spent'}</Txt>
        <Amt value={v.total} v="display" color={income ? 'income' : 'text'} style={{ fontSize: 40, lineHeight: 48, letterSpacing: -1.4 }} />
        <Txt v="caption" color="muted">{rangeLabel(range, anchor)} · {v.list.length} transaction{v.list.length === 1 ? '' : 's'}</Txt>
      </View>

      {kids.length > 0 && base.total > 0 && (
        <View style={{ marginTop: 22, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt v="h">Subcategories</Txt>
            {sub && <Pressable onPress={() => setSub(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Show all"><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Show all</Txt></Pressable>}
          </View>
          <Card style={{ paddingVertical: 6, paddingHorizontal: 6 }}>
            {parts.map(x => {
              const on = sub === x.id, general = x.id === id;
              return (
                <Pressable key={x.id} disabled={general} onPress={() => setSub(on ? null : x.id)} accessibilityRole="button" accessibilityLabel={x.name} accessibilityState={{ selected: on }}
                  style={({ pressed }) => ({ paddingVertical: 11, paddingHorizontal: 10, borderRadius: 14, gap: 7, backgroundColor: on ? t.surface2 : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: x.color }} />
                    <Txt v="semi" style={{ flex: 1 }} numberOfLines={1}>{x.name}</Txt>
                    <Txt v="caption" color="muted">{base.total ? Math.round((x.value / base.total) * 100) : 0}%</Txt>
                    <Amt value={x.value} v="semi" />
                  </View>
                  <View style={{ height: 5, borderRadius: 3, backgroundColor: t.surface2, overflow: 'hidden' }}><View style={{ width: `${Math.max(2, (x.value / top) * 100)}%`, height: 5, borderRadius: 3, backgroundColor: x.color }} /></View>
                </Pressable>
              );
            })}
          </Card>
        </View>
      )}

      <View style={{ marginTop: 22 }}>
        <Txt v="h" style={{ marginBottom: 14 }}>{range === 'month' ? 'By day' : range === 'year' ? 'By month' : 'By year'}</Txt>
        <BarChart data={v.points} color={color} labelEvery={barLabel} />
      </View>

      <Txt v="h" style={{ marginTop: 26 }}>{subName ? `${subName} transactions` : 'Transactions'}</Txt>
      {v.list.length ? <View>{v.list.map((x, i) => <TxnRow key={x.id} tx={x} meta="account-date" last={i === v.list.length - 1} />)}</View>
        : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No {name.toLowerCase()} transactions in this period.</Txt>}
    </Screen>
  );
}
