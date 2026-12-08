import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { accountStyle } from '../../src/domain/accounts';
import { balanceOf, sumT, totalBalance } from '../../src/domain/calc';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { TxnRow } from '../../src/ui/TxnRow';

export default function AccountDetail() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, settings } = useStore(); const a = accounts.find(x => x.id === id);
  if (!a) return <Screen header={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Txt v="title">Account</Txt></View>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;
  const st = accountStyle(a.type);
  const mine = txns.filter(x => x.accountId === a.id || x.toAccountId === a.id).sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time));
  const own = txns.filter(x => x.accountId === a.id);
  const netTransfers = sumT(txns.filter(x => x.toAccountId === a.id), 'transfer') - sumT(own, 'transfer');
  const income = sumT(own, 'income'), expense = sumT(own, 'expense'), bal = balanceOf(a, txns);
  const from = new Date(TODAY + 'T00:00:00'); from.setDate(from.getDate() - 30);
  const before = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
  const change = bal - balanceOf(a, txns.filter(x => x.date <= before)); // balance now vs 30 days ago
  const total = totalBalance(accounts, txns), share = total > 0 ? Math.max(0, Math.min(100, Math.round((bal / total) * 100))) : 0;
  const tile = (label: string, icon: string, tone: string, value: React.ReactNode) => (
    <View key={label} style={{ width: '48%', flexGrow: 1, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 26, height: 26, borderRadius: 9, backgroundColor: tone + '24', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={14} color={tone} /></View>
        <Txt v="label" color="muted">{label}</Txt>
      </View>
      {value}
    </View>
  );
  return (
    <Screen header={
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Txt v="title" style={{ flex: 1, fontSize: 26, letterSpacing: -0.8 }} numberOfLines={1}>{a.name}</Txt>
        <Pressable onPress={() => router.push({ pathname: '/account/edit', params: { id: a.id } })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Edit account" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="edit-2" size={14} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Edit</Txt>
        </Pressable>
      </View>}>
      <View style={{ marginTop: 6, backgroundColor: st.color + (t.dark ? '24' : '1A'), borderColor: st.color + '55', borderWidth: 1, borderRadius: 24, padding: 20, gap: 16, overflow: 'hidden' }}>
        <View pointerEvents="none" style={{ position: 'absolute', right: -18, top: -14, opacity: t.dark ? 0.12 : 0.1 }}><Icon name={st.icon as never} size={150} color={st.color} /></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: st.color + '33', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={21} color={st.color} /></View>
          <View style={{ flex: 1, gap: 1 }}>
            <Txt v="semi" numberOfLines={1}>{a.institution || a.type}</Txt>
            <Txt v="caption" color="muted" numberOfLines={1}>{a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Txt v="label" color="muted">Current balance</Txt>
          <Amt value={bal} v="display" style={{ fontSize: 40, letterSpacing: -1.5 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Amt value={change} sign={change !== 0} v="label" color={change > 0 ? 'income' : change < 0 ? 'expense' : 'muted'} />
            <Txt v="caption" color="muted">in the last 30 days</Txt>
          </View>
        </View>
        {accounts.filter(x => !x.archived).length > 1 && !a.archived && (
          <View style={{ gap: 7 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt v="caption" color="muted">Share of total balance</Txt><Txt v="semi" style={{ fontSize: 12.5 }}>{share}%</Txt></View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: t.dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' }}><View style={{ width: `${share}%`, height: '100%', borderRadius: 3, backgroundColor: st.color }} /></View>
          </View>
        )}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {tile('Income', 'arrow-down-left', t.income, <Amt value={income} sign v="value" color="income" />)}
        {tile('Expenses', 'arrow-up-right', t.expense, <Amt value={-expense} sign v="value" color="expense" />)}
        {tile('Opening', 'flag', t.muted, <Amt value={a.opening} v="value" />)}
        {tile('Net transfers', 'repeat', t.accent, <Amt value={netTransfers} sign={netTransfers !== 0} v="value" color={netTransfers > 0 ? 'income' : netTransfers < 0 ? 'expense' : 'text'} />)}
      </View>

      <Txt v="h" style={{ marginTop: 10 }}>Recent transactions</Txt>
      {mine.length ? <View>{mine.slice(0, 5).map((x, i, arr) => <TxnRow key={x.id} tx={x} from={a.id} last={i === arr.length - 1} />)}</View>
        : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No transactions on this account yet.</Txt>}
    </Screen>
  );
}
