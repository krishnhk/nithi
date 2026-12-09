import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { TODAY } from '../domain/clock';
import { dueRows } from '../domain/people';
import { inr } from './format';
import { Popup } from './Popup';
import { Txt } from './Txt';
import { Button } from './Button';
import { AmountInput } from './AmountInput';
import { noOutline } from './TextField';
import { FormRow } from './FormRow';
import { CalendarPanel } from './CalendarPanel';
import { fdate } from '../domain/dates';
import { Card } from './Card';
import { toast } from './Toast';

export const dateField = (t: ReturnType<typeof useTheme>) => field(t);
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const t = useTheme();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ height: 34, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accentSoft : t.surface, justifyContent: 'center' }}><Txt v="label" color={on ? 'accent' : 'text'} style={{ fontFamily: t.font.semi }}>{label}</Txt></Pressable>;
}
const field = (t: ReturnType<typeof useTheme>) => ({ fontFamily: t.font.medium, fontSize: 16, color: t.text, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 14, height: 48, ...noOutline });
/** A date row that opens the calendar right under it. Dates after `max` (default today) are refused. */
export function DateRow({ value, onChange, max = TODAY }: { value: string; onChange: (d: string) => void; max?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
      <FormRow label="Date" value={value === TODAY ? `Today, ${fdate(value).slice(0, 6)}` : fdate(value)} active={open} onPress={() => setOpen(o => !o)} />
      {open && <CalendarPanel value={value} onChange={d => { if (d > max) { toast('Pick today or an earlier date'); return; } onChange(d); setOpen(false); }} />}
    </Card>
  );
}
/** A real calendar day written YYYY-MM-DD (so 2026-02-31 is refused). */
export const isDate = (d: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const t = new Date(`${d}T00:00:00Z`); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d; };

/** Add (or edit) a manual due. Without a personId it first asks who. A due never touches accounts or reports. */
export function AddDuePopup({ visible, onClose, personId, editId }: { visible: boolean; onClose: () => void; personId?: string; editId?: string }) {
  const t = useTheme(); const { people, ledger, addPerson, addDue, editDue } = useStore();
  const editing = editId ? ledger.find(e => e.id === editId) : undefined;
  const [who, setWho] = useState(''), [newName, setNewName] = useState(''), [dir, setDir] = useState<'owes' | 'owe'>('owes'), [label, setLabel] = useState(''), [amt, setAmt] = useState(''), [date, setDate] = useState(TODAY), [seed, setSeed] = useState('');
  const key = visible ? (editId ?? 'new') : '';
  if (key !== seed) { setSeed(key); if (visible) { setWho(personId ?? ''); setNewName(''); setDir(editing && editing.amount < 0 ? 'owe' : 'owes'); setLabel(editing?.label ?? ''); setAmt(editing ? String(Math.abs(editing.amount)) : ''); setDate(editing?.date ?? TODAY); } }
  const pid = personId ?? who, person = people.find(p => p.id === pid), n = Math.floor(Number(amt) || 0);
  const needPerson = !personId && !pid && !newName.trim();
  const paid = editing ? dueRows(ledger, editing.personId).find(r => r.due.id === editing.id)?.paid ?? 0 : 0, belowPaid = !!editId && n < paid;
  const ok = n > 0 && !belowPaid && label.trim().length > 0 && isDate(date) && !needPerson;
  const save = () => {
    const id = pid || addPerson(newName);
    if (editId) editDue(editId, { amount: n, label, date }); else addDue({ personId: id, amount: dir === 'owes' ? n : -n, label, date });
    onClose(); toast(editId ? 'Due updated' : 'Due added');
  };
  const name = person?.name ?? (newName.trim() || 'them');
  return (
    <Popup visible={visible} onClose={onClose} title={editId ? 'Edit due' : 'Add due'}>
      {!personId && !editId && (
        <>
          <Txt v="label" color="muted" style={{ marginTop: 8, marginBottom: 8 }}>Who?</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{people.map(p => <Chip key={p.id} label={p.name} on={who === p.id} onPress={() => { setWho(p.id); setNewName(''); }} />)}</View>
          <TextInput value={newName} onChangeText={v => { setNewName(v); setWho(''); }} placeholder={people.length ? 'Or a new name' : 'Name'} placeholderTextColor={t.muted} accessibilityLabel="New person name" style={{ ...field(t), marginTop: 10 }} />
        </>
      )}
      {!editId && <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}><Chip label={`${name} owes me`} on={dir === 'owes'} onPress={() => setDir('owes')} /><Chip label={`I owe ${name}`} on={dir === 'owe'} onPress={() => setDir('owe')} /></View>}
      <TextInput value={label} onChangeText={setLabel} placeholder="What for? e.g. Rent share" placeholderTextColor={t.muted} accessibilityLabel="What for" style={{ ...field(t), marginTop: 14 }} />
      <View style={{ marginTop: 12 }}><AmountInput label="Amount" value={amt} onChange={v => setAmt(v.split('.')[0])} error={belowPaid ? `Already paid ${inr(paid)}, so it can't be less` : undefined} /></View>
      <View style={{ marginTop: 12 }}><DateRow value={date} onChange={setDate} /></View>
      {!editId && <Txt v="caption" color="muted" style={{ marginTop: 10 }}>Added by you. Not counted in your accounts or reports.</Txt>}
      <View style={{ gap: 10, paddingTop: 14, paddingBottom: 8 }}>
        <Button label={editId ? 'Save' : 'Add due'} disabled={!ok} onPress={save} />
      </View>
    </Popup>
  );
}
