import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { byCategory, totals, txnsIn } from '../../src/domain/calc';
import { rangeOf } from '../../src/domain/ranges';
import { usePeriod } from '../../src/lib/usePeriod';
import { PeriodBar } from '../../src/ui/PeriodBar';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';

export default function Insights() {
  const t = useTheme(); const router = useRouter(); const { txns, categories } = useStore();
  const { range, setRange, anchor, setAnchor } = usePeriod('/insights');
  const [a, z] = rangeOf(range, anchor);
  const list = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const T = totals(list);
  const exp = byCategory(list, categories, 'expense'), inc = byCategory(list, categories, 'income');
  const open = (id: string) => router.push({ pathname: '/category/[id]', params: { id, range, anchor } });
  const [only, setOnly] = useState<'income' | 'expense'>('expense'), shown = only === 'expense' ? exp : inc, shownTotal = (only === 'expense' ? T.expense : T.income) || 1;

  return (
    <Screen header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Insights</Txt>}>
      <PeriodBar range={range} anchor={anchor} onRange={setRange} onAnchor={setAnchor} choices={['month', 'year']} />

      {!list.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="bar-chart-2" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>Not enough data for this period</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Insights appear once there are income or expense records in the range. Try a wider range.</Txt>
        </View>
      ) : (
        <>
          <View style={{ marginTop: -4, paddingBottom: 6 }}>
            <Txt v="label" color="muted">Net savings</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <Amt value={T.savings} sign v="display" color={T.savings >= 0 ? 'income' : 'danger'} style={{ fontSize: 36, lineHeight: 42, letterSpacing: -1.2 }} />
              <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: (T.income > 0 && T.savings >= 0 ? t.accent : T.income > 0 ? t.danger : t.muted) + '22' }}>
                <Txt v="label" color={T.income > 0 ? (T.savings >= 0 ? 'accent' : 'danger') : 'muted'}>{T.income <= 0 ? 'No income' : T.savings < 0 ? 'Overspent' : `${T.rate}% saved`}</Txt>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            {([['expense', 'Expenses', T.expense], ['income', 'Income', T.income]] as const).map(([k, label, val]) => {
              const on = only === k;
              return (
                <Pressable key={k} onPress={() => setOnly(k)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Show ${label.toLowerCase()}`}
                  style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: on ? t.text + '1F' : 'transparent', borderWidth: 1, borderColor: on ? t.text + '26' : t.line }}>
                  <Txt v="label" color={on ? 'text' : 'muted'}>{label}</Txt>
                  <Amt value={val} v="semi" color={on ? 'text' : 'muted'} style={{ fontSize: 16 }} />
                </Pressable>
              );
            })}
          </View>

          {shown.length ? (
            <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
              {shown.map((c, i) => (
                <Pressable key={c.id} onPress={() => open(c.id)} accessibilityRole="button" accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ paddingVertical: 13, gap: 8, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.color }} />
                    <Txt v="semi" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>{c.name}</Txt>
                    <Txt v="caption" color="muted" style={{ fontSize: 12 }}>{Math.round((c.value / shownTotal) * 100)}%</Txt>
                    <Amt value={c.value} v="semi" style={{ fontSize: 15, minWidth: 70, textAlign: 'right' }} />
                  </View>
                  <View style={{ height: 4, borderRadius: 2, backgroundColor: t.surface2, overflow: 'hidden' }}><View style={{ width: `${Math.max(3, (c.value / shownTotal) * 100)}%`, height: 4, borderRadius: 2, backgroundColor: c.color }} /></View>
                </Pressable>
              ))}
            </Card>
          ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14, textAlign: 'center' }}>No {only === 'income' ? 'income' : 'expenses'} in this range.</Txt>}
        </>
      )}
    </Screen>
  );
}
