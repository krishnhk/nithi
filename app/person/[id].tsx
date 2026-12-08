import { useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { fdate } from '../../src/domain/dates';
import { oldestOwedDays, owedItems, personBalance } from '../../src/domain/people';
import { remindMessage, upiCaption, TONES, Tone } from '../../src/lib/remind';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Avatar } from '../../src/ui/Avatar';
import { Button } from '../../src/ui/Button';
import { Popup } from '../../src/ui/Popup';
import { AmountInput } from '../../src/ui/AmountInput';
import { CardRef, RemindCard } from '../../src/ui/RemindCard';
import { toast } from '../../src/ui/Toast';
import { inr } from '../../src/ui/format';

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const t = useTheme();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ height: 34, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accentSoft : t.surface, justifyContent: 'center' }}><Txt v="label" color={on ? 'accent' : 'text'} style={{ fontFamily: t.font.semi }}>{label}</Txt></Pressable>;
}

export default function Person() {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets(); const p = useLocalSearchParams<{ id: string; remind?: string }>();
  const { people, ledger, accounts, settings, settleUp, removePerson } = useStore();
  const person = people.find(x => x.id === p.id);
  const card = useRef<CardRef>(null);
  const [dlg, setDlg] = useState<null | 'settle' | 'remind'>(p.remind ? 'remind' : null);
  const [amt, setAmt] = useState(''), [acct, setAcct] = useState(''), [tone, setTone] = useState<Tone>('Friendly');
  if (!person) return <Screen header={<Txt v="title" style={{ fontSize: 26 }}>Person</Txt>}><Txt v="caption" color="muted">This person could not be found.</Txt></Screen>;
  const bal = personBalance(ledger, person.id), owes = bal > 0, owe = bal < 0, abs = Math.abs(bal);
  const entries = ledger.filter(e => e.personId === person.id).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const items = owedItems(ledger, person.id), days = oldestOwedDays(ledger, person.id, TODAY);
  const active = accounts.filter(a => !a.archived), pick = acct || (active.find(a => a.id === settings.defaultAccountId) ?? active[0])?.id || '';
  const n = Math.floor(Number(amt) || 0), tooMuch = n > abs;
  const msg = remindMessage({ name: person.name, balance: bal, items: items.map(e => ({ label: e.label, amount: e.amount, date: e.date })), days, tone, upi: settings.upiId });
  const preview = remindMessage({ name: person.name, balance: bal, items: items.map(e => ({ label: e.label, amount: e.amount, date: e.date })), days, tone });
  const shareImage = async () => {
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      if (Platform.OS === 'web') { const a = document.createElement('a'); a.href = uri; a.download = `reminder-${person.name}.png`; a.click(); setDlg(null); return; }
      setDlg(null);
      // Loaded only on a phone: the package needs native code and would crash the web build at startup.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const RNShare = (require('react-native-share') as typeof import('react-native-share')).default;
      await RNShare.open({ url: uri, type: 'image/png', message: upiCaption(settings.upiId, bal), title: `Remind ${person.name}`, failOnCancel: false });
    } catch { toast('Could not create the image'); }
  };
  const openSettle = () => { setAmt(String(abs)); setAcct(''); setDlg('settle'); };
  const record = () => {
    settleUp({ personId: person.id, amount: n, accountId: pick, date: TODAY }); setDlg(null);
    const left = abs - n; toast(left === 0 ? `${person.name} is all settled` : owes ? `${person.name} still owes you ${inr(left)}` : `You still owe ${person.name} ${inr(left)}`);
  };
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <Txt v="title" numberOfLines={1} style={{ fontSize: 26, letterSpacing: -0.8, flex: 1 }}>{person.name}</Txt>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen rule header={header}>
        <Card hero style={{ gap: 10, paddingVertical: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={person.name} size={44} />
            <Txt v="label" color="heroFg" style={{ opacity: 0.75, fontSize: 14 }}>{owes ? `${person.name} owes you` : owe ? `You owe ${person.name}` : 'All settled'}</Txt>
          </View>
          <Amt value={abs} v="display" color="heroFg" style={{ fontSize: 40, letterSpacing: -1.2 }} />
          {owes && <Txt v="caption" color="heroFg" style={{ opacity: 0.65 }}>{items.length} item{items.length === 1 ? '' : 's'}, oldest {days} day{days === 1 ? '' : 's'}</Txt>}
        </Card>
        <Txt v="h" style={{ marginTop: 6 }}>History</Txt>
        {entries.length ? (
          <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
            {entries.map((e, i) => {
              const settle = e.kind === 'settle', gets = e.amount > 0;
              return (
                <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: i === entries.length - 1 ? 0 : 1, borderBottomColor: t.line }}>
                  <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: settle ? t.surface2 : gets ? t.accentSoft : t.warnSoft, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={settle ? 'check' : gets ? 'arrow-up-right' : 'arrow-down-left'} size={17} color={settle ? t.muted : gets ? t.accent : t.warn} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt v="h" numberOfLines={1} style={{ color: settle ? t.muted : t.text }}>{e.label}</Txt>
                    <Txt v="caption" color="muted" numberOfLines={1}>{fdate(e.date)}{e.meta ? ` · ${e.meta}` : ''}</Txt>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Amt value={Math.abs(e.amount)} v="h" color={settle ? 'muted' : gets ? 'accent' : 'warn'} />
                    <Txt v="caption" color="muted" style={{ fontSize: 11 }}>{settle ? 'settled' : gets ? 'owes you' : 'you owe'}</Txt>
                  </View>
                </View>
              );
            })}
          </Card>
        ) : <Txt v="caption" color="muted">Nothing shared with {person.name} yet.</Txt>}
        {!bal && (
          <Pressable onPress={() => { removePerson(person.id); router.back(); }} accessibilityRole="button" accessibilityLabel="Remove person" hitSlop={10} style={{ alignSelf: 'center', paddingVertical: 12 }}><Txt v="semi" color="danger">Remove {person.name}</Txt></Pressable>
        )}
      </Screen>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 + insets.bottom, borderTopWidth: 1, borderTopColor: t.line }}>
        {bal ? <View style={{ flexDirection: 'row', gap: 10 }}>{owes && <View style={{ flex: 1 }}><Button label="Remind" variant="secondary" onPress={() => setDlg('remind')} /></View>}<View style={{ flex: 1 }}><Button label="Settle up" onPress={openSettle} /></View></View> : <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 14 }}>YouYou're all settled withapos;re all settled with {person.name}.</Txt>}
      </View>

      <Popup visible={dlg === 'settle'} onClose={() => setDlg(null)} title="Settle up">
        <Txt v="caption" color="muted" style={{ fontSize: 14, marginBottom: 12 }}>{owes ? `${person.name} owes you ${inr(abs)}` : `You owe ${person.name} ${inr(abs)}`}</Txt>
        <AmountInput label="Amount" value={amt} onChange={v => setAmt(v.split('.')[0])} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}><Chip label="Full" on={n === abs} onPress={() => setAmt(String(abs))} /><Chip label="Half" on={n === Math.floor(abs / 2)} onPress={() => setAmt(String(Math.floor(abs / 2)))} /></View>
        <Txt v="label" color="muted" style={{ marginTop: 16, marginBottom: 8 }}>{owes ? 'Received in' : 'Paid from'}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{active.map(a => <Chip key={a.id} label={a.name} on={pick === a.id} onPress={() => setAcct(a.id)} />)}</View>
        <View style={{ paddingTop: 16, paddingBottom: 8 }}><Button label={tooMuch ? `Maximum is ${inr(abs)}` : `Record ${inr(n)} ${owes ? 'received' : 'paid'}`} disabled={!n || tooMuch || !pick} onPress={record} /></View>
      </Popup>

      {dlg === 'remind' && <View pointerEvents="none" style={{ position: 'absolute', left: -2000, top: 0, width: 340 }}><RemindCard cardRef={card} name={person.name} balance={bal} items={items.map(e => ({ label: e.label, amount: e.amount, date: e.date }))} days={days} tone={tone} upi={settings.upiId} /></View>}
      <Popup visible={dlg === 'remind'} onClose={() => setDlg(null)} title="Remind">
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>{TONES.map(x => <Chip key={x} label={x} on={tone === x} onPress={() => setTone(x)} />)}</View>
        <View style={{ backgroundColor: t.surface2, borderRadius: 14, padding: 14 }}><Txt style={{ fontSize: 14, lineHeight: 20 }}>{preview}</Txt></View>
        {!settings.upiId?.trim() && <Txt v="caption" color="muted" style={{ marginTop: 10 }}>Add your UPI ID in Settings to include it in the image.</Txt>}
        <View style={{ gap: 10, paddingTop: 16, paddingBottom: 8 }}>
          <Button label="Share on WhatsApp" onPress={shareImage} />
          <Button label="Copy text" variant="secondary" onPress={async () => { await Clipboard.setStringAsync(msg); setDlg(null); toast('Message copied'); }} />
        </View>
      </Popup>
    </View>
  );
}
