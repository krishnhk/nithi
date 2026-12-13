import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { RangeKey, rangeLabel, rangeOf } from '../../src/domain/ranges';
import { TODAY } from '../../src/domain/clock';
import { dayLabel, MONTHS, monthBounds, monthOf, mShort, shiftMonth } from '../../src/domain/dates';
import { myShare } from '../../src/domain/calc';
import type { Txn } from '../../src/domain/types';
import { PeriodStepper } from '../../src/ui/PeriodStepper';
import { periodSwipe } from '../../src/ui/PeriodBar';
import { Screen } from '../../src/ui/Screen';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { BackButton } from '../../src/ui/BackButton';
import { Amt } from '../../src/ui/Amt';
import { TrendLine, type TrendPoint } from '../../src/ui/TrendLine';
import { TxnRow } from '../../src/ui/TxnRow';

/** Everything with one tag (or with none, name `_none`) for one kind, in the period Insights was showing. Loans stay out, like the Insights totals. */
export default function TagDetail() {
  const t = useTheme();
  const p = useLocalSearchParams<{ name: string; kind: string; range: RangeKey; anchor: string }>();
  const none = p.name === '_none', tag = none ? '' : p.name, income = p.kind === 'income';
  const range: RangeKey = p.range === 'year' ? 'year' : 'month'; const [anchor, setAnchor] = useState(p.anchor ?? monthOf(TODAY));
  const { txns } = useStore();
  const [from, to] = rangeOf(range, anchor);
  const within = (a: string, b: string) => txns.filter(x => x.date >= a && x.date <= b && x.type === (income ? 'income' : 'expense') && !x.loanWith && (none ? !x.tags?.length : x.tags?.includes(tag)));
  const list = within(from, to).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const sumOf = (items: Txn[]) => items.reduce((n, x) => n + myShare(x), 0);
  // The trend: the last eight months, or the last six years.
  const trend: TrendPoint[] = range === 'month'
    ? Array.from({ length: 8 }, (_, k) => { const mo = shiftMonth(anchor, k - 7), [y, m] = mo.split('-').map(Number), [a, b] = monthBounds(mo); return { key: mo, label: MONTHS[m - 1].slice(0, 3), full: `${MONTHS[m - 1]} ${y}`, value: sumOf(within(a, b)) }; })
    : Array.from({ length: 6 }, (_, k) => { const y = +anchor.slice(0, 4) + k - 5; return { key: String(y), label: String(y), full: String(y), value: sumOf(within(`${y}-01-01`, `${y}-12-31`)) }; });
  const groups = (() => { const m = new Map<string, Txn[]>(); list.forEach(x => m.set(x.date, [...(m.get(x.date) ?? []), x])); return [...m.entries()]; })();

  return (
    <Screen tabbar={true} {...periodSwipe(range, anchor, setAnchor)} header={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><BackButton /><View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: (t.accent) + '22', alignItems: 'center', justifyContent: 'center' }}><Icon name={"tag"} size={20} color={t.accent} /></View><View style={{ flexShrink: 1 }}><Txt v="title" style={{ fontSize: 22, lineHeight: 26, letterSpacing: -0.6 }} numberOfLines={1}>{none ? 'No tag' : tag}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12 }}>Tag</Txt></View></View>}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44 }}>
        <Txt v="label" color="muted">{income ? 'Received' : 'Spent'}</Txt>
        <PeriodStepper minWidth={64} label={range === 'month' ? mShort(anchor) : rangeLabel(range, anchor)} onPrev={() => setAnchor(shiftMonth(anchor, range === 'year' ? -12 : -1))} onNext={() => setAnchor(shiftMonth(anchor, range === 'year' ? 12 : 1))}
          nextDisabled={range === 'year' ? shiftMonth(anchor, 12).slice(0, 4) > TODAY.slice(0, 4) : shiftMonth(anchor, 1) > monthOf(TODAY)} />
      </View>
      <View style={{ marginTop: -10 }}>
        <Amt value={sumOf(list)} v="display" color={income ? 'income' : 'text'} style={{ fontSize: 36, lineHeight: 42, letterSpacing: -1.2 }} />
      </View>
      {trend.some(p => p.value > 0) && (
        <Card style={{ marginTop: 10, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 8 }}>
          <TrendLine data={trend} color={income ? t.income : t.accent} />
        </Card>
      )}

      <Txt v="h" style={{ marginTop: 14 }}>Transactions</Txt>
      {groups.length ? (
        <Card style={{ paddingVertical: 0, paddingHorizontal: 0, overflow: 'hidden' }}>
          {groups.map(([date, items]) => (
            <View key={date}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 9, backgroundColor: t.surface2 }}>
                <Txt v="label" color="muted" style={{ fontFamily: t.font.semi }}>{dayLabel(date, TODAY)}</Txt>
                <Amt value={sumOf(items)} v="label" color="muted" />
              </View>
              <View style={{ paddingHorizontal: 16 }}>
                {items.map((x, i) => <TxnRow key={x.id} tx={x} meta="category" hideTag={tag} last={i === items.length - 1} />)}
              </View>
            </View>
          ))}
        </Card>
      ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No transactions with this tag in this period.</Txt>}
    </Screen>
  );
}
