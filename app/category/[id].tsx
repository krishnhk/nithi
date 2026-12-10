import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { categoryView } from '../../src/domain/series';
import { RangeKey, rangeLabel, rangeOf } from '../../src/domain/ranges';
import { TODAY } from '../../src/domain/clock';
import { diffDays, monthOf, shiftMonth } from '../../src/domain/dates';
import { PeriodBar } from '../../src/ui/PeriodBar';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { BarChart } from '../../src/ui/BarChart';
import { TxnRow } from '../../src/ui/TxnRow';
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
  // Against the period before (last month, or last year); not for "all time".
  const prevAnchor = range === 'month' ? shiftMonth(anchor, -1) : range === 'year' ? `${+anchor.slice(0, 4) - 1}${anchor.slice(4)}` : null;
  const prev = prevAnchor ? categoryView(txns, categories, sub ?? id, range, prevAnchor).total : 0;
  const diff = v.total - prev, worse = income ? diff < 0 : diff > 0;
  const [from, to] = rangeOf(range, anchor), first = v.list.length ? v.list[v.list.length - 1].date : from;
  const start = range === 'all' ? first : from, end = to < TODAY ? to : TODAY, days = Math.max(1, diffDays(start, end) + 1);
  const biggest = v.list.reduce((m, x) => Math.max(m, myShare(x)), 0);
  const unit = range === 'year' ? 'year' : 'month';
  return (
    <Screen header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }} numberOfLines={1}>{name}</Txt>}>
      <PeriodBar range={range} anchor={anchor} onRange={setRange} onAnchor={setAnchor} />
      <View style={{ paddingTop: 12, gap: 2 }}>
        <Txt v="label" color="muted">{subName ? `${name} › ${subName}` : name} · {income ? 'received' : 'spent'} in {rangeLabel(range, anchor)}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <Amt value={v.total} v="display" color={income ? 'income' : 'text'} style={{ fontSize: 40, lineHeight: 48, letterSpacing: -1.4 }} />
          {prevAnchor && prev > 0 && diff !== 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: (worse ? t.warn : t.accent) + '22' }}>
              <Icon name={diff > 0 ? 'arrow-up-right' : 'arrow-down-left'} size={13} color={worse ? t.warn : t.accent} />
              <Amt value={Math.abs(diff)} v="label" color={worse ? 'warn' : 'accent'} /><Txt v="label" color={worse ? 'warn' : 'accent'}> vs last {unit}</Txt>
            </View>
          )}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
        {[{ k: range === 'year' ? 'Monthly average' : 'Daily average', v: <Amt value={Math.round(v.total / (range === 'year' ? Math.max(1, Math.min(12, +end.slice(5, 7))) : days))} v="h" /> },
          { k: 'Largest', v: <Amt value={biggest} v="h" /> },
          { k: 'Transactions', v: <Txt v="h">{v.list.length}</Txt> }].map(x => (
          <View key={x.k} style={{ flex: 1, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12, gap: 2 }}>
            <Txt v="caption" color="muted" style={{ fontSize: 11 }} numberOfLines={1}>{x.k}</Txt>{x.v}
          </View>
        ))}
      </View>

      {kids.length > 0 && base.total > 0 && (
        <View style={{ marginTop: 22, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt v="h">Where it went</Txt>
            {sub && <Pressable onPress={() => setSub(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Show all"><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Show all</Txt></Pressable>}
          </View>
          <View style={{ flexDirection: 'row', gap: 3, height: 12, borderRadius: 6, overflow: 'hidden' }}>
            {parts.map(x => <View key={x.id} style={{ flex: x.value, backgroundColor: x.color, opacity: sub && sub !== x.id ? 0.25 : 1 }} />)}
          </View>
          <View>
            {parts.map(x => {
              const on = sub === x.id, general = x.id === id;
              return (
                <Pressable key={x.id} disabled={general} onPress={() => setSub(on ? null : x.id)} accessibilityRole="button" accessibilityLabel={x.name} accessibilityState={{ selected: on }}
                  style={({ pressed }) => ({ paddingVertical: 11, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: 14, gap: 7, backgroundColor: on ? t.text + '1F' : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: x.color }} />
                    <Txt v="semi" style={{ flex: 1 }} numberOfLines={1}>{x.name}</Txt>
                    <Amt value={x.value} v="semi" />
                  </View>
                  <View style={{ height: 5, borderRadius: 3, backgroundColor: t.surface2, overflow: 'hidden' }}><View style={{ width: `${Math.max(2, (x.value / top) * 100)}%`, height: 5, borderRadius: 3, backgroundColor: x.color }} /></View>
                </Pressable>
              );
            })}
          </View>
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
