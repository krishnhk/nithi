import { useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../src/ui/Icon';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { TODAY } from '../src/domain/clock';
import { totals, txnsIn } from '../src/domain/calc';
import { monthBounds } from '../src/domain/dates';
import { Txt } from '../src/ui/Txt';
import { PeriodStepper } from '../src/ui/PeriodStepper';
import { MON, YearChart } from '../src/ui/YearChart';
import { inr } from '../src/ui/format';

/** The yearly graph: income and spending for every month, across all accounts, counted like Home and Insights (your share of splits, no loans).
 *  It only exists sideways. Turning the phone sideways on a main tab opens it, and turning it back closes it. */
export default function Yearly() {
  const t = useTheme(); const router = useRouter(), insets = useSafeAreaInsets(); const { txns } = useStore(); const { width, height } = useWindowDimensions(), wide = width > height;
  const [chartH, setChartH] = useState(0), thisYear = +TODAY.slice(0, 4), [year, setYear] = useState(thisYear), [picked, setPicked] = useState<number | null>(null);
  const last = year === thisYear ? +TODAY.slice(5, 7) - 1 : 11;
  const months = useMemo(() => Array.from({ length: 12 }, (_, m) => { const [a, z] = monthBounds(`${year}-${String(m + 1).padStart(2, '0')}`); return totals(txnsIn(txns, a, z)); }), [txns, year]);
  const inc = months.map(m => m.income), exp = months.map(m => m.expense), sel = Math.min(picked ?? last, last);
  if (!wide) return router.canGoBack() ? null : <Redirect href="/" />; // upright there is nothing to show: the rotation handler is already closing it, or it was opened directly
  return ( // the graph and nothing else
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
}
