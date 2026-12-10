import { Pressable, View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { MONTHS, monthBounds, monthOf, shiftMonth } from '../../src/domain/dates';
import { byCategory, totalBalance, totals, txnsIn } from '../../src/domain/calc';
import { RotateHint } from '../../src/ui/RotateHint';
import { HomeAnimation } from '../../src/ui/HomeAnimation';
import { Screen } from '../../src/ui/Screen';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon, type IconName } from '../../src/ui/Icon';
import { NavIcon } from '../../src/ui/NavIcon';
import { Button } from '../../src/ui/Button';
import { ledgerTotals, oldestOwedDays, personBalance } from '../../src/domain/people';
import { inr } from '../../src/ui/format';
import { useRouter } from 'expo-router';

export default function Home() {
  const t = useTheme(); const router = useRouter();
  const { txns, categories, accounts, ledger, people } = useStore(); const month = monthOf(TODAY); // Home always shows the current month; history lives in Insights
  const unread = useStore(s => s.notices.reduce((n, x) => n + (x.read || x.kind === 'daily' ? 0 : 1), 0));
  const [a, z] = monthBounds(month);
  const list = txnsIn(txns, a, z);
  const T = totals(list);
  // Last month over the same number of days, so a part-finished month isn't compared with a whole one.
  const prevM = shiftMonth(month, -1), [pa, pz] = monthBounds(prevM), pEnd = pz.slice(0, 8) + String(Math.min(+TODAY.slice(8), +pz.slice(8))).padStart(2, '0');
  const saved = T.savings >= 0;
  // The three spending categories that moved most against last month: it adds to the totals above instead of repeating them.
  const was = new Map(byCategory(txnsIn(txns, pa, pEnd), categories, 'expense').map(c => [c.id, c.value]));
  const movers = byCategory(list, categories, 'expense').map(c => ({ id: c.id, name: c.name, color: c.color, now: c.value, was: was.get(c.id) ?? 0, d: c.value - (was.get(c.id) ?? 0), pct: was.get(c.id) ? Math.round((Math.abs(c.value - (was.get(c.id) ?? 0)) / (was.get(c.id) ?? 1)) * 100) : null }))
    .concat([...was].filter(([id]) => !byCategory(list, categories, 'expense').some(c => c.id === id)).map(([id, v]) => { const c = categories.find(x => x.id === id); return { id, name: c?.name ?? 'Removed category', color: c?.color ?? t.muted, now: 0, was: v, d: -v, pct: 100 }; }))
    .filter(m => m.d !== 0).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 3);
  // Things that need you, friends who owe you, then friends you owe. (Budget warnings arrive as notifications.)
  type Alert = { key: string; icon: IconName; color: string; soft: string; title: string; sub: string; go: () => void };
  const alerts: Alert[] = [
    ...people.map(p => ({ p, b: personBalance(ledger, p.id) })).filter(x => x.b > 0).sort((x, y) => oldestOwedDays(ledger, y.p.id, TODAY) - oldestOwedDays(ledger, x.p.id, TODAY)).map(({ p, b }): Alert => { const d = oldestOwedDays(ledger, p.id, TODAY); return { key: 'o' + p.id, icon: 'arrow-down-left', color: t.accent, soft: t.accentSoft, title: `${p.name} owes you ${inr(b)}`, sub: d > 0 ? `For ${d} day${d === 1 ? '' : 's'}. Send a reminder` : 'Send a reminder', go: () => router.push({ pathname: '/person/[id]', params: { id: p.id } }) }; }),
    ...people.map(p => ({ p, b: personBalance(ledger, p.id) })).filter(x => x.b < 0).map(({ p, b }): Alert => ({ key: 'w' + p.id, icon: 'arrow-up-right', color: t.warn, soft: t.warnSoft, title: `You owe ${p.name} ${inr(-b)}`, sub: 'Settle up when you can', go: () => router.push({ pathname: '/person/[id]', params: { id: p.id } }) })),
  ].slice(0, 3);
  const owedAll = ledgerTotals(ledger, people).owed;

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 14 }}>
      <Txt accessibilityRole="header" style={{ fontFamily: t.font.brand, fontSize: 38, lineHeight: 44, color: t.brand }}>nithi</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable onPress={() => router.push('/notifications')} hitSlop={6} accessibilityRole="button" accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }}>
          <NavIcon name="bell" size={19} duo={unread > 0} color={t.text} />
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
      <HomeAnimation height={104} />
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

      <RotateHint />
      <Txt v="label" color="muted" style={{ marginBottom: -4 }}>This month · {MONTHS[+month.slice(5) - 1]}</Txt>
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.line, paddingVertical: 8, marginTop: 0 }}>
        {([['Income', <Amt key="i" value={T.income} sign v="value" color="income" />], ['Expenses', <Amt key="e" value={-T.expense} sign v="value" color="expense" />]] as const).map(([label, val], i) => (
          <View key={label} style={{ flex: 1, alignItems: 'center', gap: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.line }}>
            <Txt v="label" color="muted">{label}</Txt>{val}
          </View>
        ))}
      </View>


      {movers.length > 0 && (
        <View style={{ gap: 8 }}>
          <Txt v="label" color="muted">Biggest changes since {MONTHS[+prevM.slice(5) - 1]}</Txt>
          <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16 }}>
            {movers.map((m, i) => {
              const fresh = m.was === 0, tone = fresh ? t.muted : m.d > 0 ? t.danger : t.income;
              return (
                <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                  <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: m.color + '26', alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: m.color }} /></View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt v="semi" numberOfLines={1}>{m.name}</Txt>
                    <Txt v="caption" color="muted" style={{ fontSize: 12.5 }} numberOfLines={1}>{fresh ? `Nothing in ${MONTHS[+prevM.slice(5) - 1]}` : `was ${inr(m.was)} in ${MONTHS[+prevM.slice(5) - 1]}`}</Txt>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Amt value={m.now} v="semi" />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                      {!fresh && <Icon name={m.d > 0 ? 'arrow-up-right' : 'arrow-down-right'} size={12} color={tone} />}
                      <Txt v="semi" style={{ fontSize: 12.5, color: tone }}>{fresh ? 'New' : `${m.pct}%`}</Txt>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}
      {alerts.length > 0 && (
        <View style={{ gap: 8 }}>
          <Txt v="label" color="muted">Needs your attention</Txt>
          <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16 }}>
            {alerts.map((al, i) => (
              <Pressable key={al.key} onPress={al.go} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: al.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={al.icon} size={18} color={al.color} /></View>
                <View style={{ flex: 1, minWidth: 0 }}><Txt v="semi" numberOfLines={1}>{al.title}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12.5 }}>{al.sub}</Txt></View>
                <Icon name="chevron-right" size={18} color={t.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <View style={{ height: 32 }} />
    </Screen>
  );
}
