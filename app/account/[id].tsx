import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { accountStyle } from '../../src/domain/accounts';
import { balanceOf, sumT } from '../../src/domain/calc';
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
  const tile = (label: string, value: React.ReactNode) => (
    <View key={label} style={{ width: '48%', flexGrow: 1, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 14, paddingHorizontal: 16, gap: 6 }}>
      <Txt v="label" color="muted">{label}</Txt>{value}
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: st.color + '2E', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={18} color={st.color} /></View>
        <Txt v="label" color="muted" numberOfLines={1} style={{ flex: 1 }}>{[a.institution, a.type].filter(Boolean).join(' · ')}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
      </View>

      <View style={{ gap: 4 }}>
        <Txt v="label" color="muted">Current balance</Txt>
        <Amt value={bal} v="display" style={{ fontSize: 40, letterSpacing: -1.5 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Amt value={change} sign={change !== 0} v="label" color={change > 0 ? 'income' : change < 0 ? 'expense' : 'muted'} />
          <Txt v="caption" color="muted">in the last 30 days</Txt>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
        {tile('Income', <Amt value={income} sign v="value" color="income" />)}
        {tile('Expenses', <Amt value={-expense} sign v="value" color="expense" />)}
        {tile('Opening balance', <Amt value={a.opening} v="value" />)}
        {tile('Net transfers', <Amt value={netTransfers} sign={netTransfers !== 0} v="value" color={netTransfers > 0 ? 'income' : netTransfers < 0 ? 'expense' : 'text'} />)}
      </View>

      <Txt v="h" style={{ marginTop: 10 }}>Recent transactions</Txt>
      {mine.length ? <View>{mine.slice(0, 5).map((x, i, arr) => <TxnRow key={x.id} tx={x} from={a.id} last={i === arr.length - 1} />)}</View>
        : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No transactions on this account yet.</Txt>}
    </Screen>
  );
}
