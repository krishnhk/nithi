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
import { ScreenTitle } from '../src/ui/ScreenTitle';
import { Amt } from '../src/ui/Amt';
import { Icon } from '../src/ui/Icon';
import { currencySymbol, inr } from '../src/ui/format';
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
  const header = <ScreenTitle title="Friends" />;
  const net = tot.owed - tot.owe, all = tot.owed + tot.owe, bigWarn = t.dark ? t.warn : '#B8740F'; // the big figure can be a brighter amber than small text, which needs the darker one for contrast
  const row = ({ p, bal }: (typeof rows)[number], i: number, n: number) => {
    const items = owedItems(ledger, p.id).length, days = oldestOwedDays(ledger, p.id, TODAY), owes = bal > 0, c = owes ? t.accent : t.warn;
    return (
      <Pressable key={p.id} onPress={() => router.push({ pathname: '/friend/[id]', params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name}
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
  const countPill = (n: number) => <View style={{ backgroundColor: t.surface2, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}><Txt v="caption" color="muted" style={{ fontSize: 12 }}>{n}</Txt></View>;
  const lists = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt v="h">{active.length ? 'Pending' : 'Friends'}</Txt>{countPill(active.length ? active.length : settled.length)}
      </View>
      {active.length > 0 && <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>{active.map((r, i) => row(r, i, active.length))}</Card>}
      {settled.length > 0 && (
        <>
          {active.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
              <Txt v="h">Settled</Txt>{countPill(settled.length)}
            </View>
          )}
          <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
            {settled.map(({ p }, i) => (
              <Pressable key={p.id} onPress={() => router.push({ pathname: '/friend/[id]', params: { id: p.id } })} accessibilityRole="button" accessibilityLabel={p.name}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                <View style={{ opacity: 0.6 }}><Avatar name={p.name} size={32} /></View>
                <Txt v="semi" color="muted" style={{ flex: 1 }} numberOfLines={1}>{p.name}</Txt>
                <Icon name="chevron-right" size={16} color={t.muted} />
              </Pressable>
            ))}
          </Card>
        </>
      )}
    </>
  );
  const popup = (
      <Popup visible={add} onClose={() => setAdd(false)} title="Add friend" action={<Pressable onPress={() => setAdd(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="x" size={16} color={t.muted} /></Pressable>}>
        <View style={{ alignItems: 'center', gap: 6, marginTop: 6, paddingBottom: 8 }}>
          {name.trim() ? <Avatar name={name.trim()} size={64} /> : <View style={{ width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.muted + '88', alignItems: 'center', justifyContent: 'center' }}><Icon name="users" size={24} color={t.muted} /></View>}
          <Txt v="caption" color="muted" style={{ marginBottom: 6 }}>Someone you split expenses with</Txt>
          <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={t.muted} accessibilityLabel="Name" autoFocus onSubmitEditing={save} returnKeyType="done"
            style={{ alignSelf: 'stretch', textAlign: 'center', fontFamily: t.font.semi, fontSize: 18, color: t.text, backgroundColor: t.surface2, borderRadius: 14, paddingHorizontal: 14, height: 52, ...noOutline }} />
          <View style={{ alignSelf: 'stretch', marginTop: 10 }}><Button label="Add friend" onPress={save} disabled={!name.trim()} /></View>
        </View>
      </Popup>
  );
  // Summary card on top: net balance (or All square), with Add friend beside it.
  if (people.length) {
    return (
      <Screen tabbar="more" rule ruleGap={14} header={header}>
        <View style={{ gap: 4 }}>
          {all === 0 ? (
            <>
              <Txt v="label" color="muted">Nothing owed either way</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={20} color={t.text} /></View>
                  <Txt v="display" style={{ fontSize: 34, lineHeight: 44, letterSpacing: -1 }}>All square</Txt>
                </View>
                <Pressable onPress={() => setAdd(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Add friend" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.5 : 1 })}>
                  <Icon name="plus" size={13} color={t.accent} /><Txt v="caption" color="accent" style={{ fontFamily: t.font.semi, fontSize: 13 }}>Add friend</Txt>
                </Pressable>
              </View>
              <Txt v="caption" color="muted">No one owes anything right now.</Txt>
            </>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <View style={{ flexShrink: 1 }}>
                  <Txt v="label" style={{ color: net < 0 ? t.warn : t.accent, fontFamily: t.font.semi, marginBottom: 2 }}>{net > 0 ? 'Friends owe you' : 'You owe friends'}</Txt>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Txt style={{ fontSize: 18, lineHeight: 48, color: net < 0 ? bigWarn : t.accent, marginRight: 3 }}>{currencySymbol()}</Txt>
                    <Txt v="display" style={{ color: net < 0 ? bigWarn : t.accent, fontSize: 38, lineHeight: 48, letterSpacing: -1.2, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>{inr(Math.abs(net)).replace(currencySymbol(), '').trim()}</Txt>
                  </View>
                </View>
                <Pressable onPress={() => setAdd(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Add friend" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.5 : 1 })}>
                  <Icon name="plus" size={13} color={t.accent} /><Txt v="caption" color="accent" style={{ fontFamily: t.font.semi, fontSize: 13 }}>Add friend</Txt>
                </Pressable>
              </View>
              <Txt v="label" color="muted" style={{ marginTop: 6 }}>
                {tot.owed > 0 && <>Owed to you <Txt v="label" style={{ color: t.accent, fontFamily: t.font.bold }}>{inr(tot.owed)}</Txt></>}
                {tot.owed > 0 && tot.owe > 0 && ' · '}
                {tot.owe > 0 && <>You owe <Txt v="label" style={{ color: t.warn, fontFamily: t.font.bold }}>{inr(tot.owe)}</Txt></>}
              </Txt>
            </>
          )}
        </View>
        {lists}
        {popup}
      </Screen>
    );
  }
  return (
    <>
    <Screen tabbar="more" rule header={header}>
      {!people.length ? (
        <View style={{ flex: 1, paddingBottom: 12 }}>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8, paddingHorizontal: 8 }}>
            <View style={{ flexDirection: 'row', marginBottom: 14 }}>
              {[t.accent, t.warn, t.muted].map((c, i) => (
                <View key={i} style={{ width: 64, height: 64, borderRadius: 32, marginLeft: i ? -16 : 0, zIndex: 3 - i, backgroundColor: c + '22', borderWidth: 1.5, borderColor: c + '88', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={i === 1 ? 'plus' : 'users'} size={22} color={c} />
                </View>
              ))}
            </View>
            <Txt v="title" style={{ fontSize: 24, letterSpacing: -0.6, textAlign: 'center' }}>Split with friends</Txt>
            <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14, maxWidth: 270 }}>Keep a running tally of who owes whom. No awkward reminders.</Txt>
            <View style={{ alignSelf: 'stretch', marginTop: 22, gap: 14 }}>
              {['Add a friend', 'Split an expense with them', 'Settle up when they pay you back'].map((s, i) => (
                <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Txt v="semi" color="accent" style={{ fontSize: 12.5 }}>{i + 1}</Txt></View>
                  <Txt v="body" color="muted" style={{ flex: 1 }}>{s}</Txt>
                </View>
              ))}
            </View>
          </View>
          <Button label="Add friend" onPress={() => setAdd(true)} />
        </View>
      ) : null}
      {popup}
    </Screen>
    </>
  );
}
