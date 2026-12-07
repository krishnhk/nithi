import { goBack } from '../../src/lib/nav';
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

export default function CategoryDetail() {
  const t = useTheme(); const router = useRouter();
  const p = useLocalSearchParams<{ id: string; range: RangeKey; anchor: string }>(); const id = p.id;
  const [range, setRange] = useState<RangeKey>(p.range ?? 'month'); const [anchor, setAnchor] = useState(p.anchor ?? monthOf(TODAY));
  const { txns, categories } = useStore();
  const v = categoryView(txns, categories, id, range, anchor);
  const name = v.cat?.name ?? 'Category', color = v.cat?.color ?? t.accent, income = v.kind === 'income';
  const back = <Pressable onPress={() => goBack(router)} hitSlop={10} accessibilityLabel="Back" style={{ padding: 6, marginLeft: -6 }}><Icon name="chevron-left" size={24} /></Pressable>;
  const barLabel = range === 'month' ? 5 : 1;
  return (
    <Screen header={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{back}<Txt v="title" style={{ flex: 1 }} numberOfLines={1}>{name}</Txt></View>}>
      <PeriodBar range={range} anchor={anchor} onRange={setRange} onAnchor={setAnchor} />
      <View style={{ paddingTop: 10, gap: 4 }}>
        <Txt v="label" color="muted">{income ? 'Received' : 'Spent'} · {rangeLabel(range, anchor)}</Txt>
        <Amt value={v.total} v="display" color={income ? 'income' : 'text'} style={{ fontSize: 34, letterSpacing: -1.3 }} />
        <Txt v="caption" color="muted">{v.list.length} transaction{v.list.length === 1 ? '' : 's'}</Txt>
      </View>

      <View style={{ marginTop: 20, paddingTop: 18, borderTopWidth: 1, borderTopColor: t.line }}>
        <Txt v="h" style={{ marginBottom: 14 }}>{range === 'month' ? 'By day' : range === 'year' ? 'By month' : 'By year'}</Txt>
        <BarChart data={v.points} color={color} labelEvery={barLabel} />
      </View>

      <Txt v="h" style={{ marginTop: 26 }}>Transactions</Txt>
      {v.list.length ? <View>{v.list.map((x, i) => <TxnRow key={x.id} tx={x} meta="account-date" last={i === v.list.length - 1} />)}</View>
        : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No {name.toLowerCase()} transactions in this period.</Txt>}
    </Screen>
  );
}
