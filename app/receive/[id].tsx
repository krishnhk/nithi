import { goBack } from '../../src/lib/nav';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { personBalance } from '../../src/domain/people';
import { balanceOf } from '../../src/domain/calc';
import { Amt } from '../../src/ui/Amt';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { ScreenTitle } from '../../src/ui/ScreenTitle';
import { Button } from '../../src/ui/Button';
import { AmountInput } from '../../src/ui/AmountInput';
import { Chip } from '../../src/ui/Chip';
import { toast } from '../../src/ui/Toast';
import { inr } from '../../src/ui/format';
import { tidy } from '../../src/domain/tidy';

/** Settle up with a person: money received from them, or paid to them. Moves the account you pick. */
export default function Receive() {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets(); const { id } = useLocalSearchParams<{ id: string }>();
  const { people, ledger, txns, accounts, settings, settleUp } = useStore();
  const person = people.find(p => p.id === id);
  const [amt, setAmt] = useState(''), [acct, setAcct] = useState('');
  if (!person) return <Screen header={<Txt v="title" style={{ fontSize: 26 }}>Settle up</Txt>}><Txt v="caption" color="muted">This person could not be found.</Txt></Screen>;
  const bal = personBalance(ledger, person.id), got = bal > 0, abs = Math.abs(bal);
  const active = accounts.filter(a => !a.archived), pick = acct || (active.find(a => a.id === settings.defaultAccountId) ?? active[0])?.id || '';
  const n = tidy(Number(amt) || 0), tooMuch = n > abs, left = tidy(abs - n);
  const record = () => {
    settleUp({ personId: person.id, amount: n, accountId: pick, date: TODAY }); goBack(router);
    toast(left === 0 ? `${person.name} is all settled` : got ? `${person.name} still owes you ${inr(left)}` : `You still owe ${person.name} ${inr(left)}`);
  };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen rule header={<ScreenTitle title={got ? `Receive from ${person.name}` : `Pay ${person.name}`} />}>
        <AmountInput label="Amount" value={amt} onChange={setAmt} hint={got ? `${person.name} owes you ${inr(abs)}` : `You owe ${person.name} ${inr(abs)}`} error={tooMuch ? `Maximum ${inr(abs)}` : undefined} />
        <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Full" on={n === abs} onPress={() => setAmt(String(abs))} /><Chip label="Half" on={n === tidy(abs / 2)} onPress={() => setAmt(String(tidy(abs / 2)))} /></View>
        <Txt v="h" style={{ marginTop: 6 }}>{got ? 'Money went into' : 'Paid from'}</Txt>
        <View style={{ gap: 8 }}>
          {active.map(a => {
            const on = pick === a.id;
            return (
              <Pressable key={a.id} onPress={() => setAcct(a.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={a.name}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 14, borderRadius: 20, borderWidth: on ? 1.5 : 1, borderColor: on ? t.accent : t.line, backgroundColor: t.surface, opacity: pressed ? 0.7 : 1 })}>
                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: on ? t.accent : t.muted, alignItems: 'center', justifyContent: 'center' }}>{on && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.accent }} />}</View>
                <Txt v="semi" style={{ flex: 1 }} numberOfLines={1}>{a.name}</Txt>
                <Amt value={balanceOf(a, txns, ledger)} v="caption" color="muted" />
              </Pressable>
            );
          })}
        </View>
        {n > 0 && !tooMuch && (
          <Card style={{ gap: 4 }}>
            <Txt v="label" color="muted">After this</Txt>
            <Txt v="h">{left === 0 ? `All settled with ${person.name}` : got ? `${person.name} still owes you ${inr(left)}` : `You still owe ${person.name} ${inr(left)}`}</Txt>
          </Card>
        )}
      </Screen>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 + insets.bottom, borderTopWidth: 1, borderTopColor: t.line }}>
        <Button label={tooMuch ? `Maximum is ${inr(abs)}` : `Record ${inr(n)} ${got ? 'received' : 'paid'}`} disabled={!n || tooMuch || !pick} onPress={record} />
      </View>
    </View>
  );
}
