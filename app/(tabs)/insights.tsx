import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { byCategory, totals, txnsIn } from '../../src/domain/calc';
import { byTag } from '../../src/domain/tags';
import { CAT_COLORS } from '../../src/domain/categories';
import { rangeOf } from '../../src/domain/ranges';
import { TODAY } from '../../src/domain/clock';
import { usePeriod } from '../../src/lib/usePeriod';
import { PeriodBar, periodSwipe } from '../../src/ui/PeriodBar';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';
import { Donut } from '../../src/ui/Donut';
import { RotateHint } from '../../src/ui/RotateHint';
import { CategoryMovers } from '../../src/ui/CategoryMovers';
import { monthOf } from '../../src/domain/dates';

export default function Insights() {
  const t = useTheme(); const router = useRouter(); const { txns, categories } = useStore();
  const { range, setRange, anchor, setAnchor } = usePeriod('/insights');
  const [a, z] = rangeOf(range, anchor);
  const list = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const T = totals(list), future = a > TODAY;
  const exp = byCategory(list, categories, 'expense'), inc = byCategory(list, categories, 'income');
  const open = (id: string) => router.push({ pathname: '/category/[id]', params: { id, range, anchor } });
  const [only, setOnly] = useState<'income' | 'expense'>('expense'), [by, setBy] = useState<'category' | 'tag'>('category');
  // Each tag gets the next colour from the category palette, biggest first, so neighbours always differ. "No tag" stays neutral grey.
  const tagParts = useMemo(() => { let n = 0; return byTag(list, only).map(g => ({ ...g, color: g.id ? CAT_COLORS[n++ % CAT_COLORS.length] as string : t.neutralDot })); }, [list, only, t.neutralDot]);
  const shown = by === 'tag' ? tagParts : only === 'expense' ? exp : inc, shownTotal = (only === 'expense' ? T.expense : T.income) || 1;

  return (
    <Screen {...periodSwipe(range, anchor, setAnchor)} header={(
      <View>
        <View style={{ minHeight: 40, justifyContent: 'center' }}><Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Insights</Txt></View>
        <PeriodBar range={range} anchor={anchor} onRange={setRange} onAnchor={setAnchor} choices={['month', 'year']} />
      </View>
    )}>

      {!list.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="bar-chart-2" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 20 }}>{future ? 'Nothing recorded yet' : 'Not enough data for this period'}</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>{future ? 'This period has not started. Insights appear once there are records.' : 'Insights appear once there are income or expense records in the range. Try a wider range.'}</Txt>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: t.segLine, backgroundColor: t.surface, borderRadius: 14, overflow: 'hidden' }}>
            {([['expense', 'Expense'], ['income', 'Income']] as const).map(([k, label], i) => (
              <Pressable key={k} onPress={() => setOnly(k)} accessibilityRole="tab" accessibilityState={{ selected: only === k }} accessibilityLabel={`Show ${label.toLowerCase()}`}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.segLine, backgroundColor: only === k ? t.segOn : 'transparent' }}>
                <Txt v="semi" style={{ fontSize: 14, color: only === k ? t.accent : t.muted }}>{label}</Txt>
              </Pressable>
            ))}
          </View>

          {shown.length ? (
            <>
              <Donut parts={shown.map((c, i) => ({ key: c.id, value: c.value, color: c.color }))} total={shownTotal} label={only === 'expense' ? 'Spent' : 'Earned'} replay={`${only}|${range}|${anchor}`} />
              <RotateHint />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
                <Txt v="h" style={{ fontSize: 16 }}>{by === 'tag' ? 'By tag' : 'By category'}</Txt>
                <Pressable onPress={() => setBy(by === 'tag' ? 'category' : 'tag')} accessibilityRole="button" accessibilityLabel={by === 'tag' ? 'Group by category' : 'Group by tag'} hitSlop={8}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  <Icon name={by === 'tag' ? 'grid' : 'tag'} size={12} color={t.muted} />
                  <Txt v="semi" color="muted" style={{ fontSize: 12 }}>{by === 'tag' ? 'Category' : 'Tag'}</Txt>
                </Pressable>
              </View>
              <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
                {shown.map((c, i) => (
                  <Pressable key={c.id} onPress={() => (by === 'tag' ? router.push({ pathname: '/tag/[name]', params: { name: c.id || '_none', kind: only, range, anchor } }) : open(c.id))} accessibilityRole="button" accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.color }} />
                    <Txt v="body" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>{c.name}</Txt>
                    <Txt v="caption" color="muted" style={{ fontSize: 13, width: 40, textAlign: 'right' }}>{c.value / shownTotal < 0.005 ? '<1%' : `${Math.round((c.value / shownTotal) * 100)}%`}</Txt>
                    <Amt value={c.value} v="semi" style={{ fontSize: 15, minWidth: 74, textAlign: 'right' }} />
                  </Pressable>
                ))}
              </Card>
              {range === 'month' && only === 'expense' && by === 'category' && <CategoryMovers month={monthOf(anchor)} />}
            </>
          ) : <Txt v="caption" color="muted" style={{ paddingVertical: 14, textAlign: 'center' }}>No {only === 'income' ? 'income' : 'expenses'} in this range.</Txt>}
        </>
      )}
    </Screen>
  );
}
