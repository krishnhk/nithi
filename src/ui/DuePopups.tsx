import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { TODAY } from '../domain/clock';
import { dueRows, personBalance } from '../domain/people';
import { Popup } from './Popup';
import { Txt } from './Txt';
import { Button } from './Button';
import { AmountInput } from './AmountInput';
import { noOutline } from './TextField';
import { toast } from './Toast';
import { inr } from './format';

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const t = useTheme();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ height: 34, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accentSoft : t.surface, justifyContent: 'center' }}><Txt v="label" color={on ? 'accent' : 'text'} style={{ fontFamily: t.font.semi }}>{label}</Txt></Pressable>;
}
const field = (t: ReturnType<typeof useTheme>) => ({ fontFamily: t.font.medium, fontSize: 16, color: t.text, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 14, height: 48, ...noOutline });
const validDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

/** Add (or edit) a manual due. Without a personId it first asks who. A due never touches accounts or reports. */
export function AddDuePopup({ visible, onClose, personId, editId }: { visible: boolean; onClose: () => void; personId?: string; editId?: string }) {
  const t = useTheme(); const { people, ledger, addPerson, addDue, editDue } = useStore();
  const editing = editId ? ledger.find(e => e.id === editId) : undefined;
  const [who, setWho] = useState(''), [newName, setNewName] = useState(''), [dir, setDir] = useState<'owes' | 'owe'>('owes'), [label, setLabel] = useState(''), [amt, setAmt] = useState(''), [date, setDate] = useState(TODAY), [seed, setSeed] = useState('');
  const key = visible ? (editId ?? 'new') : '';
  if (key !== seed) { setSeed(key); if (visible) { setWho(personId ?? ''); setNewName(''); setDir(editing && editing.amount < 0 ? 'owe' : 'owes'); setLabel(editing?.label ?? ''); setAmt(editing ? String(Math.abs(editing.amount)) : ''); setDate(editing?.date ?? TODAY); } }
  const pid = personId ?? who, person = people.find(p => p.id === pid), n = Math.floor(Number(amt) || 0);
  const needPerson = !personId && !pid && !newName.trim();
  const ok = n > 0 && label.trim().length > 0 && validDate(date) && !needPerson;
  const save = (another: boolean) => {
    const id = pid || addPerson(newName), name = people.find(p => p.id === id)?.name ?? newName.trim();
    if (editId) editDue(editId, { amount: n, label, date }); else addDue({ personId: id, amount: dir === 'owes' ? n : -n, label, date });
    if (another && !editId) { setLabel(''); setAmt(''); setWho(id); toast(`Added. ${name} — add another`); } else { onClose(); toast(editId ? 'Due updated' : 'Due added'); }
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
      <View style={{ marginTop: 12 }}><AmountInput label="Amount" value={amt} onChange={v => setAmt(v.split('.')[0])} /></View>
      <TextInput value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={t.muted} accessibilityLabel="Date" maxLength={10} style={{ ...field(t), marginTop: 12 }} />
      {!editId && <Txt v="caption" color="muted" style={{ marginTop: 10 }}>Added by you. Not counted in your accounts or reports.</Txt>}
      <View style={{ gap: 10, paddingTop: 14, paddingBottom: 8 }}>
        <Button label={editId ? 'Save' : 'Add due'} disabled={!ok} onPress={() => save(false)} />
        {!editId && <Button label="Add another" variant="secondary" disabled={!ok} onPress={() => save(true)} />}
      </View>
    </Popup>
  );
}

