import { useMemo, useState } from 'react';
import { inr } from '../../src/ui/format';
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
import { Donut } from '../../src/ui/Donut';

export default function Insights() {
  const t = useTheme(); const router = useRouter(); const { txns, categories } = useStore();
  const { range, setRange, anchor, setAnchor } = usePeriod('/insights');
  const [a, z] = rangeOf(range, anchor);
  const list = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const T = totals(list);
  const exp = byCategory(list, categories, 'expense'), inc = byCategory(list, categories, 'income');
  /** One accent colour in fading tints, darkest for the biggest category. */
  const tint = (i: number) => t.accent + ['FF', 'C7', '96', '6B', '45', '2E'][Math.min(i, 5)];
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

          <View style={{ flexDirection: 'row', backgroundColor: t.surface2, borderRadius: 14, padding: 3, gap: 2, marginTop: 4 }}>
            {([['expense', 'Expenses', T.expense], ['income', 'Income', T.income]] as const).map(([k, label, val]) => (
              <Pressable key={k} onPress={() => setOnly(k)} accessibilityRole="button" accessibilityState={{ selected: only === k }} accessibilityLabel={`Show ${label.toLowerCase()}`}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 11, backgroundColor: only === k ? t.surface : 'transparent', borderWidth: 1, borderColor: only === k ? t.line : 'transparent' }}>
                <Txt v="semi" color={only === k ? 'text' : 'muted'} style={{ fontSize: 13 }}>{label} {inr(val)}</Txt>
              </Pressable>
            ))}
          </View>

          {shown.length ? (
            <Card style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
              <Donut parts={shown.map((c, i) => ({ key: c.id, value: c.value, color: tint(i) }))} total={shownTotal} label={only === 'expense' ? 'Spent' : 'Earned'} replay={`${only}|${range}|${anchor}`} />
              <View style={{ marginTop: 10 }}>
                {shown.map((c, i) => (
                  <Pressable key={c.id} onPress={() => open(c.id)} accessibilityRole="button" accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: tint(i) }} />
                    <Txt v="semi" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>{c.name}</Txt>
                    <Amt value={c.value} v="semi" style={{ fontSize: 15 }} />
                  </Pressable>
                ))}
              </View>
            </Card>
          ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14, textAlign: 'center' }}>No {only === 'income' ? 'income' : 'expenses'} in this range.</Txt>}
        </>
      )}
    </Screen>
  );
}
