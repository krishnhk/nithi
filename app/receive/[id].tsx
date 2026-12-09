import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { fdate } from '../../src/domain/dates';
import { dueRows, personBalance } from '../../src/domain/people';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Icon } from '../../src/ui/Icon';
import { Button } from '../../src/ui/Button';
import { AmountInput } from '../../src/ui/AmountInput';
import { Chip, DateRow, dateField, isDate } from '../../src/ui/DuePopups';
import { toast } from '../../src/ui/Toast';
import { inr } from '../../src/ui/format';

/** Record money received from (or paid to) a friend, against their oldest dues first or against dues you pick. */
export default function Receive() {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets(); const params = useLocalSearchParams<{ id: string; due?: string }>(), id = params.id;
  const { people, ledger, receivePayment } = useStore();
  const person = people.find(p => p.id === id);
  // Opened from one due: only that due is ticked and its remaining amount is filled in.
  const first = params.due ? dueRows(ledger, id).find(r => r.due.id === params.due && !r.done) : undefined;
  const [amt, setAmt] = useState(first ? String(first.left) : ''), [off, setOff] = useState<string[]>(() => (first ? dueRows(ledger, id).filter(r => r.due.id !== first.due.id).map(r => r.due.id) : [])), [manual, setManual] = useState<Record<string, string> | null>(null), [date, setDate] = useState(TODAY);
  if (!person) return <Screen header={<Txt v="title" style={{ fontSize: 26 }}>Payment</Txt>}><Txt v="caption" color="muted">This person could not be found.</Txt></Screen>;
  const bal = personBalance(ledger, person.id), got = bal >= 0, abs = Math.abs(bal);
  const open = dueRows(ledger, person.id).filter(r => !r.done && (r.due.amount > 0) === got);
  const opp = dueRows(ledger, person.id).filter(r => !r.done && (r.due.amount > 0) !== got), oppTotal = opp.reduce((t, r) => t + r.left, 0);
  const num = (v?: string) => Math.floor(Number(v) || 0);
  // Ticked dues are paid oldest first from the amount; editing a row switches to custom amounts and the total becomes their sum.
  const typed = num(amt);
  const share = (() => {
    const out: Record<string, number> = {}; let rest = typed;
    open.forEach(r => { const x = off.includes(r.due.id) ? 0 : manual ? Math.min(num(manual[r.due.id]), r.left) : Math.min(r.left, rest); out[r.due.id] = x; if (!manual) rest -= x; });
    return out;
  })();
  const n = manual ? open.reduce((s, r) => s + share[r.due.id], 0) : typed, tooMuch = n > abs;
  // Paying the whole balance also nets the dues that run the other way against what is still left on these ones.
  const netted: Record<string, number> = {}, willNet = n === abs && oppTotal > 0;
  if (willNet) { let need = oppTotal; open.forEach(r => { const x = Math.min(need, r.left - share[r.due.id]); if (x > 0) { netted[r.due.id] = x; need -= x; } }); }
  const matched = open.reduce((s, r) => s + share[r.due.id], 0), loose = manual ? 0 : n - matched;
  const ok = n > 0 && !tooMuch && isDate(date) && date <= TODAY;
  const verb = got ? 'received' : 'paid';
  const setTotal = (v: string) => { setManual(null); setAmt(v.split('.')[0]); };
  const edit = (id: string, v: string) => setManual(m => ({ ...(m ?? Object.fromEntries(open.map(r => [r.due.id, String(share[r.due.id])]))), [id]: v.replace(/\D/g, '') }));
  const toggle = (id: string, on: boolean) => { setManual(null); setOff(x => (on ? [...x, id] : x.filter(y => y !== id))); };
  const record = () => {
    receivePayment({ personId: person.id, amount: n, date, allocations: open.map(r => ({ dueId: r.due.id, amount: share[r.due.id] })) });
    router.back(); const left = abs - n; toast(left === 0 ? `${person.name} is all settled` : got ? `${person.name} still owes you ${inr(left)}` : `You still owe ${person.name} ${inr(left)}`);
  };
  const header = <Txt v="title" numberOfLines={1} style={{ fontSize: 26, letterSpacing: -0.8 }}>{got ? `Receive from ${person.name}` : `Pay ${person.name}`}</Txt>;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen rule header={header}>
        <AmountInput label="Amount" value={manual ? String(n || '') : amt} onChange={setTotal} hint={got ? `${person.name} owes you ${inr(abs)}` : `You owe ${person.name} ${inr(abs)}`} error={tooMuch ? `Maximum ${inr(abs)}` : undefined} />
        <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Full" on={n === abs} onPress={() => setTotal(String(abs))} /><Chip label="Half" on={n === Math.floor(abs / 2)} onPress={() => setTotal(String(Math.floor(abs / 2)))} /></View>
        {open.length > 0 && (
          <>
            <Txt v="h" style={{ marginTop: 6 }}>{got ? 'Which dues?' : 'Pay which dues?'}</Txt>
            <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
              {open.map((r, i) => {
                const on = !off.includes(r.due.id), x = share[r.due.id];
                return (
                  <View key={r.due.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: i === open.length - 1 ? 0 : 1, borderBottomColor: t.line }}>
                    <Pressable onPress={() => toggle(r.due.id, on)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={r.due.label} hitSlop={8} style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={14} color={t.onAccent} />}</Pressable>
                    <View style={{ flex: 1, gap: 2 }}><Txt v="h" numberOfLines={1}>{r.due.label}</Txt><Txt v="caption" color="muted" numberOfLines={1}>{fdate(r.due.date).slice(0, 6)} · {inr(r.left)} left</Txt></View>
                    {on ? (
                      <View style={{ alignItems: 'flex-end', gap: 3 }}>
                        <TextInput value={x ? String(x) : manual ? (manual[r.due.id] ?? '') : ''} onChangeText={v => edit(r.due.id, v)} keyboardType="number-pad" placeholder="₹0" placeholderTextColor={t.muted} accessibilityLabel={`Amount for ${r.due.label}`} style={{ ...dateField(t), width: 96, height: 38, textAlign: 'right' }} />
                        {(x > 0 || netted[r.due.id] > 0) && <Txt v="caption" color="muted" style={{ fontSize: 11 }}>{x + (netted[r.due.id] ?? 0) >= r.left ? 'paid in full' : `${inr(r.left - x)} left after`}</Txt>}
                      </View>
                    ) : <Txt v="caption" color="muted">Not included</Txt>}
                  </View>
                );
              })}
            </Card>
            <Txt v="caption" color={loose > 0 ? 'danger' : 'muted'}>{loose > 0 ? `${inr(loose)} is not matched to a due. It is recorded as a general payment.` : 'Ticked dues are paid oldest first. Tap an amount to change it.'}</Txt>
            {opp.length > 0 && (
              <>
                <Txt v="h" style={{ marginTop: 6 }}>{got ? `You owe ${person.name}` : `${person.name} owes you`}</Txt>
                <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
                  {opp.map((r, i) => (
                    <View key={r.due.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: i === opp.length - 1 ? 0 : 1, borderBottomColor: t.line }}>
                      <View style={{ flex: 1, gap: 2 }}><Txt v="h" numberOfLines={1}>{r.due.label}</Txt><Txt v="caption" color="muted" numberOfLines={1}>{fdate(r.due.date).slice(0, 6)} · {inr(r.left)} left</Txt></View>
                      <Txt v="caption" color={willNet ? 'accent' : 'muted'} style={{ textAlign: 'right', maxWidth: 140 }}>{willNet ? `${inr(r.left)} netted, cleared` : 'Not changed'}</Txt>
                    </View>
                  ))}
                </Card>
                <Txt v="caption" color="muted">{willNet ? 'Paying the full balance cancels these against the dues above.' : `Pay the full ${inr(abs)} to cancel these against the dues above.`}</Txt>
              </>
            )}
          </>
        )}
        <DateRow value={date} onChange={setDate} />
        {n > 0 && !tooMuch && (
          <Card style={{ gap: 4 }}>
            <Txt v="label" color="muted">After this</Txt>
            <Txt v="h">{abs - n === 0 ? `All settled with ${person.name}` : got ? `${person.name} still owes you ${inr(abs - n)}` : `You still owe ${person.name} ${inr(abs - n)}`}</Txt>
            {willNet && <Txt v="caption" color="muted">{inr(oppTotal)} of what you owe each other is netted off.</Txt>}
          </Card>
        )}
      </Screen>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 + insets.bottom, borderTopWidth: 1, borderTopColor: t.line }}>
        <Button label={tooMuch ? `Maximum is ${inr(abs)}` : `Record ${inr(n)} ${verb}`} disabled={!ok} onPress={record} />
      </View>
    </View>
  );
}
