import { useMemo } from 'react';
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
import { StatCell } from '../../src/ui/StatCell';

const Heading = ({ title, right }: { title: string; right?: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 26, paddingBottom: 6 }}>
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
  const rule = { borderTopWidth: 1, borderTopColor: t.line } as const;

  return (
    <Screen rule ruleGap={4} header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Insights</Txt>}>
      <PeriodBar range={range} anchor={anchor} onRange={setRange} onAnchor={setAnchor} />

      {!list.length ? (
        <View style={{ alignItems: 'center', gap: 10, paddingTop: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="bar-chart-2" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>Not enough data for this period</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Insights appear once there are income or expense records in the range. Try a wider range.</Txt>
        </View>
      ) : (
        <>
          <View style={{ paddingTop: 12, gap: 4 }}>
            <Txt v="label" color="muted">Net savings</Txt>
            <Amt value={T.savings} sign v="display" color={T.savings >= 0 ? 'income' : 'danger'} style={{ fontSize: 34, letterSpacing: -1.3 }} />
            <Txt v="caption" color="muted">{T.income > 0 ? `${T.rate}% of income saved` : 'No income recorded'}</Txt>
          </View>
          <View style={[rule, { flexDirection: 'row', marginTop: 14 }]}>
            <StatCell label="Income"><Amt value={T.income} sign v="h" color="income" /></StatCell>
            <StatCell label="Expenses" border><Amt value={-T.expense} sign v="h" color="expense" /></StatCell>
          </View>

          <Heading title="Where it went" right={<Amt value={T.expense} v="label" color="muted" />} />
          {exp.length ? (
            <>
              <View style={{ alignItems: 'center', paddingVertical: 14 }}><Donut items={exp} total={T.expense} label="Expenses" /></View>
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

          {inc.length > 0 && (
            <>
              <Heading title="Income sources" right={<Amt value={T.income} v="label" color="muted" />} />
              {inc.map((c, i) => (
                <Pressable key={c.id} onPress={() => open(c.id)} accessibilityRole='button' accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ paddingVertical: 14, gap: 10, borderTopWidth: 1, borderTopColor: t.line, borderBottomWidth: i === inc.length - 1 ? 1 : 0, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.color }} />
                    <Txt v="h" style={{ flex: 1 }}>{c.name}</Txt>
                    <Txt v="caption" color="muted">{Math.round((c.value / T.income) * 100)}%</Txt>
                    <Amt value={c.value} sign v="h" color="income" />
                  </View>
                  <View style={{ height: 5, borderRadius: 3, backgroundColor: t.surface2 }}><View style={{ width: `${(c.value / T.income) * 100}%`, height: '100%', borderRadius: 3, backgroundColor: c.color }} /></View>
                </Pressable>
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
