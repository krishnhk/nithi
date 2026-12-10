import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { fdate } from '../../src/domain/dates';
import { oldestOwedDays, owedItems, personBalance } from '../../src/domain/people';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { inr } from '../../src/ui/format';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Avatar } from '../../src/ui/Avatar';
import { Button } from '../../src/ui/Button';
import { Popup } from '../../src/ui/Popup';

export default function Person() {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets(); const p = useLocalSearchParams<{ id: string }>();
  const { people, ledger, removePerson } = useStore();
  const [confirm, setConfirm] = useState(false);
  const person = people.find(x => x.id === p.id);
  if (!person) return <Screen header={<Txt v="title" style={{ fontSize: 26 }}>Person</Txt>}><Txt v="caption" color="muted">This person could not be found.</Txt></Screen>;
  const bal = personBalance(ledger, person.id), owes = bal > 0, owe = bal < 0, abs = Math.abs(bal);
  // Oldest first to work out what they owed after each line, then shown newest first.
  const entries = ledger.map((e, n) => ({ e, n })).filter(x => x.e.personId === person.id).sort((a, b) => a.e.date.localeCompare(b.e.date) || a.n - b.n).map(x => x.e)
    .reduce<{ e: (typeof ledger)[number]; after: number }[]>((acc, e) => [...acc, { e, after: (acc.at(-1)?.after ?? 0) + e.amount }], []).reverse();
  const items = owedItems(ledger, person.id), days = oldestOwedDays(ledger, person.id, TODAY);
  const header = <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Person</Txt>;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen header={header}>
        <View style={{ alignItems: 'center', gap: 4, paddingTop: 6, paddingBottom: 8 }}>
          <Avatar name={person.name} size={72} />
          <Txt v="title" numberOfLines={1} style={{ fontSize: 22, marginTop: 8 }}>{person.name}</Txt>
          <Txt v="caption" color="muted" style={{ fontSize: 13.5 }}>{owes ? 'owes you' : owe ? 'you owe them' : 'all settled'}</Txt>
          <Amt value={abs} v="display" color={owes ? 'accent' : owe ? 'warn' : 'muted'} style={{ fontSize: 44, lineHeight: 54, letterSpacing: -1.4, marginTop: 4 }} />
          {owes && <View style={{ backgroundColor: t.surface2, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginTop: 4 }}><Txt v="caption" color="muted">{items.length} item{items.length === 1 ? '' : 's'} · oldest {days} day{days === 1 ? '' : 's'}</Txt></View>}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
          <Txt v="h">History</Txt>
          <Pressable onPress={() => router.push({ pathname: '/transaction/new', params: { loan: 'lent', person: person.id } })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Lent or borrowed" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Lent or borrowed</Txt></Pressable>
        </View>
        {entries.length ? (
          <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
            {entries.map(({ e, after }, i) => {
              const closed = i >= entries.findIndex(x => x.after === 0) && entries.some(x => x.after === 0); // everything up to the last time the balance hit zero is done
              const settle = e.kind === 'settle', gets = e.amount > 0, loan = e.kind === 'loan', last = i === entries.length - 1;
              const tone = settle ? t.muted : gets ? t.accent : t.warn, soft = settle ? t.surface2 : gets ? t.accentSoft : t.warnSoft;
              const day = fdate(e.date), when = day.slice(-4) === TODAY.slice(0, 4) ? day.slice(0, 6) : day;
              const what = settle ? (gets ? 'Paid' : 'Received') : e.meta;
              const owed = after === 0 ? 'All settled' : after > 0 ? `Owes ${inr(after)}` : `You owe ${inr(-after)}`;
              return (
                <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
                  <View style={{ width: 38, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ position: 'absolute', left: 18, width: 2, top: i === 0 ? '50%' : -14, bottom: last ? '50%' : -14, backgroundColor: t.line }} />
                    <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: soft, borderWidth: 3, borderColor: t.surface, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name={settle ? 'check' : loan ? (gets ? 'arrow-up-right' : 'arrow-down-left') : 'users'} size={16} color={tone} />
                    </View>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt v="h" numberOfLines={1}>{settle ? what : e.label}</Txt>
                    <Txt v="caption" color="muted" numberOfLines={1}>{when}{!settle && what ? ` · ${what}` : ''}</Txt>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Txt v="h" style={{ color: closed ? t.muted : tone, textDecorationLine: closed ? 'line-through' : 'none' }}>{e.amount > 0 ? '+' : '−'}{inr(Math.abs(e.amount))}</Txt>
                    <Txt v="caption" color="muted" style={{ fontSize: 11 }}>{owed}</Txt>
                  </View>
                </View>
              );
            })}
          </Card>
        ) : <Txt v="caption" color="muted">Nothing shared with {person.name} yet.</Txt>}
        {!bal && (
          <Pressable onPress={() => setConfirm(true)} accessibilityRole="button" accessibilityLabel="Remove person" hitSlop={10} style={{ alignSelf: 'center', paddingVertical: 12 }}><Txt v="semi" color="danger">Remove {person.name}</Txt></Pressable>
        )}
        <Popup visible={confirm} onClose={() => setConfirm(false)} title={`Remove ${person.name}?`}>
          <Txt v="caption" color="muted" style={{ fontSize: 14, marginTop: 4, marginBottom: 16 }}>Their shared history will be deleted. This can&apos;t be undone.</Txt>
          <View style={{ flexDirection: 'row', gap: 10, paddingBottom: 8 }}>
            <View style={{ flex: 1 }}><Button label="Cancel" variant="secondary" onPress={() => setConfirm(false)} /></View>
            <View style={{ flex: 1 }}><Button label="Remove" variant="danger" onPress={() => { setConfirm(false); removePerson(person.id); router.back(); }} /></View>
          </View>
        </Popup>
      </Screen>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 + insets.bottom }}>
        {bal ? <View style={{ flexDirection: 'row', gap: 10 }}>{owes && <View style={{ flex: 1 }}><Button label="Remind" variant="secondary" onPress={() => router.push({ pathname: '/remind/[id]', params: { id: person.id } })} /></View>}<View style={{ flex: 1 }}><Button label={owes ? 'Settle up' : 'Pay'} onPress={() => router.push({ pathname: '/receive/[id]', params: { id: person.id } })} /></View></View> : <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 14 }}>You&apos;re all settled with {person.name}.</Txt>}
      </View>

    </View>
  );
}
