import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { ACC_TYPES, accountStyle } from '../src/domain/accounts';
import { balanceOf, totalBalance, txnsIn } from '../src/domain/calc';
import { TODAY } from '../src/domain/clock';
import { monthBounds, monthOf } from '../src/domain/dates';
import type { Account, Txn } from '../src/domain/types';
import { Screen } from '../src/ui/Screen';
import { Txt } from '../src/ui/Txt';
import { Amt } from '../src/ui/Amt';
import { Icon } from '../src/ui/Icon';
import { Card } from '../src/ui/Card';
import { Button } from '../src/ui/Button';
import { currencySymbol, inr } from '../src/ui/format';
import { ScreenTitle } from '../src/ui/ScreenTitle';

function AccountRow({ a, last }: { a: Account; last: boolean }) {
  const t = useTheme(); const router = useRouter(); const { txns, ledger, settings } = useStore(); const st = accountStyle(a.type);
  return (
    <Pressable onPress={() => router.push({ pathname: '/account/[id]', params: { id: a.id } })} accessibilityRole='button' accessibilityLabel={a.name} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: st.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={19} color={st.color} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="h" numberOfLines={1}>{a.name}</Txt>
        <Txt v="caption" color="muted" numberOfLines={1}>{a.institution || a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
      </View>
      <Amt value={balanceOf(a, txns, ledger)} v="h" />
    </Pressable>
  );
}

/** What came into and went out of an account this month (transfers count on both sides). */
function monthFlow(a: Account, txns: Txn[]) {
  const [ma, mz] = monthBounds(monthOf(TODAY)), month = txnsIn(txns, ma, mz);
  const inn = month.reduce((n, x) => n + (x.type === 'income' && x.accountId === a.id ? x.amount : x.type === 'transfer' && x.toAccountId === a.id ? x.amount : 0), 0);
  const out = month.reduce((n, x) => n + ((x.type === 'expense' || x.type === 'transfer') && x.accountId === a.id ? x.amount : 0), 0);
  return { inn, out };
}

/** One account as a card with its type colour as a left edge; month in/out sits under the balance. */
function AccountCard({ a }: { a: Account }) {
  const router = useRouter(); const { txns, ledger, settings } = useStore(); const t = useTheme(), st = accountStyle(a.type), { inn, out } = monthFlow(a, txns);
  return (
    <Pressable onPress={() => router.push({ pathname: '/account/[id]', params: { id: a.id } })} accessibilityRole="button" accessibilityLabel={a.name}
      style={({ pressed }) => ({ backgroundColor: t.surface, borderColor: t.line, ...t.lift, borderWidth: 1, borderLeftWidth: 4, borderLeftColor: st.color, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="h" numberOfLines={1}>{a.name}</Txt>
        <Txt v="caption" color="muted" numberOfLines={1}>{a.institution || a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Amt value={balanceOf(a, txns, ledger)} v="h" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Amt value={inn} v="caption" color="income" prefix="↓ " />
          <Amt value={out} v="caption" color="expense" prefix="↑ " />
        </View>
      </View>
    </Pressable>
  );
}

export default function Accounts() {
  const t = useTheme(); const router = useRouter(); const { accounts, txns, ledger } = useStore();
  const active = accounts.filter(a => !a.archived), archived = accounts.filter(a => a.archived);
  const header = <ScreenTitle title="Accounts" />;
  if (!active.length) {
    return (
      <Screen tabbar="more" rule header={header}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={'mc:bank' as never} size={30} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>No accounts yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Add the bank accounts, cash and wallets you use. Balances start from the opening amount you enter.</Txt>
          <View style={{ alignSelf: 'stretch', marginTop: 10 }}><Button label="Add account" onPress={() => router.push('/account/new')} /></View>
        </View>
      </Screen>
    );
  }
  const flows = active.map(a => monthFlow(a, txns)), flowIn = flows.reduce((n, f) => n + f.inn, 0), flowOut = flows.reduce((n, f) => n + f.out, 0);
  const ordered = ACC_TYPES.flatMap(type => active.filter(a => a.type === type));
  return (
    <Screen tabbar="more" rule ruleGap={14} header={header}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Txt v="label" color="muted">Combined balance</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', maxWidth: '100%' }}>
          <Txt style={{ fontSize: 20, lineHeight: 54, color: t.text, marginRight: 4 }}>{currencySymbol()}</Txt>
          <Txt v="display" style={{ fontSize: 44, lineHeight: 54, letterSpacing: -1.4, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>{inr(totalBalance(accounts, txns, ledger)).replace(currencySymbol(), '').trim()}</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt v="caption" color="muted">This month</Txt>
          <Amt value={flowIn} v="caption" color="income" prefix="↓ " style={{ fontFamily: t.font.semi }} />
          <Amt value={flowOut} v="caption" color="expense" prefix="↑ " style={{ fontFamily: t.font.semi }} />
        </View>
        <Pressable onPress={() => router.push('/account/new')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Add account" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, borderWidth: 1, borderColor: t.accent, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
          <Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add account</Txt>
        </Pressable>
      </View>
      <Txt v="label" color="muted">{active.length} account{active.length === 1 ? '' : 's'}</Txt>
      <View style={{ gap: 12 }}>{ordered.map(a => <AccountCard key={a.id} a={a} />)}</View>

      {archived.length > 0 && (
        <>
          <Txt v="h" style={{ marginTop: 6 }}>Archived</Txt>
          <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
            {archived.map((a, i) => <AccountRow key={a.id} a={a} last={i === archived.length - 1} />)}
          </Card>
        </>
      )}
    </Screen>
  );
}