/** Record money received (or paid) against a person's dues: oldest first, or picked per due. */
export function ReceivePopup({ visible, onClose, personId }: { visible: boolean; onClose: () => void; personId: string }) {
  const t = useTheme(); const { people, ledger, accounts, settings, receivePayment } = useStore();
  const person = people.find(p => p.id === personId), bal = personBalance(ledger, personId), got = bal > 0, abs = Math.abs(bal);
  const open = dueRows(ledger, personId).filter(r => !r.done && (r.due.amount > 0) === got);
  const active = accounts.filter(a => !a.archived);
  const [amt, setAmt] = useState(''), [mode, setMode] = useState<'oldest' | 'pick'>('oldest'), [acct, setAcct] = useState<string | null>(null), [alloc, setAlloc] = useState<Record<string, string>>({}), [date, setDate] = useState(TODAY), [seed, setSeed] = useState(false);
  if (visible !== seed) { setSeed(visible); if (visible) { setAmt(String(abs)); setMode('oldest'); setAcct(null); setAlloc({}); setDate(TODAY); } }
  const n = Math.floor(Number(amt) || 0), pick = acct ?? (active.find(a => a.id === settings.defaultAccountId) ?? active[0])?.id ?? '';
  const num = (id: string) => Math.floor(Number(alloc[id]) || 0), picked = open.reduce((s, r) => s + num(r.due.id), 0);
  const over = open.some(r => num(r.due.id) > r.left), tooMuch = n > abs;
  const modeOk = mode === 'oldest' || (picked === n && !over);
  const before = (i: number) => open.slice(0, i).reduce((s, r) => s + r.left, 0);
  const plan = open.map((r, i) => ({ r, x: mode === 'oldest' ? Math.max(0, Math.min(r.left, n - before(i))) : num(r.due.id) })).filter(p => p.x > 0);
  const verb = got ? 'received' : 'paid';
  const ok = n > 0 && !tooMuch && modeOk && validDate(date);
  const record = () => {
    receivePayment({ personId, amount: n, accountId: pick && acct !== '' ? pick : '', date, allocations: mode === 'pick' ? open.map(r => ({ dueId: r.due.id, amount: num(r.due.id) })) : undefined });
    onClose(); const left = abs - n; toast(left === 0 ? `${person?.name} is all settled` : got ? `${person?.name} still owes you ${inr(left)}` : `You still owe ${person?.name} ${inr(left)}`);
  };
  return (
    <Popup visible={visible} onClose={onClose} title={got ? 'Receive payment' : 'Pay'}>
      <Txt v="caption" color="muted" style={{ fontSize: 14, marginBottom: 12 }}>{got ? `${person?.name} owes you ${inr(abs)}` : `You owe ${person?.name} ${inr(abs)}`}</Txt>
      <AmountInput label="Amount" value={amt} onChange={v => setAmt(v.split('.')[0])} error={tooMuch ? `Maximum ${inr(abs)}` : undefined} />
      {open.length > 0 && (
        <>
          <Txt v="label" color="muted" style={{ marginTop: 16, marginBottom: 8 }}>Apply to</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Oldest first" on={mode === 'oldest'} onPress={() => setMode('oldest')} /><Chip label="Choose due" on={mode === 'pick'} onPress={() => setMode('pick')} /></View>
          {mode === 'pick' && (
            <View style={{ marginTop: 10, gap: 8 }}>
              {open.map(r => (
                <View key={r.due.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1 }}><Txt v="semi" numberOfLines={1}>{r.due.label}</Txt><Txt v="caption" color="muted">{inr(r.left)} left</Txt></View>
                  <TextInput value={alloc[r.due.id] ?? ''} onChangeText={v => setAlloc(a => ({ ...a, [r.due.id]: v.replace(/\D/g, '') }))} keyboardType="number-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel={`Amount for ${r.due.label}`} style={{ ...field(t), width: 96, height: 42, textAlign: 'right' }} />
                </View>
              ))}
              <Txt v="caption" style={{ color: picked === n && !over ? t.muted : t.danger }}>{over ? 'One amount is more than that due has left' : `Picked ${inr(picked)} of ${inr(n)}`}</Txt>
            </View>
          )}
        </>
      )}
      <Txt v="label" color="muted" style={{ marginTop: 16, marginBottom: 8 }}>{got ? 'Money went into' : 'Paid from'}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{active.map(a => <Chip key={a.id} label={a.name} on={acct !== '' && pick === a.id} onPress={() => setAcct(a.id)} />)}<Chip label="Not in an account" on={acct === ''} onPress={() => setAcct('')} /></View>
      <TextInput value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={t.muted} accessibilityLabel="Date" maxLength={10} style={{ ...field(t), marginTop: 12 }} />
      {plan.length > 0 && n > 0 && (
        <View style={{ marginTop: 14, backgroundColor: t.surface2, borderRadius: 14, padding: 12, gap: 4 }}>
          {plan.map(({ r, x }) => <Txt key={r.due.id} v="caption" numberOfLines={1}>{r.due.label}: {x >= r.left ? 'paid in full' : `${inr(r.left - x)} left`}</Txt>)}
        </View>
      )}
      <View style={{ paddingTop: 16, paddingBottom: 8 }}><Button label={tooMuch ? `Maximum is ${inr(abs)}` : `Record ${inr(n)} ${verb}`} disabled={!ok} onPress={record} /></View>
    </Popup>
  );
}
