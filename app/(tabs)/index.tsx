import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { monthBounds, mLabel, monthOf } from '../../src/domain/dates';
import { byCategory, totalBalance, totals, txnsIn } from '../../src/domain/calc';
import { Screen } from '../../src/ui/Screen';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { YearChart } from '../../src/ui/YearChart';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Button } from '../../src/ui/Button';
import { ledgerTotals } from '../../src/domain/people';
import { inr } from '../../src/ui/format';
import { useRouter } from 'expo-router';

export default function Home() {
  const t = useTheme(); const router = useRouter();
  const { txns, categories, accounts, ledger, people } = useStore(); const month = monthOf(TODAY); // Home always shows the current month; history lives in Insights
  const [a, z] = monthBounds(month);
  const list = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const T = totals(list);
  const cats = byCategory(list, categories, 'expense');
  const saved = T.savings >= 0;
  const yr = TODAY.slice(0, 4), yLast = +TODAY.slice(5, 7) - 1;
  const yMonths = useMemo(() => Array.from({ length: 12 }, (_, m) => { const [x, y] = monthBounds(`${yr}-${String(m + 1).padStart(2, '0')}`); return totals(txnsIn(txns, x, y)); }), [txns, yr]);
  const yInc = yMonths.map(m => m.income), yExp = yMonths.map(m => m.expense);
  const owedAll = ledgerTotals(ledger, people).owed;

  const d = new Date(TODAY + 'T00:00:00');
  const dateChip = `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]}, ${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]}`;

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 14 }}>
      <Txt accessibilityRole="header" style={{ fontFamily: t.font.brand, fontSize: 38, lineHeight: 44, color: t.brand }}>nithi</Txt>
      <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}><Txt v="label" color="muted" style={{ fontSize: 12 }}>{dateChip}</Txt></View>
    </View>
  );

  if (!accounts.length) {
    return (
      <Screen header={header} backdrop>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 12 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="credit-card" size={30} color={t.accent} /></View>
          <Txt v="title" style={{ fontSize: 20 }}>Welcome to nithi</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14, lineHeight: 20 }}>Add the bank accounts, cash and wallets you use. Your data stays on this phone.</Txt>
          <View style={{ alignSelf: 'stretch', marginTop: 12 }}><Button label="Add your first account" onPress={() => router.push('/account/new')} /></View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen header={header}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 14, paddingBottom: 6 }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: -30, left: 0, right: 0, height: 210 }}>
          <Svg width="100%" height="100%" viewBox="0 0 300 210" preserveAspectRatio="xMidYMid slice">
            <Defs><RadialGradient id="glow" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={t.accent} stopOpacity={t.dark ? 0.2 : 0.14} /><Stop offset="1" stopColor={t.accent} stopOpacity={0} /></RadialGradient></Defs>
            <Rect width="300" height="210" fill="url(#glow)" />
          </Svg>
        </View>
        <Txt v="label" color="muted">Total available balance</Txt>
        <Amt value={totalBalance(accounts, txns, ledger)} v="display" style={{ fontSize: 46, lineHeight: 54 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, paddingLeft: 14, paddingRight: 5, paddingVertical: 5, borderRadius: 999 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Amt value={Math.abs(T.savings)} v="display" color={saved ? 'income' : 'danger'} style={{ fontSize: 15 }} />
            <Txt v="caption" color="muted" style={{ fontSize: 12.5 }}>{saved ? 'saved' : 'overspent'} this month</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: saved ? t.income : t.danger, paddingHorizontal: 9, height: 24, borderRadius: 999 }}>
            <Icon name={saved ? 'arrow-up-right' : 'arrow-down-right'} size={12} color={t.dark ? t.onAccent : '#FFFFFF'} />
            <Txt v="semi" style={{ fontSize: 12.5, color: t.dark ? t.onAccent : '#FFFFFF' }}>{T.rate}%</Txt>
          </View>
        </View>
        {owedAll > 0 && <Txt v="caption" color="muted" style={{ fontSize: 12 }}>Owed to you {inr(owedAll)}, not counted here</Txt>}
      </View>

      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.line, paddingVertical: 14, marginTop: 4 }}>
        {([['Income', <Amt key="i" value={T.income} sign v="value" color="income" />], ['Expenses', <Amt key="e" value={-T.expense} sign v="value" color="expense" />]] as const).map(([label, val], i) => (
          <View key={label} style={{ flex: 1, alignItems: 'center', gap: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.line }}>
            <Txt v="label" color="muted">{label}</Txt>{val}
          </View>
        ))}
      </View>

      <Pressable onPress={() => router.push('/yearly')} accessibilityRole="button" accessibilityLabel="Yearly income and spending" style={({ pressed }) => ({ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 14, paddingHorizontal: 14, gap: 8, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ gap: 1 }}><Txt v="semi">Year at a glance</Txt><Txt v="caption" color="muted">Every month on a graph</Txt></View>
          <Icon name="chevron-right" size={18} color={t.muted} />
        </View>
        <View pointerEvents="none"><YearChart income={yInc} expense={yExp} last={yLast} sel={yLast} onSel={() => {}} height={96} /></View>
        <Txt v="caption" color="accent">Or turn your phone sideways</Txt>
      </Pressable>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}>
        <Txt v="h">Spending mix</Txt><Txt v="label" color="muted">{mLabel(month)}</Txt>
      </View>
      {cats.length ? (
        <View style={{ gap: 14, paddingHorizontal: 2 }}>
          {cats.slice(0, 5).map(c => (
            <View key={c.id} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Txt v="semi" style={{ flex: 1, fontSize: 14.5 }} numberOfLines={1}>{c.name}</Txt>
                <Txt v="caption" color="muted">{Math.round((c.value / T.expense) * 100)}%</Txt>
                <Amt value={c.value} v="semi" style={{ fontSize: 14.5, minWidth: 72, textAlign: 'right' }} />
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: t.surface2, overflow: 'hidden' }}><View style={{ width: `${Math.max(3, (c.value / cats[0].value) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: c.color }} /></View>
            </View>
          ))}
        </View>
      ) : <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 14 }}>No expenses in {mLabel(month)}.</Txt>}

    </Screen>
  );
}
