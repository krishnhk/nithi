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
import { dueRows, oldestOwedDays, owedItems, personBalance } from '../../src/domain/people';
import { remindMessage, upiCaption, TONES, Tone } from '../../src/lib/remind';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Avatar } from '../../src/ui/Avatar';
import { Button } from '../../src/ui/Button';
import { Popup } from '../../src/ui/Popup';
import { AddDuePopup, Chip, ReceivePopup } from '../../src/ui/DuePopups';
import { CardRef, RemindCard } from '../../src/ui/RemindCard';
import { toast } from '../../src/ui/Toast';
import { inr } from '../../src/ui/format';

export default function Person() {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets(); const p = useLocalSearchParams<{ id: string; remind?: string }>();
  const { people, ledger, settings, removePerson } = useStore();
  const person = people.find(x => x.id === p.id);
  const card = useRef<CardRef>(null);
  const [dlg, setDlg] = useState<null | 'receive' | 'remind' | 'due'>(p.remind ? 'remind' : null);
  const [tone, setTone] = useState<Tone>('Friendly'), [off, setOff] = useState<string[]>([]);
  if (!person) return <Screen header={<Txt v="title" style={{ fontSize: 26 }}>Person</Txt>}><Txt v="caption" color="muted">This person could not be found.</Txt></Screen>;
  const bal = personBalance(ledger, person.id), owes = bal > 0, owe = bal < 0, abs = Math.abs(bal);
  const rows = dueRows(ledger, person.id), openDues = rows.filter(r => !r.done), paidDues = rows.filter(r => r.done);
  const entries = ledger.filter(e => e.personId === person.id && e.kind !== 'due' && !e.applyTo).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const items = owedItems(ledger, person.id), days = oldestOwedDays(ledger, person.id, TODAY);
  const whole = new Map(rows.map(r => [r.due.id, r.due.amount]));
  const ticked = items.filter(e => !off.includes(e.id)), allTicked = ticked.length === items.length;
  const remindItems = ticked.map(e => ({ label: e.label, amount: e.amount, date: e.date, of: whole.get(e.id) && whole.get(e.id)! > e.amount ? whole.get(e.id) : undefined }));
  const remindTotal = allTicked ? bal : ticked.reduce((s, e) => s + e.amount, 0);
  const msg = remindMessage({ name: person.name, balance: remindTotal, items: remindItems, days, tone, upi: settings.upiId });
  const preview = remindMessage({ name: person.name, balance: remindTotal, items: remindItems, days, tone });
  const shareImage = async () => {
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      if (Platform.OS === 'web') { const a = document.createElement('a'); a.href = uri; a.download = `reminder-${person.name}.png`; a.click(); setDlg(null); return; }
      setDlg(null);
      // Loaded only on a phone: the package needs native code and would crash the web build at startup.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const RNShare = (require('react-native-share') as typeof import('react-native-share')).default;
      await RNShare.open({ url: uri, type: 'image/png', message: upiCaption(settings.upiId, remindTotal, person.name), title: `Remind ${person.name}`, failOnCancel: false });
    } catch { toast('Could not create the image'); }
  };
  const dueRow = (r: ReturnType<typeof dueRows>[number], i: number, n: number) => {
    const mine = r.due.amount > 0, c = r.done ? t.muted : mine ? t.accent : t.warn, total = Math.abs(r.due.amount);
    return (
      <Pressable key={r.due.id} onPress={() => router.push({ pathname: '/due/[id]', params: { id: r.due.id } })} accessibilityRole="button" accessibilityLabel={r.due.label}
        style={({ pressed }) => ({ paddingVertical: 13, gap: 7, borderBottomWidth: i === n - 1 ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt v="h" numberOfLines={1} style={{ color: r.done ? t.muted : t.text }}>{r.due.label}</Txt>
            <Txt v="caption" color="muted" numberOfLines={1}>{fdate(r.due.date)}{r.done ? ` · ${inr(total)} paid` : mine ? '' : ' · you owe'}</Txt>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Amt value={r.done ? total : r.left} v="h" color={r.done ? 'muted' : mine ? 'accent' : 'warn'} />
            <Txt v="caption" color="muted" style={{ fontSize: 11 }}>{r.done ? 'paid' : r.paid ? 'left' : mine ? 'owes you' : 'you owe'}</Txt>
          </View>
        </View>
        {!r.done && r.paid > 0 && (
          <View style={{ gap: 4 }}>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: t.surface2, overflow: 'hidden' }}><View style={{ height: 5, width: `${Math.round((r.paid / total) * 100)}%`, backgroundColor: c }} /></View>
            <Txt v="caption" color="muted" style={{ fontSize: 11.5 }}>{inr(r.paid)} of {inr(total)} {mine ? 'received' : 'paid'}</Txt>
          </View>
        )}
      </Pressable>
    );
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
          {owes && <Txt v="caption" color="heroFg" style={{ opacity: 0.65 }}>{items.length} open, oldest {days} day{days === 1 ? '' : 's'}</Txt>}
        </Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
          <Txt v="h">Open dues</Txt>
          <Pressable onPress={() => setDlg('due')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add due" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add due</Txt></Pressable>
        </View>
        {openDues.length ? <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>{openDues.map((r, i) => dueRow(r, i, openDues.length))}</Card> : <Txt v="caption" color="muted">No open dues.</Txt>}
        {paidDues.length > 0 && (<><Txt v="h" style={{ marginTop: 6 }}>Paid</Txt><Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>{paidDues.map((r, i) => dueRow(r, i, paidDues.length))}</Card></>)}
        {entries.length > 0 && <Txt v="h" style={{ marginTop: 6 }}>History</Txt>}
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
        ) : null}
        {!bal && (
          <Pressable onPress={() => { removePerson(person.id); router.back(); }} accessibilityRole="button" accessibilityLabel="Remove person" hitSlop={10} style={{ alignSelf: 'center', paddingVertical: 12 }}><Txt v="semi" color="danger">Remove {person.name}</Txt></Pressable>
        )}
      </Screen>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 + insets.bottom, borderTopWidth: 1, borderTopColor: t.line }}>
        {bal ? <View style={{ flexDirection: 'row', gap: 10 }}>{owes && <View style={{ flex: 1 }}><Button label="Remind" variant="secondary" onPress={() => { setOff([]); setDlg('remind'); }} /></View>}<View style={{ flex: 1 }}><Button label={owes ? 'Receive payment' : 'Pay'} onPress={() => setDlg('receive')} /></View></View> : <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 14 }}>You&apos;re all settled with {person.name}.</Txt>}
      </View>

      <ReceivePopup visible={dlg === 'receive'} onClose={() => setDlg(null)} personId={person.id} />
      <AddDuePopup visible={dlg === 'due'} onClose={() => setDlg(null)} personId={person.id} />

      {dlg === 'remind' && <View pointerEvents="none" style={{ position: 'absolute', left: -2000, top: 0, width: 360 }}><RemindCard cardRef={card} name={person.name} balance={remindTotal} items={remindItems} days={days} tone={tone} upi={settings.upiId} /></View>}
      <Popup visible={dlg === 'remind'} onClose={() => setDlg(null)} title="Remind">
        <Txt v="label" color="muted" style={{ marginBottom: 6 }}>Include</Txt>
        <View style={{ marginBottom: 12 }}>{items.map(e => { const on = !off.includes(e.id); return (
          <Pressable key={e.id} onPress={() => setOff(o => (on ? [...o, e.id] : o.filter(x => x !== e.id)))} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 }}>
            <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={14} color={t.onAccent} />}</View>
            <Txt v="body" numberOfLines={1} style={{ flex: 1 }}>{e.label}</Txt><Txt v="semi">{inr(e.amount)}</Txt>
          </Pressable>); })}</View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>{TONES.map(x => <Chip key={x} label={x} on={tone === x} onPress={() => setTone(x)} />)}</View>
        <View style={{ backgroundColor: t.surface2, borderRadius: 14, padding: 14 }}><Txt style={{ fontSize: 14, lineHeight: 20 }}>{preview}</Txt></View>
        {!settings.upiId?.trim() && <Txt v="caption" color="muted" style={{ marginTop: 10 }}>Add your UPI ID in Settings to include it in the image.</Txt>}
        <View style={{ gap: 10, paddingTop: 16, paddingBottom: 8 }}>
          <Button label={`Share ${inr(remindTotal)} on WhatsApp`} disabled={!ticked.length} onPress={shareImage} />
          <Button label="Copy text" variant="secondary" onPress={async () => { await Clipboard.setStringAsync(msg); setDlg(null); toast('Message copied'); }} />
        </View>
      </Popup>
    </View>
  );
}
