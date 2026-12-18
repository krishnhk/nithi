import { Pressable, View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { MONTHS, fdate, monthBounds, monthOf } from '../../src/domain/dates';
import { dueOccurrences } from '../../src/domain/repeat';
import { oldestOwedDays, personBalance } from '../../src/domain/people';
import { totalBalance, totals, txnsIn } from '../../src/domain/calc';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { NavIcon } from '../../src/ui/NavIcon';
import { Button } from '../../src/ui/Button';
import { Card } from '../../src/ui/Card';
import { TxnRow } from '../../src/ui/TxnRow';
import { inr } from '../../src/ui/format';
import { useRouter } from 'expo-router';

export default function Home() {
  const t = useTheme(); const router = useRouter();
  const { txns, accounts, ledger, repeats, people } = useStore(); const month = monthOf(TODAY); // Home always shows the current month; history lives in Insights
  const unread = useStore(s => s.notices.reduce((n, x) => n + (x.read || x.kind === 'daily' ? 0 : 1), 0));
  const [a, z] = monthBounds(month);
  const list = txnsIn(txns, a, z);
  const T = totals(list);
    // What needs a decision today: repeats that wait for you, and people who owe you money (longest wait first).
  const dueRepeats = repeats.filter(r => r.active && !r.auto).map(r => ({ r, list: dueOccurrences(r, TODAY) })).filter(x => x.list.length).sort((x, y) => x.list[0].date.localeCompare(y.list[0].date)).slice(0, 3);
  const owed = people.map(p => ({ p, bal: personBalance(ledger, p.id), days: oldestOwedDays(ledger, p.id, TODAY) })).filter(x => x.bal > 0).sort((x, y) => y.days - x.days).slice(0, 2);
  const balText = inr(Math.round(totalBalance(accounts, txns, ledger))), balAt = balText.search(/\d/), balCur = balAt > 0 ? balText.slice(0, balAt) : '', balDigits = balAt > 0 ? balText.slice(balAt) : balText; // whole rupees only on this big number (the paise live on the account and transaction screens); the symbol is drawn smaller than the digits
  const recent = [...txns].sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time)).slice(0, 4);

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, paddingBottom: 14 }}>
      <Txt accessibilityRole="header" style={{ fontFamily: t.font.brand, fontSize: 38, lineHeight: 44, color: t.brand }}>nithi</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable onPress={() => router.push('/notifications')} hitSlop={6} accessibilityRole="button" accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          style={({ pressed }) => ({ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
          <NavIcon name="bell" size={23} duo={unread > 0} color={t.text} />
          {unread > 0 && <View style={{ position: 'absolute', top: 7, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: t.danger, borderWidth: 2, borderColor: t.bg }} />}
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

  const action = (label: string, onPress: () => void, filled: boolean) => (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ width: 84, minHeight: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? t.accent : 'transparent', borderWidth: 1, borderColor: t.accent, opacity: pressed ? 0.7 : 1 })}>
      <Txt v="semi" style={{ fontSize: 13, color: filled ? t.onAccent : t.accent }}>{label}</Txt>
    </Pressable>
  );
  const attentionRow = (key: string, icon: string, title: string, sub: string, btn: React.ReactNode, last: boolean) => (
    <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={18} color={t.accent} /></View>
      <View style={{ flex: 1, minWidth: 0 }}><Txt v="semi" numberOfLines={1}>{title}</Txt><Txt v="caption" color="muted" numberOfLines={1}>{sub}</Txt></View>
      {btn}
    </View>
  );
  const rows = [
    ...dueRepeats.map(({ r, list }) => ({ key: 'r' + r.id, icon: 'repeat', title: r.title, sub: `${list[0].date === TODAY ? 'Due today' : `Due ${fdate(list[0].date)}`} · ${inr(r.amount)}${list.length > 1 ? ` · ${list.length} due` : ''}`, btn: action('Add', () => router.push({ pathname: '/repeat/add', params: { id: r.id } }), true) })),
    ...owed.map(({ p, bal, days }) => ({ key: 'p' + p.id, icon: 'users', title: `${p.name} owes you`, sub: `${inr(bal)} · ${days > 0 ? `${days} day${days === 1 ? '' : 's'}` : 'today'}`, btn: action('Remind', () => router.push({ pathname: '/remind/[id]', params: { id: p.id } }), false) })),
  ];

  return (
    <Screen header={header}>
      <View style={{ alignItems: 'center', gap: 4, paddingTop: 14, paddingBottom: 16, paddingHorizontal: 12, marginTop: 4, borderRadius: 20, borderWidth: 1, borderColor: t.line, backgroundColor: t.dark ? t.accent + '14' : t.segOn }}>
        <Txt v="label" color="muted">Total balance</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 1, alignSelf: 'stretch' }}>
          {!!balCur && <Txt v="display" style={{ fontFamily: t.font.medium, fontSize: 28, lineHeight: 50, letterSpacing: 0, color: t.muted }}>{balCur}</Txt>}
          <Txt v="display" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ fontFamily: t.font.medium, fontSize: 42, lineHeight: 50, letterSpacing: -1.2, flexShrink: 1 }}>{balDigits}</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 10 }}>
          <Txt v="caption" color="muted">{MONTHS[+month.slice(5) - 1]}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="arrow-down-left" size={15} color={t.income} /><Amt value={Math.round(T.income)} v="semi" color="income" /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="arrow-up-right" size={15} color={t.expense} /><Amt value={Math.round(T.expense)} v="semi" color="expense" /></View>
        </View>
      </View>

      {!txns.length && (
        <Card style={{ padding: 16, gap: 10, marginTop: 10, borderColor: t.accent }}>
          <Txt v="h" style={{ fontSize: 16 }}>Add your first expense</Txt>
          <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20 }}>It takes about ten seconds, and everything stays on this phone.</Txt>
          <Button label="Add expense" onPress={() => router.push('/transaction/new')} />
          <Pressable onPress={() => router.push('/repeat/new')} hitSlop={8} accessibilityRole="button"><Txt v="caption" color="muted">Or <Txt v="semi" color="accent" style={{ fontSize: 13 }}>set up a monthly repeat</Txt> for rent or salary.</Txt></Pressable>
        </Card>
      )}

      {rows.length > 0 && (
        <View style={{ gap: 10, marginTop: 26 }}>
          <Txt v="semi" style={{ fontSize: 14 }}>Needs attention</Txt>
          <Card style={{ paddingVertical: 0, paddingHorizontal: 14 }}>{rows.map((x, i) => attentionRow(x.key, x.icon, x.title, x.sub, x.btn, i === rows.length - 1))}</Card>
        </View>
      )}

      {recent.length > 0 && (
        <View style={{ gap: 10, marginTop: 26 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt v="semi" style={{ fontSize: 14 }}>Recent</Txt>
            <Pressable onPress={() => router.navigate('/transactions')} hitSlop={10} accessibilityRole="button" accessibilityLabel="See all transactions"><Txt v="semi" color="accent" style={{ fontSize: 13 }}>See all</Txt></Pressable>
          </View>
          <Card style={{ paddingVertical: 0, paddingHorizontal: 14 }}>{recent.map((x, i) => <TxnRow key={x.id} tx={x} meta="category" last={i === recent.length - 1} />)}</Card>
        </View>
      )}
    </Screen>
  );
}
