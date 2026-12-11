import { Pressable, View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { MONTHS, monthBounds, monthOf, shiftMonth } from '../../src/domain/dates';
import { byCategory, totalBalance, totals, txnsIn } from '../../src/domain/calc';
import { RotateHint } from '../../src/ui/RotateHint';
import { HomeAnimation } from '../../src/ui/HomeAnimation';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Poster, PosterSheet, usePosterColors } from '../../src/ui/Poster';
import { NavIcon } from '../../src/ui/NavIcon';
import { Button } from '../../src/ui/Button';
import { inr } from '../../src/ui/format';
import { useRouter } from 'expo-router';

export default function Home() {
  const t = useTheme(); const router = useRouter(); const pc = usePosterColors();
  const { txns, categories, accounts, ledger } = useStore(); const month = monthOf(TODAY); // Home always shows the current month; history lives in Insights
  const unread = useStore(s => s.notices.reduce((n, x) => n + (x.read || x.kind === 'daily' ? 0 : 1), 0));
  const [a, z] = monthBounds(month);
  const list = txnsIn(txns, a, z);
  const T = totals(list);
  // Last month over the same number of days, so a part-finished month isn't compared with a whole one.
  const prevM = shiftMonth(month, -1), [pa, pz] = monthBounds(prevM), pEnd = pz.slice(0, 8) + String(Math.min(+TODAY.slice(8), +pz.slice(8))).padStart(2, '0');
  const saved = T.savings >= 0;
  // The three spending categories that moved most against last month: it adds to the totals above instead of repeating them.
  const was = new Map(byCategory(txnsIn(txns, pa, pEnd), categories, 'expense').map(c => [c.id, c.value]));
  const movers = byCategory(list, categories, 'expense').map(c => ({ id: c.id, name: c.name, color: c.color, icon: categories.find(x => x.id === c.id)?.icon ?? 'tag', now: c.value, was: was.get(c.id) ?? 0, d: c.value - (was.get(c.id) ?? 0), pct: was.get(c.id) ? Math.round((Math.abs(c.value - (was.get(c.id) ?? 0)) / (was.get(c.id) ?? 1)) * 100) : null }))
    .concat([...was].filter(([id]) => !byCategory(list, categories, 'expense').some(c => c.id === id)).map(([id, v]) => { const c = categories.find(x => x.id === id); return { id, name: c?.name ?? 'Removed category', color: c?.color ?? t.muted, icon: c?.icon ?? 'tag', now: 0, was: v, d: -v, pct: 100 }; }))
    .filter(m => m.d !== 0).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 3);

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

  // Green poster with the coin and balance; this month and the biggest changes sit on a rounded sheet over it.
  const ink = pc.ink, soft = pc.soft, chip = pc.chip;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Poster height={380} header={
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt accessibilityRole="header" style={{ fontFamily: t.font.brand, fontSize: 38, lineHeight: 44, color: ink }}>nithi</Txt>
          <Pressable onPress={() => router.push('/notifications')} hitSlop={6} accessibilityRole="button" accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: chip, alignItems: 'center', justifyContent: 'center' }}>
            <NavIcon name="bell" size={19} duo={unread > 0} color={ink} />
            {unread > 0 && <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: t.danger, alignItems: 'center', justifyContent: 'center' }}><Txt v="semi" style={{ fontSize: 10, lineHeight: 13, color: '#FFFFFF' }}>{unread > 9 ? '9+' : unread}</Txt></View>}
          </Pressable>
        </View>}>
        <View style={{ alignItems: 'center' }}>
          <HomeAnimation height={104} onPoster />
          <Txt v="label" style={{ color: soft, marginTop: 6 }}>Total available balance</Txt>
          <Txt v="display" style={{ fontSize: 44, lineHeight: 52, letterSpacing: -1.4, color: ink }}>{inr(totalBalance(accounts, txns, ledger))}</Txt>
          <RotateHint color={soft} />
        </View>
      </Poster>
      <PosterSheet scroll={false}>
          <Txt v="label" color="muted">This month · {MONTHS[+month.slice(5) - 1]}</Txt>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {([['Income', <Amt key="i" value={T.income} sign v="value" color="income" />], ['Expenses', <Amt key="e" value={-T.expense} sign v="value" color="expense" />]] as const).map(([label, val]) => (
              <View key={label} style={{ flex: 1, backgroundColor: t.surface, borderColor: t.line, ...t.lift, borderWidth: 1, borderRadius: 20, paddingVertical: 9, paddingHorizontal: 14, gap: 1 }}>
                <Txt v="label" color="muted">{label}</Txt>{val}
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.surface, borderColor: t.line, ...t.lift, borderWidth: 1, borderRadius: 20, paddingVertical: 9, paddingHorizontal: 14 }}>
            <View style={{ width: 32, height: 32, borderRadius: 11, backgroundColor: saved ? t.accentSoft : t.warn + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={saved ? 'arrow-up-right' : 'arrow-down-right'} size={18} color={saved ? t.accent : t.warn} /></View>
            <View style={{ flex: 1, gap: 0 }}>
              <Txt v="h">{inr(Math.abs(T.savings))} {saved ? 'saved' : 'overspent'}</Txt>
              <Txt v="caption" color="muted">{T.income > 0 ? (saved ? `${Math.abs(T.rate)}% of your income this month` : `${Math.abs(T.rate)}% more than you earned this month`) : 'No income recorded this month'}</Txt>
            </View>
          </View>
      {movers.length > 0 && (
        <View style={{ gap: 8 }}>
          <Txt v="label" color="muted">Biggest changes since {MONTHS[+prevM.slice(5) - 1]}</Txt>
          <View style={{ backgroundColor: t.surface, borderColor: t.line, ...t.lift, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16 }}>
            {movers.map((m, i) => {
              const fresh = m.was === 0, tone = fresh ? t.muted : m.d > 0 ? t.danger : t.income;
              return (
                <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                  <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: m.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={m.icon as never} size={18} color={m.color} /></View>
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
      </PosterSheet>
    </View>
  );
}
