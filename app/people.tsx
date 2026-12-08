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
import { Avatar } from '../src/ui/Avatar';
import { Button } from '../src/ui/Button';
import { Popup } from '../src/ui/Popup';
import { noOutline } from '../src/ui/TextField';

/** Who owes you and whom you owe, from shared expenses. */
export default function People() {
  const t = useTheme(); const router = useRouter(); const { people, ledger, addPerson } = useStore();
  const [add, setAdd] = useState(false), [name, setName] = useState('');
  const rows = people.map(p => ({ p, bal: personBalance(ledger, p.id) }));
  const owes = rows.filter(r => r.bal > 0).sort((a, b) => b.bal - a.bal), owe = rows.filter(r => r.bal < 0).sort((a, b) => a.bal - b.bal), settled = rows.filter(r => r.bal === 0);
  const tot = ledgerTotals(ledger, people);
  const save = () => { if (name.trim()) addPerson(name); setName(''); setAdd(false); };
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>People</Txt>
      <Pressable onPress={() => setAdd(true)} accessibilityRole="button" accessibilityLabel="Add person" style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon name="plus" size={14} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add</Txt>
      </Pressable>
    </View>
  );
  const section = (title: string, list: typeof rows, kind: 'owes' | 'owe' | 'settled') => list.length > 0 && (
    <View style={{ gap: 8 }}>
      <Txt v="h" style={{ marginTop: 6 }}>{title}</Txt>
      <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
        {list.map(({ p, bal }, i) => {
          const items = owedItems(ledger, p.id).length, days = oldestOwedDays(ledger, p.id, TODAY);
          return (
            <Pressable key={p.id} onPress={() => router.push({ pathname: '/person/[id]', params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: i === list.length - 1 ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
              <Avatar name={p.name} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="h" numberOfLines={1}>{p.name}</Txt>
                <Txt v="caption" color="muted">{kind === 'owes' ? `${items} item${items === 1 ? '' : 's'}, oldest ${days} day${days === 1 ? '' : 's'}` : kind === 'owe' ? 'Tap to settle up' : 'All settled'}</Txt>
              </View>
              {kind !== 'settled' && (
                <View style={{ alignItems: 'flex-end' }}>
                  <Amt value={Math.abs(bal)} v="h" color={kind === 'owes' ? 'accent' : 'warn'} />
                  <Txt v="caption" color="muted" style={{ fontSize: 11 }}>{kind === 'owes' ? 'owes you' : 'you owe'}</Txt>
                </View>
              )}
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
  return (
    <Screen rule header={header}>
      {!people.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="users" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>No one yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Split an expense to start tracking who owes you.</Txt>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {([['Owed to you', tot.owed, 'accent'], ['You owe', tot.owe, tot.owe ? 'warn' : 'muted']] as const).map(([l, v, c]) => (
              <View key={l} style={{ flex: 1, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 14, paddingHorizontal: 16, gap: 6 }}>
                <Txt v="label" color="muted">{l}</Txt><Amt value={v} v="value" color={c} />
              </View>
            ))}
          </View>
          {section('Owes you', owes, 'owes')}{section('You owe', owe, 'owe')}{section('Settled', settled, 'settled')}
        </>
      )}
      <Popup visible={add} onClose={() => setAdd(false)} title="Add person">
        <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={t.muted} accessibilityLabel="Name" autoFocus onSubmitEditing={save}
          style={{ fontFamily: t.font.medium, fontSize: 16, color: t.text, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 14, height: 48, marginBottom: 14, ...noOutline }} />
        <View style={{ paddingBottom: 8 }}><Button label="Add" disabled={!name.trim()} onPress={save} /></View>
      </Popup>
    </Screen>
  );
}
