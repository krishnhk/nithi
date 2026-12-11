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
import { inr } from '../src/ui/format';
import { Poster, PosterSheet, usePosterColors } from '../src/ui/Poster';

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

/** One account as a neutral card: its type colour on the icon tile only, so it never blends with the green poster. */
function AccountCard({ a }: { a: Account }) {
  const router = useRouter(); const { txns, ledger, settings } = useStore(); const t = useTheme(), st = accountStyle(a.type), { inn, out } = monthFlow(a, txns);
  return (
    <Pressable onPress={() => router.push({ pathname: '/account/[id]', params: { id: a.id } })} accessibilityRole="button" accessibilityLabel={a.name}
      style={({ pressed }) => ({ backgroundColor: t.surface, borderColor: t.line, ...t.lift, borderWidth: 1, borderRadius: 20, padding: 16, gap: 14, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: st.color + '2E', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={19} color={st.color} /></View>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt v="h" numberOfLines={1}>{a.name}</Txt>
          <Txt v="caption" color="muted" numberOfLines={1}>{a.institution || a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
        </View>
        <Amt value={balanceOf(a, txns, ledger)} v="h" />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt v="caption" color="muted" style={{ fontSize: 12 }}>This month</Txt>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Txt v="caption" color="muted">In <Amt value={inn} v="caption" style={{ fontFamily: t.font.semi }} /></Txt>
          <Txt v="caption" color="muted">Out <Amt value={out} v="caption" style={{ fontFamily: t.font.semi }} /></Txt>
        </View>
      </View>
    </Pressable>
  );
}

export default function Accounts() {
  const t = useTheme(); const pc = usePosterColors(); const router = useRouter(); const { accounts, txns, ledger } = useStore();
  const active = accounts.filter(a => !a.archived), archived = accounts.filter(a => a.archived);
  const header = <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Accounts</Txt>;
  if (!active.length) {
    return (
      <Screen rule header={header}>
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
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Poster header={
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: pc.chip, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chevron-left" size={20} color={pc.ink} />
        </Pressable>}>
        <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8, color: pc.ink }}>Accounts</Txt>
        <Txt v="label" style={{ color: pc.soft }}>Combined balance</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Txt v="display" style={{ fontSize: 40, lineHeight: 48, letterSpacing: -1.4, color: pc.ink, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>{inr(totalBalance(accounts, txns, ledger))}</Txt>
          <Pressable onPress={() => router.push('/account/new')} hitSlop={14} accessibilityRole="button" accessibilityLabel="Add account" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, opacity: pressed ? 0.5 : 1 })}>
            <Icon name="plus" size={15} color={pc.ink} /><Txt v="label" style={{ fontFamily: t.font.semi, color: pc.ink }}>Add account</Txt>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <Txt v="caption" style={{ color: pc.soft }}>This month</Txt>
          <View style={{ backgroundColor: pc.chip, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}><Txt v="caption" style={{ color: pc.ink, fontFamily: t.font.semi }}>In {inr(flowIn)}</Txt></View>
          <View style={{ backgroundColor: pc.chip, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}><Txt v="caption" style={{ color: pc.ink, fontFamily: t.font.semi }}>Out {inr(flowOut)}</Txt></View>
        </View>
      </Poster>
      <PosterSheet>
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
      </PosterSheet>
    </View>
  );
}
