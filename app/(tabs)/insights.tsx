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
import { Donut } from '../../src/ui/Donut';
import { Card } from '../../src/ui/Card';

const Heading = ({ title, right }: { title: string; right?: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, paddingBottom: 6 }}>
    <Txt v="h">{title}</Txt>{right}
  </View>
);

export default function Insights() {
  const t = useTheme(); const router = useRouter(); const { txns, categories } = useStore();
  const { range, setRange, anchor, setAnchor } = usePeriod('/insights');
  const [a, z] = rangeOf(range, anchor);
  const list = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const T = totals(list);
  const exp = byCategory(list, categories, 'expense'), inc = byCategory(list, categories, 'income');
  const open = (id: string) => router.push({ pathname: '/category/[id]', params: { id, range, anchor } });
  const [only, setOnly] = useState<'income' | 'expense'>('income'); // opens on income; tap Expenses to switch
  const rule = { borderTopWidth: 1, borderTopColor: t.line } as const;

  return (
    <Screen rule ruleGap={4} header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Insights</Txt>}>
      <PeriodBar range={range} anchor={anchor} onRange={setRange} onAnchor={setAnchor} />

      {!list.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="bar-chart-2" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>Not enough data for this period</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Insights appear once there are income or expense records in the range. Try a wider range.</Txt>
        </View>
      ) : (
        <>
          <Card hero style={{ gap: 14, paddingVertical: 20, marginTop: 8 }}>
            <View style={{ gap: 4 }}>
              <Txt v="label" color="heroFg" style={{ opacity: 0.7 }}>Net savings</Txt>
              <Amt value={T.savings} sign v="display" color={T.savings >= 0 ? 'income' : 'danger'} style={{ fontSize: 36, letterSpacing: -1.3 }} />
              <Txt v="caption" color="heroFg" style={{ opacity: 0.7 }}>{T.income > 0 ? `${T.rate}% of income saved` : 'No income recorded'}</Txt>
            </View>
            <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: t.heroLine, paddingTop: 14 }}>
              {([['income', 'Income', T.income, 'income'], ['expense', 'Expenses', -T.expense, 'expense']] as const).map(([k, label, val, col], i) => (
                <Pressable key={k} onPress={() => setOnly(k)} accessibilityRole="button" accessibilityState={{ selected: only === k }} accessibilityLabel={`Show ${label.toLowerCase()} only`}
                  style={{ flex: 1, gap: 4, paddingLeft: i ? 16 : 0, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.heroLine, opacity: only !== k ? 0.45 : 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Txt v="label" color="heroFg" style={{ opacity: 0.7 }}>{label}</Txt>
                    <View style={{ height: 3, width: 14, borderRadius: 2, backgroundColor: only === k ? t.accent : 'transparent' }} />
                  </View>
                  <Amt value={val} sign v="h" color={col} />
                </Pressable>
              ))}
            </View>
          </Card>

          {only === 'expense' && <>
          <Heading title="Expense" right={<Amt value={T.expense} v="label" color="muted" />} />
          {exp.length ? (
            <>
              <View style={{ alignItems: 'center', paddingVertical: 12 }}><Donut items={exp} total={T.expense} label="Spent" /></View>
              {exp.map((c, i) => (
                <Pressable key={c.id} onPress={() => open(c.id)} accessibilityRole='button' accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderTopColor: t.line, borderBottomWidth: i === exp.length - 1 ? 1 : 0, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.color }} />
                  <Txt v="h" style={{ flex: 1 }} numberOfLines={1}>{c.name}</Txt>
                  <Txt v="caption" color="muted">{Math.round((c.value / T.expense) * 100)}%</Txt>
                  <Amt value={c.value} v="h" style={{ minWidth: 76, textAlign: 'right' }} />
                </Pressable>
              ))}
            </>
          ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No expenses in this range.</Txt>}

          </>}

          {only === 'income' && (
            <>
              <Heading title="Income" right={<Amt value={T.income} v="label" color="muted" />} />
              {!inc.length && <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No income in this range.</Txt>}
              {inc.length > 0 && <View style={{ alignItems: 'center', paddingVertical: 12 }}><Donut items={inc.map(c => ({ value: c.value, color: c.color }))} total={T.income} label="Earned" unit="source" /></View>}
              {inc.map((c, i) => (
                <Pressable key={c.id} onPress={() => open(c.id)} accessibilityRole='button' accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: 1, borderTopColor: t.line, borderBottomWidth: i === inc.length - 1 ? 1 : 0, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.color }} />
                  <Txt v="h" style={{ flex: 1 }} numberOfLines={1}>{c.name}</Txt>
                  <Txt v="caption" color="muted">{Math.round((c.value / T.income) * 100)}%</Txt>
                  <Amt value={c.value} v="h" style={{ minWidth: 76, textAlign: 'right' }} />
                </Pressable>
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
