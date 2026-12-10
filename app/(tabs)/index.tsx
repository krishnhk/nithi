import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { monthBounds, mLabel, monthOf } from '../../src/domain/dates';
import { byCategory, totalBalance, totals, txnsIn } from '../../src/domain/calc';
import { Screen } from '../../src/ui/Screen';
import Svg, { Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';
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
  const unread = useStore(s => s.notices.reduce((n, x) => n + (x.read || x.kind === 'daily' ? 0 : 1), 0));
  const [a, z] = monthBounds(month);
  const list = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const T = totals(list);
  const cats = byCategory(list, categories, 'expense');
  const saved = T.savings >= 0;
  const HW = 188, HL = 15, HR = HW / 2 - 3, TICKS = 60; // tick gauge: width, tick length, outer radius, tick count
  const top = cats.slice(0, 4), rest = cats.slice(4).reduce((n, c) => n + c.value, 0);
  const slices = rest > 0 ? [...top, { id: '_other', name: 'Other', color: t.muted, value: rest }] : top;
  const owedAll = ledgerTotals(ledger, people).owed;

  const d = new Date(TODAY + 'T00:00:00');
  const dateChip = `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]}, ${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]}`;

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 14 }}>
      <Txt accessibilityRole="header" style={{ fontFamily: t.font.brand, fontSize: 38, lineHeight: 44, color: t.brand }}>nithi</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}><Txt v="label" color="muted" style={{ fontSize: 12 }}>{dateChip}</Txt></View>
        <Pressable onPress={() => router.push('/notifications')} hitSlop={6} accessibilityRole="button" accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="bell" size={17} color={t.text} />
          {unread > 0 && <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: t.danger, alignItems: 'center', justifyContent: 'center' }}><Txt v="semi" style={{ fontSize: 10, lineHeight: 13, color: '#FFFFFF' }}>{unread > 9 ? '9+' : unread}</Txt></View>}
        </Pressable>
      </View>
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
      <View style={{ flexGrow: 1, flexShrink: 1, maxHeight: 14 }} />
      <View style={{ alignItems: 'center', gap: 6, paddingTop: 10, paddingBottom: 0 }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: -10, left: -16, right: -16, height: 190 }}>
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs><RadialGradient id="glow" cx="50%" cy="50%" rx="50%" ry="50%"><Stop offset="0" stopColor={t.accent} stopOpacity={t.dark ? 0.16 : 0.1} /><Stop offset="0.55" stopColor={t.accent} stopOpacity={t.dark ? 0.05 : 0.03} /><Stop offset="1" stopColor={t.accent} stopOpacity={0} /></RadialGradient></Defs>
            <Rect width="100%" height="100%" fill="url(#glow)" />
          </Svg>
        </View>
        <Txt v="label" color="muted">Total available balance</Txt>
        <Amt value={totalBalance(accounts, txns, ledger)} v="display" style={{ fontSize: 42, lineHeight: 48 }} />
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

      <View style={{ flexGrow: 1, flexShrink: 1, maxHeight: 14 }} />
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.line, paddingVertical: 8, marginTop: 0 }}>
        {([['Income', <Amt key="i" value={T.income} sign v="value" color="income" />], ['Expenses', <Amt key="e" value={-T.expense} sign v="value" color="expense" />]] as const).map(([label, val], i) => (
          <View key={label} style={{ flex: 1, alignItems: 'center', gap: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.line }}>
            <Txt v="label" color="muted">{label}</Txt>{val}
          </View>
        ))}
      </View>

      <View style={{ flexGrow: 1, flexShrink: 1, maxHeight: 14 }} />
      <Pressable onPress={() => router.push('/yearly')} accessibilityRole="button" accessibilityLabel="Yearly income and spending" style={({ pressed }) => ({ alignItems: 'center', gap: 2, paddingVertical: 4, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="trending-up" size={16} color={t.accent} />
          <Txt v="semi" color="accent">Year at a glance</Txt>
          <Icon name="chevron-right" size={16} color={t.accent} />
        </View>
        <Txt v="caption" color="muted" style={{ fontSize: 12 }}>Or turn your phone sideways</Txt>
      </Pressable>

      <View style={{ flexGrow: 1, flexShrink: 1, maxHeight: 14 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Txt v="h">Spending mix</Txt><Txt v="label" color="muted">{mLabel(month)}</Txt>
      </View>
      {cats.length ? (
        <View style={{ gap: 6 }}>
          <View style={{ width: HW, height: HR + 8, alignSelf: 'center', alignItems: 'center', justifyContent: 'flex-end', marginTop: 4 }}>
            <Svg width={HW} height={HR + 8} style={{ position: 'absolute' }}>
              {Array.from({ length: TICKS + 1 }, (_, i) => {
                const f = i / TICKS, ang = Math.PI + f * Math.PI; let acc = 0, color = slices[slices.length - 1].color;
                for (const c of slices) { acc += c.value / T.expense; if (f <= acc + 1e-6) { color = c.color; break; } }
                return <Line key={i} x1={HW / 2 + (HR - HL) * Math.cos(ang)} y1={HR + 4 + (HR - HL) * Math.sin(ang)} x2={HW / 2 + HR * Math.cos(ang)} y2={HR + 4 + HR * Math.sin(ang)} stroke={color} strokeWidth={3} strokeLinecap="round" />;
              })}
            </Svg>
            <Txt v="caption" color="muted" style={{ fontSize: 11 }}>Spent</Txt>
            <Amt value={T.expense} v="display" style={{ fontSize: 22, lineHeight: 26 }} />
          </View>
          <View style={{ marginTop: 6 }}>
            {slices.slice(0, 4).map((c, i) => (
              <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.color }} />
                <Txt v="semi" style={{ flex: 1, fontSize: 14.5 }} numberOfLines={1}>{c.name}</Txt>
                <Txt v="caption" color="muted" style={{ width: 38, textAlign: 'right' }}>{Math.round((c.value / T.expense) * 100)}%</Txt>
                <Amt value={c.value} v="semi" style={{ fontSize: 14.5, width: 78, textAlign: 'right' }} />
              </View>
            ))}
          </View>
          <Pressable onPress={() => router.push('/insights')} accessibilityRole="button" accessibilityLabel="See all categories" style={({ pressed }) => ({ alignItems: 'center', paddingVertical: 6, opacity: pressed ? 0.6 : 1 })}><Txt v="semi" color="accent" style={{ fontSize: 13 }}>See all categories ›</Txt></Pressable>
        </View>
      ) : <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 14 }}>No expenses in {mLabel(month)}.</Txt>}

      <View style={{ height: 12 }} />
    </Screen>
  );
}
