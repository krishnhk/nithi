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
import { inr } from '../../src/ui/format';
import { TxnRow } from '../../src/ui/TxnRow';

export default function AccountDetail() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, ledger, settings } = useStore(); const a = accounts.find(x => x.id === id);
  if (!a) return <Screen header={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Txt v="title">Account</Txt></View>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;
  const st = accountStyle(a.type);
  const mine = txns.filter(x => x.accountId === a.id || x.toAccountId === a.id).sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time));
  const own = txns.filter(x => x.accountId === a.id);
  const netTransfers = sumT(txns.filter(x => x.toAccountId === a.id), 'transfer') - sumT(own, 'transfer');
  const income = sumT(own, 'income'), expense = sumT(own, 'expense'), bal = balanceOf(a, txns, ledger);
  const from = new Date(TODAY + 'T00:00:00'); from.setDate(from.getDate() - 30);
  const before = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
  const change = bal - balanceOf(a, txns.filter(x => x.date <= before), ledger.filter(x => x.date <= before)); // balance now vs 30 days ago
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
      </View>

      <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 12, paddingHorizontal: 14, gap: 10 }}>
        {([['Money in', income, t.income, income, 'income'], ['Money out', -expense, t.expense, expense, 'expense']] as const).map(([label, val, col, mag, tone]) => (
          <View key={label} style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Txt v="caption" color="muted" style={{ fontSize: 12 }}>{label}</Txt>
              <Amt value={val} sign v="label" color={tone} />
            </View>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: t.surface2 }}><View style={{ width: `${Math.max(mag > 0 ? 3 : 0, (mag / Math.max(income, expense, 1)) * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: col }} /></View>
          </View>
        ))}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: t.line, paddingTop: 9 }}>
          <Txt v="caption" color="muted" style={{ fontSize: 12 }}>Opening {inr(a.opening)}</Txt>
          <Txt v="caption" color="muted" style={{ fontSize: 12 }}>Transfers {netTransfers < 0 ? '−' : netTransfers > 0 ? '+' : ''}{inr(Math.abs(netTransfers))}</Txt>
        </View>
      </View>

      <Txt v="h" style={{ marginTop: 10 }}>Recent transactions</Txt>
      {mine.length ? <View>{mine.slice(0, 5).map((x, i, arr) => <TxnRow key={x.id} tx={x} from={a.id} last={i === arr.length - 1} />)}</View>
        : <Txt v="caption" color="muted" style={{ paddingVertical: 14 }}>No transactions on this account yet.</Txt>}
    </Screen>
  );
}
