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
import { inr } from '../../src/ui/format';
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
          <View style={{ gap: 4, marginTop: 10, paddingBottom: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Txt v="label" color="muted">Net savings</Txt>
              <Txt v="semi" color={T.savings >= 0 ? 'income' : 'danger'} style={{ fontSize: 12.5 }}>{T.income <= 0 ? 'No income recorded' : T.savings < 0 ? 'Spent more than you earned' : `${T.rate}% of income`}</Txt>
            </View>
            <Amt value={T.savings} sign v="display" color={T.savings >= 0 ? 'income' : 'danger'} style={{ fontSize: 38, lineHeight: 44, letterSpacing: -1.5 }} />
            {T.income > 0 && (() => {
              const f = Math.min(1, Math.max(0, T.savings / T.income)), col = T.savings >= 0 ? t.income : t.danger;
              return (
                <View style={{ gap: 4, marginTop: 6 }}>
                  <View style={{ height: 18, justifyContent: 'center' }}>
                    <View style={{ height: 4, borderRadius: 2, backgroundColor: t.line }} />
                    <View style={{ position: 'absolute', left: 0, width: `${f * 100}%`, height: 4, borderRadius: 2, backgroundColor: col }} />
                    <View style={{ position: 'absolute', left: `${f * 100}%`, marginLeft: f * 100 > 96 ? -16 : f * 100 < 4 ? 0 : -8, width: 16, height: 16, borderRadius: 8, backgroundColor: col, borderWidth: 3, borderColor: t.bg }} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Txt v="caption" color="muted" style={{ fontSize: 11.5 }}>₹0</Txt>
                    <Txt v="caption" color="muted" style={{ fontSize: 11.5 }}>Income {inr(T.income)}</Txt>
                  </View>
                </View>
              );
            })()}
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
            <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
              {shown.map((c, i) => (
                <Pressable key={c.id} onPress={() => open(c.id)} accessibilityRole="button" accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  <View style={{ flex: 1, gap: 7 }}>
                    <Txt v="semi" style={{ fontSize: 14.5 }} numberOfLines={1}>{c.name}</Txt>
                    <View style={{ height: 6, borderRadius: 3, backgroundColor: t.surface2, overflow: 'hidden' }}><View style={{ width: `${Math.max(3, (c.value / shownTotal) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: c.color }} /></View>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2, width: 84 }}>
                    <Amt value={c.value} v="semi" style={{ fontSize: 14.5 }} />
                    <Txt v="caption" color="muted" style={{ fontSize: 11.5 }}>{Math.round((c.value / shownTotal) * 100)}%</Txt>
                  </View>
                </Pressable>
              ))}
            </Card>
          ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14, textAlign: 'center' }}>No {only === 'income' ? 'income' : 'expenses'} in this range.</Txt>}
        </>
      )}
    </Screen>
  );
}
