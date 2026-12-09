import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { TODAY } from '../src/domain/clock';
import { ledgerTotals, oldestOwedDays, owedItems, personBalance } from '../src/domain/people';
import { Screen } from '../src/ui/Screen';
import { Card } from '../src/ui/Card';
import { Txt } from '../src/ui/Txt';
import { Amt } from '../src/ui/Amt';
import { Icon } from '../src/ui/Icon';
import { inr } from '../src/ui/format';
import { Avatar } from '../src/ui/Avatar';
import { Button } from '../src/ui/Button';
import { Popup } from '../src/ui/Popup';
import { noOutline } from '../src/ui/TextField';
import { AddDuePopup } from '../src/ui/DuePopups';

/** Who owes you and whom you owe, from shared expenses. */
export default function People() {
  const t = useTheme(); const router = useRouter(); const { people, ledger, addPerson } = useStore();
  const [add, setAdd] = useState(false), [name, setName] = useState(''), [due, setDue] = useState(false);
  const rows = people.map(p => ({ p, bal: personBalance(ledger, p.id) }));
  const owes = rows.filter(r => r.bal > 0).sort((a, b) => b.bal - a.bal), owe = rows.filter(r => r.bal < 0).sort((a, b) => a.bal - b.bal), settled = rows.filter(r => r.bal === 0);
  const tot = ledgerTotals(ledger, people);
  const save = () => { if (name.trim()) addPerson(name); setName(''); setAdd(false); };
  const header = <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>People</Txt>;
  const net = tot.owed - tot.owe, all = tot.owed + tot.owe;
  const row = ({ p, bal }: (typeof rows)[number], i: number, n: number) => {
    const items = owedItems(ledger, p.id).length, days = oldestOwedDays(ledger, p.id, TODAY), owes = bal > 0, c = owes ? t.accent : t.warn;
    return (
      <Pressable key={p.id} onPress={() => router.push({ pathname: '/person/[id]', params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: i === n - 1 ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
        <Avatar name={p.name} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="h" numberOfLines={1}>{p.name}</Txt>
          <Txt v="caption" color="muted" numberOfLines={1}>{owes ? `${items} item${items === 1 ? '' : 's'} · oldest ${days} day${days === 1 ? '' : 's'}` : 'Tap to settle up'}</Txt>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Amt value={Math.abs(bal)} v="h" color={owes ? 'accent' : 'warn'} />
          <View style={{ backgroundColor: c + '22', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}><Txt v="caption" style={{ fontSize: 10.5, color: c, fontFamily: t.font.semi }}>{owes ? 'owes you' : 'you owe'}</Txt></View>
        </View>
      </Pressable>
    );
  };
  const active = [...owes, ...owe].sort((a, b) => Math.abs(b.bal) - Math.abs(a.bal));
  return (
    <>
    <Screen rule header={header}>
      {!people.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="users" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>No one yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Split an expense or add a due to start tracking who owes you.</Txt>
          <View style={{ alignSelf: 'stretch', marginTop: 10, gap: 10 }}><Button label="Add due" onPress={() => setDue(true)} /><Button label="Add person" variant="secondary" onPress={() => setAdd(true)} /></View>
        </View>
      ) : (
        <>
          {all === 0 ? (
            <Card hero style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 18 }}>
              <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: t.heroSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={22} color={t.accent} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="title" color="heroFg" style={{ fontSize: 19 }}>All square</Txt>
                <Txt v="caption" color="heroFg" style={{ opacity: 0.65 }}>No one owes anything right now.</Txt>
              </View>
            </Card>
          ) : (
          <Card hero style={{ paddingVertical: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flexShrink: 1 }}>
                <Txt v="label" color="heroFg" style={{ opacity: 0.65 }}>{net > 0 ? 'Net, friends owe you' : net < 0 ? 'Net, you owe friends' : 'All square'}</Txt>
                <Amt value={Math.abs(net)} v="display" color="heroFg" style={{ fontSize: 30, lineHeight: 38, letterSpacing: -1 }} />
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                {tot.owed > 0 && <Txt v="semi" style={{ fontSize: 13, color: t.accent }}>+ {inr(tot.owed)} owed to you</Txt>}
                {tot.owe > 0 && <Txt v="semi" style={{ fontSize: 13, color: t.warn }}>− {inr(tot.owe)} you owe</Txt>}
              </View>
            </View>
          </Card>
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
            <Txt v="h">{active.length ? 'Pending' : 'People'}</Txt>
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Pressable onPress={() => setDue(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add due" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add due</Txt>
              </Pressable>
              <Pressable onPress={() => setAdd(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add person" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add person</Txt>
              </Pressable>
            </View>
          </View>
          {active.length > 0 && <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>{active.map((r, i) => row(r, i, active.length))}</Card>}
          {settled.length > 0 && (
            <>
              {active.length > 0 && <Txt v="h" style={{ marginTop: 6 }}>Settled</Txt>}
              <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
                {settled.map(({ p }, i) => (
                  <Pressable key={p.id} onPress={() => router.push({ pathname: '/person/[id]', params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: i === settled.length - 1 ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                    <View style={{ opacity: 0.6 }}><Avatar name={p.name} size={32} /></View>
                    <Txt v="semi" color="muted" style={{ flex: 1 }} numberOfLines={1}>{p.name}</Txt>
                    <Txt v="caption" color="muted">All settled</Txt>
                    <Icon name="check" size={16} color={t.muted} />
                  </Pressable>
                ))}
              </Card>
            </>
          )}
        </>
      )}
      <AddDuePopup visible={due} onClose={() => setDue(false)} />
      <Popup visible={add} onClose={() => setAdd(false)} title="Add person">
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={t.muted} accessibilityLabel="Name" autoFocus onSubmitEditing={save} returnKeyType="done"
            style={{ flex: 1, minWidth: 0, fontFamily: t.font.medium, fontSize: 16, color: t.text, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 14, height: 48, ...noOutline }} />
          <Pressable onPress={save} disabled={!name.trim()} accessibilityRole="button" accessibilityLabel="Add" accessibilityState={{ disabled: !name.trim() }}
            style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: name.trim() ? t.accent : t.surface2, opacity: pressed ? 0.8 : 1 })}>
            <Icon name="check" size={22} color={name.trim() ? t.onAccent : t.muted} />
          </Pressable>
        </View>
        <Txt v="caption" color="muted" style={{ marginTop: 10, marginBottom: 8 }}>Tap the tick or press Done on the keyboard.</Txt>
      </Popup>
    </Screen>
    </>
  );
}
