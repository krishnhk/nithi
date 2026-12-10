import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { RangeKey, rangeLabel, rangeOf } from '../../src/domain/ranges';
import { TODAY } from '../../src/domain/clock';
import { dayLabel, MONTHS, monthBounds, monthOf, mShort, shiftMonth } from '../../src/domain/dates';
import { catMatch, myShare } from '../../src/domain/calc';
import type { Txn } from '../../src/domain/types';
import { PeriodStepper } from '../../src/ui/PeriodStepper';
import { periodSwipe } from '../../src/ui/PeriodBar';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { TrendLine, type TrendPoint } from '../../src/ui/TrendLine';
import { TxnRow } from '../../src/ui/TxnRow';

/** What is selected below the total: everything in the category (null), only what was logged on the main category itself ('self', shown as Other), or one subcategory. */
type Sel = null | 'self' | string;

export default function CategoryDetail() {
  const t = useTheme();
  const p = useLocalSearchParams<{ id: string; range: RangeKey; anchor: string }>(); const id = p.id;
  const range: RangeKey = p.range === 'year' ? 'year' : 'month'; const [anchor, setAnchor] = useState(p.anchor ?? monthOf(TODAY));
  const { txns, categories } = useStore();
  const [sel, setSel] = useState<Sel>(null);
  const root = categories.find(c => c.id === id), kind = root?.kind === 'income' ? 'income' : 'expense', income = kind === 'income';
  const kids = categories.filter(c => c.parentId === id);
  const name = root?.name ?? 'Category';
  const inScope = (x: Txn, s: Sel) => x.type === kind && (s === null ? catMatch(categories, x.categoryId, id) : s === 'self' ? x.categoryId === id : x.categoryId === s);
  const sumOf = (items: Txn[]) => items.reduce((n, x) => n + myShare(x), 0);
  const within = (from: string, to: string, s: Sel) => txns.filter(x => x.date >= from && x.date <= to && inScope(x, s));

  const [from, to] = rangeOf(range, anchor);
  const base = within(from, to, null).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const list = base.filter(x => inScope(x, sel));
  const total = sumOf(list), baseTotal = sumOf(base);
  const selName = sel === 'self' ? 'Other' : sel ? categories.find(c => c.id === sel)?.name : null;
  const color = (sel && sel !== 'self' ? categories.find(c => c.id === sel)?.color : root?.color) ?? t.accent;

  // The subcategory rows, biggest first. Money logged on the main category itself comes last as "Other".
  const subs = kids.map(k => ({ key: k.id as Sel, name: k.name, color: k.color, value: sumOf(base.filter(x => x.categoryId === k.id)) })).sort((a, b) => b.value - a.value);
  const general = sumOf(base.filter(x => x.categoryId === id));
  const parts = general > 0 ? [...subs, { key: 'self' as Sel, name: 'Other', color: t.muted, value: general }] : subs;

  // Against the period before (last month, or last year); not for "all time".
  const prevAnchor = range === 'month' ? shiftMonth(anchor, -1) : range === 'year' ? `${+anchor.slice(0, 4) - 1}${anchor.slice(4)}` : null;
  const prev = prevAnchor ? sumOf(within(...rangeOf(range, prevAnchor), sel)) : 0;
  const diff = total - prev, worse = income ? diff < 0 : diff > 0, unit = range === 'year' ? 'year' : 'month';

  // The trend: the last eight months, or the last six years.
  const trend: TrendPoint[] = range === 'month'
    ? Array.from({ length: 8 }, (_, k) => { const mo = shiftMonth(anchor, k - 7), [y, m] = mo.split('-').map(Number), [a, b] = monthBounds(mo); return { key: mo, label: MONTHS[m - 1].slice(0, 3), full: `${MONTHS[m - 1]} ${y}`, value: sumOf(within(a, b, sel)) }; })
    : Array.from({ length: 6 }, (_, k) => { const y = (range === 'year' ? +anchor.slice(0, 4) : +TODAY.slice(0, 4)) + k - 5; return { key: String(y), label: String(y), full: String(y), value: sumOf(within(`${y}-01-01`, `${y}-12-31`, sel)) }; });

  const groups = (() => { const m = new Map<string, Txn[]>(); list.forEach(x => m.set(x.date, [...(m.get(x.date) ?? []), x])); return [...m.entries()]; })();

  return (
    <Screen {...periodSwipe(range, anchor, setAnchor)} header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }} numberOfLines={1}>{name}</Txt>}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44 }}>
        <Txt v="label" color="muted" numberOfLines={1} style={{ flexShrink: 1 }}>{selName ? `${selName} · ` : ''}{income ? 'Received' : 'Spent'}</Txt>
        <PeriodStepper minWidth={64} label={range === 'month' ? mShort(anchor) : rangeLabel(range, anchor)} onPrev={() => setAnchor(shiftMonth(anchor, range === 'year' ? -12 : -1))} onNext={() => setAnchor(shiftMonth(anchor, range === 'year' ? 12 : 1))}
          nextDisabled={range === 'year' ? shiftMonth(anchor, 12).slice(0, 4) > TODAY.slice(0, 4) : shiftMonth(anchor, 1) > monthOf(TODAY)} />
      </View>
      <View style={{ marginTop: -10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          <Amt value={total} v="display" color={income ? 'income' : 'text'} style={{ fontSize: 36, lineHeight: 42, letterSpacing: -1.2 }} />
          {prevAnchor && prev > 0 && diff !== 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: (worse ? t.warn : t.accent) + '22' }}>
              <Icon name={diff > 0 ? 'arrow-up-right' : 'arrow-down-left'} size={13} color={worse ? t.warn : t.accent} />
              <Amt value={Math.abs(diff)} v="label" color={worse ? 'warn' : 'accent'} /><Txt v="label" color={worse ? 'warn' : 'accent'}> vs last {unit}</Txt>
            </View>
          )}
        </View>
      </View>

      {kids.length > 0 && baseTotal > 0 && (
        <Card style={{ marginTop: 12, padding: 0, overflow: 'hidden' }}>
          {[{ key: null as Sel, name: 'All', color: root?.color ?? color, value: baseTotal }, ...parts].map((x, i) => {
            const on = sel === x.key;
            return (
              <Pressable key={String(x.key)} onPress={() => setSel(x.key)} accessibilityRole="button" accessibilityLabel={x.name} accessibilityState={{ selected: on }}
                style={({ pressed }) => ({ paddingVertical: 10, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, backgroundColor: on ? t.text + '14' : 'transparent', opacity: pressed ? 0.7 : 1 })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {x.key === null
                    ? <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: t.text }} />
                    : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.color }} />}
                  <Txt v={on ? 'semi' : 'body'} color={on ? 'text' : 'muted'} style={{ flex: 1 }} numberOfLines={1}>{x.name}</Txt>
                  <Amt value={x.value} v="semi" />
                </View>
              </Pressable>
            );
          })}
        </Card>
      )}

      {trend.some(p => p.value > 0) && (
        <Card style={{ marginTop: 10, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 8 }}>
          <TrendLine data={trend} color={color} />
        </Card>
      )}

      <Txt v="h" style={{ marginTop: 14 }}>{selName ? `${selName} transactions` : 'Transactions'}</Txt>
      {groups.length ? (
        <Card style={{ paddingVertical: 0, paddingHorizontal: 0, overflow: 'hidden' }}>
          {groups.map(([date, items]) => (
            <View key={date}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 9, backgroundColor: t.surface2 }}>
                <Txt v="label" color="muted" style={{ fontFamily: t.font.semi }}>{dayLabel(date, TODAY)}</Txt>
                <Amt value={sumOf(items)} v="label" color="muted" />
              </View>
              <View style={{ paddingHorizontal: 16 }}>
                {items.map((x, i) => <TxnRow key={x.id} tx={x} meta="category-account" last={i === items.length - 1} />)}
              </View>
            </View>
          ))}
        </Card>
      ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No {(selName ?? name).toLowerCase()} transactions in this period.</Txt>}
    </Screen>
  );
}
