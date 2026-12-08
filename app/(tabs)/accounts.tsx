import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { ACC_TYPES, accountStyle } from '../../src/domain/accounts';
import { balanceOf, totalBalance } from '../../src/domain/calc';
import { ledgerTotals } from '../../src/domain/people';
import type { Account } from '../../src/domain/types';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';
import { Button } from '../../src/ui/Button';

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

export default function Accounts() {
  const t = useTheme(); const router = useRouter(); const { accounts, txns, ledger, people } = useStore(); const tot = ledgerTotals(ledger, people);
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
  const ordered = ACC_TYPES.flatMap(type => active.filter(a => a.type === type));
  return (
    <Screen rule header={header}>
      <Card hero style={{ gap: 8, paddingVertical: 20 }}>
        <Txt v="label" color="heroFg" style={{ opacity: 0.65 }}>Combined balance</Txt>
        <Amt value={totalBalance(accounts, txns, ledger)} v="display" color="heroFg" style={{ fontSize: 38, letterSpacing: -1.2 }} />
        <Txt v="caption" color="heroFg" style={{ opacity: 0.65 }}>Across {active.length} account{active.length === 1 ? '' : 's'}</Txt>
      </Card>

      <Pressable onPress={() => router.push('/people')} accessibilityRole="button" accessibilityLabel="Shared with friends"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 14, paddingHorizontal: 16, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flex: 1, gap: 8 }}>
          <Txt v="semi">Shared with friends</Txt>
          <View style={{ flexDirection: 'row', gap: 24 }}>
            <View style={{ gap: 2 }}><Txt v="caption" color="muted">Owed to you</Txt><Amt value={tot.owed} v="h" color="accent" /></View>
            <View style={{ gap: 2 }}><Txt v="caption" color="muted">You owe</Txt><Amt value={tot.owe} v="h" color={tot.owe ? 'warn' : 'muted'} /></View>
          </View>
        </View>
        <Icon name="chevron-right" size={18} color={t.muted} />
      </Pressable>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
        <Txt v="h">Your accounts</Txt>
        <Pressable onPress={() => router.push('/account/new')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add account" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add account</Txt>
        </Pressable>
      </View>
      <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
        {ordered.map((a, i) => <AccountRow key={a.id} a={a} last={i === ordered.length - 1} />)}
      </Card>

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
