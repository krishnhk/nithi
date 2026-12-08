import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { accountStyle } from '../../src/domain/accounts';
import { balanceOf, sumT } from '../../src/domain/calc';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { TxnRow } from '../../src/ui/TxnRow';
import { Card } from '../../src/ui/Card';

export default function AccountDetail() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, settings } = useStore(); const a = accounts.find(x => x.id === id);
  if (!a) return <Screen header={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Txt v="title">Account</Txt></View>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;
  const st = accountStyle(a.type);
  const mine = txns.filter(x => x.accountId === a.id || x.toAccountId === a.id).sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time));
  const own = txns.filter(x => x.accountId === a.id);
  const netTransfers = sumT(txns.filter(x => x.toAccountId === a.id), 'transfer') - sumT(own, 'transfer');
  const income = sumT(own, 'income'), expense = sumT(own, 'expense');
  const fact = (k: string, v: React.ReactNode, last?: boolean) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line }}>
      <Txt v="caption" color="muted" style={{ fontSize: 14 }}>{k}</Txt>{v}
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
      <Card hero style={{ gap: 14, paddingVertical: 20, marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: st.color + '2E', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={21} color={st.color} /></View>
          <View style={{ flex: 1, gap: 1 }}>
            <Txt v="semi" color="heroFg" numberOfLines={1}>{a.institution || a.type}</Txt>
            <Txt v="caption" color="heroFg" style={{ opacity: 0.7 }}>{a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
          </View>
        </View>
        <View style={{ gap: 2 }}>
          <Txt v="label" color="heroFg" style={{ opacity: 0.7 }}>Current balance</Txt>
          <Amt value={balanceOf(a, txns)} v="display" color="heroFg" style={{ fontSize: 38, letterSpacing: -1.3 }} />
        </View>
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: t.heroLine, paddingTop: 14 }}>
          <View style={{ flex: 1, gap: 4 }}><Txt v="label" color="heroFg" style={{ opacity: 0.7 }}>Income</Txt><Amt value={income} sign v="h" color="income" /></View>
          <View style={{ flex: 1, gap: 4, paddingLeft: 16, borderLeftWidth: 1, borderLeftColor: t.heroLine }}><Txt v="label" color="heroFg" style={{ opacity: 0.7 }}>Expenses</Txt><Amt value={-expense} sign v="h" color="expense" /></View>
        </View>
      </Card>

      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        {fact('Opening balance', <Amt value={a.opening} v="h" />)}
        {fact('Net transfers', <Amt value={netTransfers} sign={netTransfers !== 0} v="h" color={netTransfers > 0 ? 'income' : netTransfers < 0 ? 'expense' : 'text'} />, true)}
      </Card>

      <Txt v="h" style={{ marginTop: 10 }}>Recent transactions</Txt>
      {mine.length ? <View>{mine.slice(0, 5).map((x, i, arr) => <TxnRow key={x.id} tx={x} from={a.id} last={i === arr.length - 1} />)}</View>
        : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No transactions on this account yet.</Txt>}
    </Screen>
  );
}
