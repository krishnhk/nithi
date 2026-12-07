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

export default function Home() {
  const t = useTheme();
  const { txns, categories, accounts } = useStore(); const month = monthOf(TODAY); // Home always shows the current month; history lives in Insights
  const [a, z] = monthBounds(month);
  const list = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const T = totals(list);
  const cats = byCategory(list, categories, 'expense');
  const saved = T.savings >= 0;

  const d = new Date(TODAY + 'T00:00:00');
  const dateChip = `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]}, ${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]}`;

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 20 }}>
      <Txt accessibilityRole="header" style={{ fontFamily: t.font.brand, fontSize: 38, lineHeight: 44, color: t.brand }}>nithi</Txt>
      <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}><Txt v="label" color="muted" style={{ fontSize: 12 }}>{dateChip}</Txt></View>
    </View>
  );

  return (
    <Screen header={header}>
      <Card hero style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
        <Txt v="label" color="heroFg" style={{ opacity: 0.65 }}>Total available balance</Txt>
          <Amt value={totalBalance(accounts, txns)} v="display" color="heroFg" style={{ fontSize: 46, lineHeight: 54 }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(0,0,0,0.3)', paddingLeft: 14, paddingRight: 5, paddingVertical: 5, borderRadius: 999 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Amt value={Math.abs(T.savings)} v="display" color={saved ? 'income' : 'danger'} style={{ fontSize: 15 }} />
            <Txt v="caption" color="heroFg" style={{ fontSize: 12.5, opacity: 0.7 }}>{saved ? 'saved' : 'overspent'} this month</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: saved ? t.income : t.danger, paddingHorizontal: 9, height: 24, borderRadius: 999 }}>
            <Icon name={saved ? 'arrow-up-right' : 'arrow-down-right'} size={12} color={t.dark ? t.onAccent : '#FFFFFF'} />
            <Txt v="semi" style={{ fontSize: 12.5, color: t.dark ? t.onAccent : '#FFFFFF' }}>{T.rate}%</Txt>
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 }}>
        <Txt v="h">This month</Txt><Txt v="label" color="muted">{mLabel(month)}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {([['Income', <Amt key="i" value={T.income} sign v="value" color="income" />], ['Expenses', <Amt key="e" value={-T.expense} sign v="value" color="expense" />]] as const).map(([label, val]) => (
          <View key={label} style={{ width: '48%', flexGrow: 1, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 14, paddingHorizontal: 16, gap: 6 }}>
            <Txt v="label" color="muted">{label}</Txt>{val}
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 12 }}>
        <Txt v="h">Spending mix</Txt>
      </View>
      {cats.length ? (
        <View style={{ gap: 14, paddingTop: 4 }}>
          <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 }}>
            {cats.map(c => <View key={c.id} style={{ flex: c.value, backgroundColor: c.color }} />)}
          </View>
          <View>
            {cats.slice(0, 5).map((c, i) => (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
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
