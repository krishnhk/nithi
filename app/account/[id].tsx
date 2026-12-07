import { goBack } from '../../src/lib/nav';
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
import { StatCell } from '../../src/ui/StatCell';

export default function AccountDetail() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, settings } = useStore(); const a = accounts.find(x => x.id === id);
  const back = <Pressable onPress={() => goBack(router)} hitSlop={10} accessibilityLabel="Back" style={{ padding: 6, marginLeft: -6 }}><Icon name="chevron-left" size={24} /></Pressable>;
  if (!a) return <Screen header={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{back}<Txt v="title">Account</Txt></View>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;
  const st = accountStyle(a.type);
  const mine = txns.filter(x => x.accountId === a.id || x.toAccountId === a.id).sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time));
  const own = txns.filter(x => x.accountId === a.id);
  const netTransfers = sumT(txns.filter(x => x.toAccountId === a.id), 'transfer') - sumT(own, 'transfer');
  const rule = { borderTopWidth: 1, borderTopColor: t.line } as const;
  return (
    <Screen header={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{back}<Txt v="title" style={{ flex: 1 }} numberOfLines={1}>{a.name}</Txt></View>}>
      <View style={{ paddingTop: 12, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 24, height: 24, borderRadius: 8, backgroundColor: st.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={13} color={st.color} /></View>
            <Txt v="label" color="muted">{a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
          </View>
          <Pressable onPress={() => router.push({ pathname: '/account/edit', params: { id: a.id } })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Edit account" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="edit-2" size={14} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Edit</Txt>
          </Pressable>
        </View>
        <Amt value={balanceOf(a, txns)} v="display" style={{ fontSize: 34, letterSpacing: -1.3 }} />
        <Txt v="caption" color="muted">Current balance</Txt>
      </View>

      <View style={[rule, { marginTop: 14 }]}>
        <View style={{ flexDirection: 'row' }}>
          <StatCell label="Opening balance"><Amt value={a.opening} v="h" /></StatCell>
          <StatCell label="Net transfers" border><Amt value={netTransfers} sign={netTransfers !== 0} v="h" color={netTransfers > 0 ? 'income' : netTransfers < 0 ? 'expense' : 'text'} /></StatCell>
        </View>
        <View style={[rule, { flexDirection: 'row' }]}>
          <StatCell label="Income"><Amt value={sumT(own, 'income')} sign v="h" color="income" /></StatCell>
          <StatCell label="Expenses" border><Amt value={-sumT(own, 'expense')} sign v="h" color="expense" /></StatCell>
        </View>
      </View>

      <Txt v="h" style={{ marginTop: 20 }}>Recent transactions</Txt>
      {mine.length ? <View>{mine.slice(0, 5).map((x, i, arr) => <TxnRow key={x.id} tx={x} from={a.id} last={i === arr.length - 1} />)}</View>
        : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No transactions on this account yet.</Txt>}
    </Screen>
  );
}
