import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { fdate } from '../../src/domain/dates';
import { dueRows } from '../../src/domain/people';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Button } from '../../src/ui/Button';
import { Popup } from '../../src/ui/Popup';
import { AddDuePopup } from '../../src/ui/DuePopups';
import { toast } from '../../src/ui/Toast';
import { inr } from '../../src/ui/format';

/** One due: how much is paid, every payment (each can be undone), and edit / delete. */
export default function Due() {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets(); const { id } = useLocalSearchParams<{ id: string }>();
  const { people, ledger, accounts, closeDue, undoPayment, deleteDue } = useStore();
  const [dlg, setDlg] = useState<null | 'edit' | 'delete'>(null);
  const entry = ledger.find(e => e.id === id && e.kind === 'due');
  if (!entry) return <Screen header={<Txt v="title" style={{ fontSize: 26 }}>Due</Txt>}><Txt v="caption" color="muted">This due could not be found.</Txt></Screen>;
  const r = dueRows(ledger, entry.personId).find(x => x.due.id === id)!, person = people.find(p => p.id === entry.personId), mine = entry.amount > 0, total = Math.abs(entry.amount);
  const fromBook = !!entry.txId;
  const markPaid = () => { closeDue(entry.id, TODAY); toast('Marked as paid'); };
  const del = () => { deleteDue(entry.id); setDlg(null); router.back(); };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen rule header={<Txt v="title" numberOfLines={1} style={{ fontSize: 26, letterSpacing: -0.8 }}>{entry.label}</Txt>}>
        <Card hero style={{ gap: 8, paddingVertical: 20 }}>
          <Txt v="label" color="heroFg" style={{ opacity: 0.75, fontSize: 14 }}>{r.done ? 'Paid in full' : mine ? `${person?.name} still owes you` : `You still owe ${person?.name}`}</Txt>
          <Amt value={r.done ? total : r.left} v="display" color="heroFg" style={{ fontSize: 40, letterSpacing: -1.2 }} />
          <Txt v="caption" color="heroFg" style={{ opacity: 0.65 }}>{inr(r.paid)} of {inr(total)} {mine ? 'received' : 'paid'} · {fdate(entry.date)}</Txt>
        </Card>
        <Txt v="h" style={{ marginTop: 6 }}>Payments</Txt>
        {r.payments.length ? (
          <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
            {r.payments.map((e, i) => (
              <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: i === r.payments.length - 1 ? 0 : 1, borderBottomColor: t.line }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt v="h">{inr(Math.abs(e.amount))}{e.label === 'Netted' ? ' netted' : ''}</Txt>
                  <Txt v="caption" color="muted" numberOfLines={1}>{fdate(e.date)} · {e.label === 'Netted' ? 'Netted against what you owe each other' : e.accountId ? accounts.find(a => a.id === e.accountId)?.name ?? 'Account' : 'Not in an account'}</Txt>
                </View>
                {(e.label !== 'Netted' || e.group) && <Pressable onPress={() => { undoPayment(e.id); toast(e.group ? 'Payment undone, with everything it settled' : 'Payment undone'); }} hitSlop={8} accessibilityRole="button" accessibilityLabel="Undo payment"><Txt v="semi" color="danger">Undo</Txt></Pressable>}
              </View>
            ))}
          </Card>
        ) : <Txt v="caption" color="muted">No payments yet.</Txt>}
        <Txt v="caption" color="muted">{fromBook ? 'Created from a split expense, so it can be paid but not edited.' : 'Added by you. Not counted in your accounts or reports.'}</Txt>
        {!fromBook && (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 28, paddingVertical: 6 }}>
            <Pressable onPress={() => setDlg('edit')} hitSlop={10} accessibilityRole="button"><Txt v="semi" color="accent">Edit</Txt></Pressable>
            <Pressable onPress={() => (r.payments.length ? setDlg('delete') : del())} hitSlop={10} accessibilityRole="button"><Txt v="semi" color="danger">Delete</Txt></Pressable>
          </View>
        )}
      </Screen>
      {!r.done && (
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 + insets.bottom, borderTopWidth: 1, borderTopColor: t.line, gap: 6 }}>
          <Button label={mine ? `Receive for this due` : `Pay this due`} onPress={() => router.push({ pathname: '/receive/[id]', params: { id: entry.personId, due: entry.id } })} />
          <Pressable onPress={markPaid} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'center', paddingVertical: 8 }}><Txt v="semi" color="muted">Mark as paid, no money moved</Txt></Pressable>
        </View>
      )}
      <AddDuePopup visible={dlg === 'edit'} onClose={() => setDlg(null)} personId={entry.personId} editId={entry.id} />
      <Popup visible={dlg === 'delete'} onClose={() => setDlg(null)} title="Delete this due?">
        <Txt v="caption" color="muted" style={{ fontSize: 14, marginBottom: 12 }}>It has {r.payments.length} payment{r.payments.length === 1 ? '' : 's'}. Deleting the due removes them too.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}><Button label="Delete" variant="danger" onPress={del} /><Button label="Cancel" variant="secondary" onPress={() => setDlg(null)} /></View>
      </Popup>
    </View>
  );
}
