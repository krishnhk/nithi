import { useMemo, useState } from 'react';
import { inr } from '../../src/ui/format';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { byCategory, totals, txnsIn } from '../../src/domain/calc';
import { byTag, tagColor } from '../../src/domain/tags';
import { rangeOf } from '../../src/domain/ranges';
import { usePeriod } from '../../src/lib/usePeriod';
import { PeriodBar, periodSwipe } from '../../src/ui/PeriodBar';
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
  const open = (id: string) => router.push({ pathname: '/category/[id]', params: { id, range, anchor } });
  const [only, setOnly] = useState<'income' | 'expense'>('expense'), [by, setBy] = useState<'category' | 'tag'>('category');
  const tagParts = useMemo(() => byTag(list, only).map(g => ({ ...g, color: g.id ? tagColor(g.id) : '#8A8F8C' })), [list, only]);
  const shown = by === 'tag' ? tagParts : only === 'expense' ? exp : inc, shownTotal = (only === 'expense' ? T.expense : T.income) || 1;

  return (
    <Screen {...periodSwipe(range, anchor, setAnchor)} header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Insights</Txt>}>
      <PeriodBar range={range} anchor={anchor} onRange={setRange} onAnchor={setAnchor} choices={['month', 'year']} />

      {!list.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="bar-chart-2" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>Not enough data for this period</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Insights appear once there are income or expense records in the range. Try a wider range.</Txt>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', backgroundColor: t.surface2, borderRadius: 14, padding: 3, gap: 2 }}>
            {([['expense', 'Expenses', T.expense], ['income', 'Income', T.income]] as const).map(([k, label, val]) => (
              <Pressable key={k} onPress={() => setOnly(k)} accessibilityRole="button" accessibilityState={{ selected: only === k }} accessibilityLabel={`Show ${label.toLowerCase()}`}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 11, backgroundColor: only === k ? t.surface : 'transparent', borderWidth: 1, borderColor: only === k ? t.line : 'transparent' }}>
                <Txt v="semi" color={only === k ? 'text' : 'muted'} style={{ fontSize: 13 }}>{label} {inr(val)}</Txt>
              </Pressable>
            ))}
          </View>

          <View style={{ flexDirection: 'row', alignSelf: 'flex-end', backgroundColor: t.surface2, borderRadius: 999, padding: 2 }}>
            {(['category', 'tag'] as const).map(k => (
              <Pressable key={k} onPress={() => setBy(k)} accessibilityRole="button" accessibilityState={{ selected: by === k }} accessibilityLabel={`Group by ${k}`}
                style={{ paddingHorizontal: 14, paddingVertical: 5, borderRadius: 999, backgroundColor: by === k ? t.surface : 'transparent' }}>
                <Txt v="semi" color={by === k ? 'text' : 'muted'} style={{ fontSize: 12.5 }}>{k === 'category' ? 'Category' : 'Tag'}</Txt>
              </Pressable>
            ))}
          </View>

          {shown.length ? (
            <>
              <Donut parts={shown.map((c, i) => ({ key: c.id, value: c.value, color: c.color }))} total={shownTotal} label={only === 'expense' ? 'Spent' : 'Earned'} replay={`${only}|${range}|${anchor}`} />
              <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
                {shown.map((c, i) => (
                  <Pressable key={c.id} onPress={() => (by === 'tag' ? undefined : open(c.id))} accessibilityRole="button" accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.color }} />
                    <Txt v="body" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>{c.name}</Txt>
                    <Txt v="caption" color="muted" style={{ fontSize: 13, width: 40, textAlign: 'right' }}>{c.value / shownTotal < 0.005 ? '<1%' : `${Math.round((c.value / shownTotal) * 100)}%`}</Txt>
                    <Amt value={c.value} v="semi" style={{ fontSize: 15, minWidth: 74, textAlign: 'right' }} />
                  </Pressable>
                ))}
              </Card>
            </>
          ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14, textAlign: 'center' }}>No {only === 'income' ? 'income' : 'expenses'} in this range.</Txt>}
        </>
      )}
    </Screen>
  );
}
