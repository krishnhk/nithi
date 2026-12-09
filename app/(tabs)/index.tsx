import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { monthBounds, mLabel, monthOf } from '../../src/domain/dates';
import { byCategory, totalBalance, totals, txnsIn } from '../../src/domain/calc';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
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
      <Card hero style={{ alignItems: 'center', gap: 10, paddingVertical: 20 }}>
        <Txt v="label" color="heroFg" style={{ opacity: 0.65 }}>Total available balance</Txt>
          <Amt value={totalBalance(accounts, txns, ledger)} v="display" color="heroFg" style={{ fontSize: 46, lineHeight: 54 }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: t.heroSoft, paddingLeft: 14, paddingRight: 5, paddingVertical: 5, borderRadius: 999 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Amt value={Math.abs(T.savings)} v="display" color={saved ? 'income' : 'danger'} style={{ fontSize: 15 }} />
            <Txt v="caption" color="heroFg" style={{ fontSize: 12.5, opacity: 0.7 }}>{saved ? 'saved' : 'overspent'} this month</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: saved ? t.income : t.danger, paddingHorizontal: 9, height: 24, borderRadius: 999 }}>
            <Icon name={saved ? 'arrow-up-right' : 'arrow-down-right'} size={12} color={t.dark ? t.onAccent : '#FFFFFF'} />
            <Txt v="semi" style={{ fontSize: 12.5, color: t.dark ? t.onAccent : '#FFFFFF' }}>{T.rate}%</Txt>
          </View>
        </View>
        {owedAll > 0 && <Txt v="caption" color="heroFg" style={{ opacity: 0.6, fontSize: 12 }}>Owed to you {inr(owedAll)}, not counted here</Txt>}
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 4 }}>
        <Txt v="h">This month</Txt><Txt v="label" color="muted">{mLabel(month)}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {([['Income', <Amt key="i" value={T.income} sign v="value" color="income" />], ['Expenses', <Amt key="e" value={-T.expense} sign v="value" color="expense" />]] as const).map(([label, val]) => (
          <View key={label} style={{ width: '48%', flexGrow: 1, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 14, paddingHorizontal: 16, gap: 6 }}>
            <Txt v="label" color="muted">{label}</Txt>{val}
          </View>
        ))}
      </View>

      <Pressable onPress={() => router.push('/yearly')} accessibilityRole="button" accessibilityLabel="Yearly income and spending" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 13, paddingHorizontal: 16, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="trending-up" size={18} color={t.accent} /></View>
        <View style={{ flex: 1, gap: 1 }}><Txt v="semi">Year at a glance</Txt><Txt v="caption" color="muted">Every month on a graph</Txt><Txt v="caption" color="accent" style={{ marginTop: 2 }}>Or turn your phone sideways</Txt></View>
        <Icon name="chevron-right" size={18} color={t.muted} />
      </Pressable>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}>
        <Txt v="h">Spending mix</Txt>
      </View>
      {cats.length ? (
        <View style={{ gap: 14, paddingTop: 4 }}>
          <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 }}>
            {cats.map(c => <View key={c.id} style={{ flex: c.value, backgroundColor: c.color }} />)}
          </View>
          <View>
            {cats.slice(0, 5).map((c, i) => (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.color }} />
                <Txt v="semi" style={{ flex: 1, fontSize: 14.5 }} numberOfLines={1}>{c.name}</Txt>
                <Txt v="caption" color="muted" style={{ width: 40, textAlign: 'right' }}>{Math.round((c.value / T.expense) * 100)}%</Txt>
                <Amt value={c.value} v="semi" style={{ fontSize: 14.5, minWidth: 72, textAlign: 'right' }} />
              </View>
            ))}
          </View>
        </View>
      ) : <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 14 }}>No expenses in {mLabel(month)}.</Txt>}

    </Screen>
  );
}
