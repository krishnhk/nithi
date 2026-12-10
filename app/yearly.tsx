import { useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../src/ui/Icon';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { TODAY } from '../src/domain/clock';
import { totals, txnsIn } from '../src/domain/calc';
import { monthBounds } from '../src/domain/dates';
import { Screen } from '../src/ui/Screen';
import { Card } from '../src/ui/Card';
import { Txt } from '../src/ui/Txt';
import { Amt } from '../src/ui/Amt';
import { PeriodStepper } from '../src/ui/PeriodStepper';
import { MON, YearChart } from '../src/ui/YearChart';
import { inr } from '../src/ui/format';

/** Income and spending for every month of a year, across all accounts. Counted like Home and Insights (your share of splits, no loans). */
export default function Yearly() {
  const t = useTheme(); const router = useRouter(), insets = useSafeAreaInsets(); const { txns } = useStore(); const { width, height } = useWindowDimensions(), wide = width > height; // sideways: chart and totals sit next to each other
  const [chartH, setChartH] = useState(0), thisYear = +TODAY.slice(0, 4), [year, setYear] = useState(thisYear), [picked, setPicked] = useState<number | null>(null);
  const last = year === thisYear ? +TODAY.slice(5, 7) - 1 : 11;
  const months = useMemo(() => Array.from({ length: 12 }, (_, m) => { const [a, z] = monthBounds(`${year}-${String(m + 1).padStart(2, '0')}`); return totals(txnsIn(txns, a, z)); }), [txns, year]);
  const inc = months.map(m => m.income), exp = months.map(m => m.expense), sel = Math.min(picked ?? last, last);
  const sumIn = inc.reduce((n, v) => n + v, 0), sumOut = exp.reduce((n, v) => n + v, 0), saved = sumIn - sumOut;
  const rows = Array.from({ length: last + 1 }, (_, m) => m).reverse().filter(m => inc[m] || exp[m]);
  if (wide) return ( // sideways: the graph and nothing else
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: Math.max(insets.top, 10), paddingBottom: Math.max(insets.bottom, 8), paddingLeft: Math.max(insets.left, 16), paddingRight: Math.max(insets.right, 16), gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <PeriodStepper minWidth={44} label={String(year)} onPrev={() => { setYear(year - 1); setPicked(null); }} onNext={() => { setYear(year + 1); setPicked(null); }} nextDisabled={year >= thisYear} />
        {([['Income', t.income, inc[sel]], ['Spent', t.expense, exp[sel]]] as const).map(([k, c, v]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c }} /><Txt v="caption" color="muted">{k}</Txt><Txt v="semi" style={{ fontSize: 14 }}>{inr(v)}</Txt></View>
        ))}
        <Txt v="caption" color="muted">{MON[sel]}</Txt>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" style={{ marginLeft: 'auto', width: 34, height: 34, borderRadius: 17, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={16} color={t.muted} /></Pressable>
      </View>
      <View style={{ flex: 1 }} onLayout={e => setChartH(e.nativeEvent.layout.height)}>
        <YearChart income={inc} expense={exp} last={last} sel={sel} onSel={setPicked} height={Math.max(90, (chartH || height - 80 - Math.max(insets.top, 10) - Math.max(insets.bottom, 8)) - 24)} initialWidth={width - Math.max(insets.left, 16) - Math.max(insets.right, 16)} />
      </View>
    </View>
  );
  return (
    <Screen rule header={<Txt v="title" numberOfLines={1} style={{ fontSize: 26, letterSpacing: -0.8 }}>Income and spending</Txt>}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt v="caption" color="muted">All accounts, month by month</Txt>
        <PeriodStepper minWidth={44} label={String(year)} onPrev={() => { setYear(year - 1); setPicked(null); }} onNext={() => { setYear(year + 1); setPicked(null); }} nextDisabled={year >= thisYear} />
      </View>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ flex: 2 }}>
      <Card style={{ paddingVertical: 14, paddingHorizontal: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          {([['Income', t.income, inc[sel]], ['Spent', t.expense, exp[sel]]] as const).map(([k, c, v]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c }} /><Txt v="caption" color="muted">{k}</Txt><Txt v="semi" style={{ fontSize: 14 }}>{inr(v)}</Txt></View>
          ))}
          <Txt v="caption" color="muted" style={{ marginLeft: 'auto' }}>{MON[sel]}</Txt>
        </View>
        <YearChart income={inc} expense={exp} last={last} sel={sel} onSel={setPicked} height={wide ? Math.max(150, height - 190) : 150} />
      </Card>
          </View>
          <View style={{ flex: 1 }}>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {([['Income', sumIn, 'income'], ['Spent', -sumOut, 'expense'], [saved >= 0 ? 'Saved' : 'Overspent', saved, saved >= 0 ? 'income' : 'expense']] as const).map(([k, v, c], i) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
            <Txt color="muted">{k} in {year}</Txt><Amt value={v} sign v="semi" color={c} />
          </View>
        ))}
      </Card>
          </View>
        </View>
      ) : <>
      <Card style={{ paddingVertical: 14, paddingHorizontal: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
          {([['Income', t.income, inc[sel]], ['Spent', t.expense, exp[sel]]] as const).map(([k, c, v]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c }} /><Txt v="caption" color="muted">{k}</Txt><Txt v="semi" style={{ fontSize: 14 }}>{inr(v)}</Txt></View>
          ))}
          <Txt v="caption" color="muted" style={{ marginLeft: 'auto' }}>{MON[sel]}</Txt>
        </View>
        <YearChart income={inc} expense={exp} last={last} sel={sel} onSel={setPicked} height={wide ? Math.max(150, height - 190) : 150} />
      </Card>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        {([['Income', sumIn, 'income'], ['Spent', -sumOut, 'expense'], [saved >= 0 ? 'Saved' : 'Overspent', saved, saved >= 0 ? 'income' : 'expense']] as const).map(([k, v, c], i) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
            <Txt color="muted">{k} in {year}</Txt><Amt value={v} sign v="semi" color={c} />
          </View>
        ))}
      </Card>
      </>}
      {rows.length > 0 && (
        <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
          <View style={{ flexDirection: 'row', paddingTop: 10, paddingBottom: 2 }}>
            <Txt v="caption" color="muted" style={{ width: 44 }}>Month</Txt><Txt v="caption" color="muted" style={{ flex: 1 }}>Income</Txt><Txt v="caption" color="muted" style={{ flex: 1 }}>Spent</Txt><Txt v="caption" color="muted" style={{ minWidth: 76, textAlign: 'right' }}>Net</Txt>
          </View>
          {rows.map((m, i) => (
            <View key={m} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
              <Txt v="semi" style={{ width: 44 }}>{MON[m]}</Txt>
              <Amt value={inc[m]} v="caption" color="income" style={{ flex: 1 }} /><Amt value={exp[m]} v="caption" color="expense" style={{ flex: 1 }} />
              <Amt value={inc[m] - exp[m]} sign v="label" color={inc[m] - exp[m] >= 0 ? 'income' : 'expense'} style={{ minWidth: 76, textAlign: 'right' }} />
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}
