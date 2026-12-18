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
import { Segmented } from '../../src/ui/Segmented';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { inr } from '../../src/ui/format';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';
import { Donut } from '../../src/ui/Donut';
import { holdTips } from '../../src/lib/tipDismiss';
import { RotateHint } from '../../src/ui/RotateHint';
import { CategoryMovers } from '../../src/ui/CategoryMovers';
import { MONTHS, monthOf } from '../../src/domain/dates';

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

      {(
        <>
          <Segmented pill options={[{ key: 'expense', label: 'Expense' }, { key: 'income', label: 'Income' }]} value={only} onChange={setOnly} />

          {shown.length ? (
            <>
              <Donut parts={shown.map(c => ({ key: c.id, name: c.name, value: c.value, color: c.color }))} total={shownTotal} label={only === 'expense' ? 'Spent' : 'Earned'} replay={`${only}|${range}|${anchor}`} />
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2, marginTop: 10 }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 10, marginRight: 8 }}>
                  <Txt v="h" style={{ fontSize: 16 }}>{by === 'tag' ? 'By tag' : 'By category'}</Txt>
                  <Txt v="body" color="muted" numberOfLines={1} style={{ fontSize: 14, flexShrink: 1 }}>{inr(shownTotal)}</Txt>
                </View>
                <Pressable onPress={() => setBy(by === 'tag' ? 'category' : 'tag')} accessibilityRole="button" accessibilityLabel={by === 'tag' ? 'Group by category' : 'Group by tag'} hitSlop={8}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  <Icon name={by === 'tag' ? 'grid' : 'tag'} size={12} color={t.muted} />
                  <Txt v="semi" color="muted" style={{ fontSize: 12 }}>{by === 'tag' ? 'Category' : 'Tag'}</Txt>
                </Pressable>
              </View>
              <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
                {shown.map((c, i) => (
                  <Pressable key={c.id} onPressIn={holdTips} onPress={() => (by === 'tag' ? router.push({ pathname: '/tag/[name]', params: { name: c.id || '_none', kind: only, range, anchor } }) : open(c.id))} accessibilityRole="button" accessibilityLabel={`${c.name} transactions`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 16, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.color }} />
                    <Txt v="body" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>{c.name}</Txt>
                    <Txt v="caption" color="muted" style={{ fontSize: 13, width: 40, textAlign: 'right' }}>{c.value / shownTotal < 0.005 ? '<1%' : `${Math.round((c.value / shownTotal) * 100)}%`}</Txt>
                    <Amt value={c.value} v="semi" style={{ fontSize: 15, minWidth: 74, textAlign: 'right' }} />
                  </Pressable>
                ))}
              </Card>
              {range === 'month' && only === 'expense' && by === 'category' && <CategoryMovers month={monthOf(anchor)} />}
              <RotateHint />
            </>
          ) : (
            <>
              <Donut parts={[]} total={0} label="" replay={`${only}|${range}|${anchor}`} />
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, paddingHorizontal: 2, marginTop: 10 }}>
                <Txt v="h" style={{ fontSize: 16 }}>{by === 'tag' ? 'By tag' : 'By category'}</Txt>
                <Txt v="body" color="muted" style={{ fontSize: 14 }}>{inr(0)}</Txt>
              </View>
              <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
                <Txt v="caption" color="muted" style={{ fontSize: 15, textAlign: 'center', paddingVertical: 16 }}>{!list.length ? (future ? 'This period has not started yet' : `No records in ${range === 'year' ? anchor.slice(0, 4) : MONTHS[+anchor.slice(5, 7) - 1]}`) : `No ${only === 'income' ? 'income' : 'expense'} categories in this ${range === 'year' ? 'year' : 'month'}`}</Txt>
              </Card>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
