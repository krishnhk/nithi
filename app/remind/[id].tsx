import { useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { fdate } from '../../src/domain/dates';
import { dueRows, owedItems, personBalance } from '../../src/domain/people';
import { remindMessage, upiCaption } from '../../src/lib/remind';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Icon } from '../../src/ui/Icon';
import { Button } from '../../src/ui/Button';
import { CardRef, RemindCard } from '../../src/ui/RemindCard';
import { toast } from '../../src/ui/Toast';
import { inr } from '../../src/ui/format';

/** Remind a friend: pick what to include, then share the image on WhatsApp or copy the text. */
export default function Remind() {
  const t = useTheme(); const insets = useSafeAreaInsets(); const { id } = useLocalSearchParams<{ id: string }>();
  const { people, ledger, settings } = useStore();
  const card = useRef<CardRef>(null);
  const [off, setOff] = useState<string[]>([]);
  const person = people.find(x => x.id === id);
  if (!person) return <Screen header={<Txt v="title" style={{ fontSize: 26 }}>Remind</Txt>}><Txt v="caption" color="muted">This person could not be found.</Txt></Screen>;
  const bal = personBalance(ledger, person.id), items = owedItems(ledger, person.id);
  const whole = new Map(dueRows(ledger, person.id).map(r => [r.due.id, Math.abs(r.due.amount)]));
  const ticked = items.filter(e => !off.includes(e.id)), allTicked = ticked.length === items.length;
  const list = ticked.map(e => ({ label: e.label, amount: e.amount, date: e.date, of: (whole.get(e.id) ?? 0) > e.amount ? whole.get(e.id) : undefined }));
  const total = allTicked ? bal : ticked.reduce((s, e) => s + e.amount, 0);
  const msg = remindMessage({ name: person.name, balance: total, items: list, upi: settings.upiId });
  const preview = remindMessage({ name: person.name, balance: total, items: list });
  const shareImage = async () => {
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      if (Platform.OS === 'web') { const a = document.createElement('a'); a.href = uri; a.download = `reminder-${person.name}.png`; a.click(); return; }
      // Loaded only on a phone: the package needs native code and would crash the web build at startup.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const RNShare = (require('react-native-share') as typeof import('react-native-share')).default;
      await RNShare.open({ url: uri, type: 'image/png', message: upiCaption(settings.upiId, total, person.name), title: `Remind ${person.name}`, failOnCancel: false });
    } catch { toast('Could not create the image'); }
  };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen rule header={<Txt v="title" numberOfLines={1} style={{ fontSize: 26, letterSpacing: -0.8 }}>Remind {person.name}</Txt>}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt v="h">What to include</Txt>
          <Pressable onPress={() => setOff(allTicked ? items.map(e => e.id) : [])} hitSlop={10} accessibilityRole="button"><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>{allTicked ? 'Clear all' : 'Select all'}</Txt></Pressable>
        </View>
        {items.length ? (
          <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
            {items.map((e, i) => {
              const on = !off.includes(e.id), o = whole.get(e.id);
              return (
                <Pressable key={e.id} onPress={() => setOff(x => (on ? [...x, e.id] : x.filter(y => y !== e.id)))} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: i === items.length - 1 ? 0 : 1, borderBottomColor: t.line }}>
                  <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={14} color={t.onAccent} />}</View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt v="h" numberOfLines={1}>{e.label}</Txt>
                    <Txt v="caption" color="muted" numberOfLines={1}>{fdate(e.date)}{o && o > e.amount ? ` · ${inr(o - e.amount)} of ${inr(o)} received` : ''}</Txt>
                  </View>
                  <Txt v="h">{inr(e.amount)}</Txt>
                </Pressable>
              );
            })}
          </Card>
        ) : <Txt v="caption" color="muted">Nothing is pending with {person.name}.</Txt>}
        {ticked.length > 0 && (
          <>
            <Txt v="h" style={{ marginTop: 6 }}>Message</Txt>
            <View style={{ backgroundColor: t.surface2, borderRadius: 16, padding: 14 }}><Txt style={{ fontSize: 14, lineHeight: 21 }}>{preview}</Txt></View>
            {!settings.upiId?.trim() && <Txt v="caption" color="muted">Add your UPI ID in Settings to include a QR in the image.</Txt>}
          </>
        )}
      </Screen>
      <View style={{ position: 'absolute', left: -2000, top: 0, width: 360 }} pointerEvents="none"><RemindCard cardRef={card} name={person.name} balance={total} items={list} upi={settings.upiId} /></View>
      <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 + insets.bottom, borderTopWidth: 1, borderTopColor: t.line, flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button label="Copy text" variant="secondary" disabled={!ticked.length} onPress={async () => { await Clipboard.setStringAsync(msg); toast('Message copied'); }} /></View>
        <View style={{ flex: 1.4 }}><Button label="Share on WhatsApp" disabled={!ticked.length} onPress={shareImage} /></View>
      </View>
    </View>
  );
}
