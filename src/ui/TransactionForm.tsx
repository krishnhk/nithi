import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { accountStyle } from '../domain/accounts';
import { fdate, fmtTime, nowHHmm } from '../domain/dates';
import type { Txn, TxnType } from '../domain/types';
import { zodResolver } from '../lib/zodResolver';
import { rootOf } from '../domain/categories';
import { FormScreen } from './FormScreen';
import { Txt } from './Txt';
import { Card } from './Card';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { AmountInput } from './AmountInput';
import { CalendarPanel } from './CalendarPanel';
import { TimePanel } from './TimePanel';
import { AccountSheet, CategorySheet } from './Pickers';
import { Popup } from './Popup';
import { Segmented } from './Segmented';
import { inr } from './format';
import { noOutline } from './TextField';
import { SplitSection, SplitState, emptySplit, splitAmounts, splitValid } from './SplitSection';
import { toast } from './Toast';
import { allTags, cleanTags, normTag } from '../domain/tags';

const schema = z.object({
  type: z.enum(['income', 'expense', 'transfer']),
  amount: z.string().trim().min(1, 'Enter an amount.').refine(v => !isNaN(Number(v)) && Number(v) > 0, 'Enter an amount greater than zero.'),
  categoryId: z.string(),
  accountId: z.string(),
  toAccountId: z.string(),
  date: z.string().min(1, 'Choose a date.'),
  time: z.string().min(1, 'Enter a valid time.'),
  title: z.string(),
  note: z.string(),
  loan: z.string().optional(),
  fixed: z.boolean().optional(),
  person: z.string().optional(),
  tags: z.array(z.string()).optional(),
}).superRefine((v, ctx) => {
  if (v.loan && !v.person) ctx.addIssue({ code: 'custom', path: ['person'], message: 'Choose who.' });
  if (v.type !== 'transfer' && !v.loan && !v.fixed && !v.categoryId) ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'Choose a category.' });
  if (v.type === 'transfer') {
    if (!v.toAccountId) ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Choose the destination account.' });
    else if (v.toAccountId === v.accountId) ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Source and destination must be different accounts.' });
  }
});
export type TransactionFormValues = Values;
type Values = { type: TxnType; amount: string; categoryId: string; accountId: string; toAccountId: string; date: string; time: string; title: string; note: string; loan?: '' | 'lent' | 'borrowed'; person?: string; tags?: string[]; /** Editing a loan or repayment: no category and no type switch. */ fixed?: boolean };
type Kind = TxnType | 'lent' | 'borrowed';
const TABS: { key: Kind; label: string }[] = [{ key: 'expense', label: 'Expense' }, { key: 'income', label: 'Income' }, { key: 'transfer', label: 'Transfer' }, { key: 'lent', label: 'Lent' }, { key: 'borrowed', label: 'Borrowed' }];
type Open = 'date' | 'time' | null;
/** The tag popup shows at most this many search matches. */
const TAG_LIMIT = 12;
/** true: date and time open in a centered popup. false: they expand inline inside their card. */
const DATE_TIME_AS_POPUP = true;

/** One half of the date/time row. */
function PickCell({ label, value, icon, active, onPress }: { label: string; value: string; icon: string; active: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: active }}
      style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, paddingHorizontal: 14, backgroundColor: t.surface, borderWidth: 1, borderColor: active ? t.accent : t.line, borderRadius: t.r, ...t.lift, opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon as never} size={18} color={active ? t.accent : t.muted} />
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="caption" color="muted" style={{ fontSize: 12 }}>{label}</Txt>
        <Txt v="semi" color={active ? 'accent' : 'text'} numberOfLines={1}>{value}</Txt>
      </View>
    </Pressable>
  );
}

/** A row of the details card: icon badge, small label above the value, chevron. */
function DetailRow({ label, value, placeholder, icon, color, onPress, last }: { label: string; value?: string; placeholder?: string; icon?: string; color?: string; /** Leave out for a row that only shows a value. */ onPress?: () => void; last?: boolean }) {
  const t = useTheme(), c = color ?? t.muted;
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'text'} accessibilityLabel={label}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={(icon ?? 'tag') as never} size={18} color={c} /></View>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="caption" color="muted" style={{ fontSize: 12 }}>{label}</Txt>
        <Txt v="semi" color={value ? 'text' : 'muted'} numberOfLines={1}>{value || placeholder}</Txt>
      </View>
      {onPress ? <Icon name="chevron-right" size={16} color={t.muted} /> : null}
    </Pressable>
  );
}

/** Shared by New transaction and Edit transaction. */
export function TransactionForm({ mode, initial, onSubmit, onDelete, shared }: { mode: 'new' | 'edit'; initial: Values; shared?: Pick<Txn, 'id' | 'myShare' | 'paidBy' | 'loanWith' | 'settled'>; onSubmit: (t: Omit<Txn, 'id'>) => void; onDelete?: () => void }) {
  const t = useTheme(); const router = useRouter(); const edit = mode === 'edit';
  const { accounts, categories, lastAddedCategory, clearLastAddedCategory } = useStore();
  const { saveSplitExpense, saveLoan, people, ledger, addPerson } = useStore(); const [newName, setNewName] = useState(''), [adding, setAdding] = useState(false); const router2 = router;
  const [sp, setSp] = useState<SplitState>(emptySplit);
  const { control, handleSubmit, watch, setValue, setError, clearErrors, formState: { errors, isSubmitted, isDirty } } = useForm<Values>({ resolver: zodResolver<Values>(schema), defaultValues: initial });
  // After a failed submit, re-validate on every change so stale messages clear as soon as they are fixed.
  const set = (name: keyof Values, value: string) => setValue(name, value as never, { shouldValidate: isSubmitted, shouldDirty: true });
  const [sheet, setSheet] = useState<'category' | 'account' | 'to' | 'person' | 'tags' | 'date' | 'time' | 'delete' | null>(null);
  const [tagDraft, setTagDraft] = useState('');
  const [open, setOpen] = useState<Open>(null);
  const v = watch(); const transfer = v.type === 'transfer';
  const cat = categories.find(c => c.id === v.categoryId), catRoot = cat ? rootOf(categories, cat) : undefined, from = accounts.find(a => a.id === v.accountId), to = accounts.find(a => a.id === v.toAccountId);
  const fromStyle = from ? accountStyle(from.type) : undefined, toStyle = to ? accountStyle(to.type) : undefined;
  const loan = v.loan === 'lent' || v.loan === 'borrowed' ? v.loan : null, who = people.find(p => p.id === v.person)?.name;
  const tagged = !transfer && !loan && !shared?.loanWith, picked = cleanTags(v.tags);
  const setTags = (l: string[]) => setValue('tags', cleanTags(l), { shouldDirty: true });
  const toggleTag = (g: string) => setTags(picked.includes(g) ? picked.filter(x => x !== g) : [...picked, g]);
  const addTag = () => { const g = normTag(tagDraft); if (g) { setTags([...picked, g]); setTagDraft(''); } };
  const verb = loan ? (loan === 'lent' ? 'Save lent' : 'Save borrowed') : { income: 'Add income', expense: 'Add expense', transfer: 'Add transfer' }[v.type];
  const err = (m?: string) => (m ? <Txt v="caption" color="danger" style={{ paddingHorizontal: 4 }}>{m}</Txt> : null);

  const total = sp.on ? Math.round((Number(v.amount) || 0) * 100) / 100 : Number(v.amount) || 0;
  const friendPaid = (sp.on && !!sp.payer) || !!shared?.paidBy;
  const submit = handleSubmit(f => {
    if (!f.accountId && f.type !== 'transfer' && !friendPaid) { setError('accountId', { message: 'Choose an account.' }); return; }
    if (f.type === 'transfer' && !f.accountId) { setError('accountId', { message: 'Choose an account.' }); return; }
    if (loan && !edit) {
      const n = people.find(p => p.id === f.person);
      if (!n) return;
      saveLoan({ txn: { type: loan === 'lent' ? 'expense' : 'income', amount: Math.floor(Number(f.amount)), date: f.date, time: f.time, title: f.title.trim() || (loan === 'lent' ? `Lent to ${n.name}` : `Borrowed from ${n.name}`), categoryId: null, accountId: f.accountId, toAccountId: null, note: f.note.trim() }, personId: n.id });
      toast(loan === 'lent' ? `Saved. ${n.name} owes you ${inr(Math.floor(Number(f.amount)))}` : `Saved. You owe ${n.name} ${inr(Math.floor(Number(f.amount)))}`);
      router2.back(); return;
    }
    const base = { type: f.type, amount: Number(f.amount), date: f.date, time: f.time, accountId: f.accountId, toAccountId: f.type === 'transfer' ? f.toAccountId : null, categoryId: f.type === 'transfer' ? null : f.categoryId,
      title: f.title.trim() || (f.type === 'transfer' ? `${from?.name} → ${to?.name}` : cat?.name ?? ''), note: f.note.trim(), ...(tagged && cleanTags(f.tags).length ? { tags: cleanTags(f.tags) } : {}) } as const;
    if (f.type === 'expense' && sp.on && !edit && splitValid(sp, total)) {
      const amounts = splitAmounts(sp, total), others = sp.sel.map((id, i) => ({ personId: id, amount: amounts[i + 1] })), owed = others.reduce((a, o) => a + o.amount, 0);
      saveSplitExpense({ txn: { ...base, amount: total, accountId: sp.payer ? '' : f.accountId }, payerId: sp.payer, myShare: amounts[0], others });
      const who = people.find(p => p.id === sp.payer)?.name, n = others.filter(o => o.amount > 0).length;
      toast(sp.payer ? `Saved. You owe ${who} ${inr(amounts[0])}` : `Saved. ${n} ${n === 1 ? 'person owes' : 'people owe'} you ${inr(owed)}`);
      router2.replace('/people'); return;
    }
    onSubmit({ ...base, accountId: shared?.paidBy ? '' : f.accountId });
  });
  // A category created from the picker comes back selected.
  useEffect(() => {
    if (!lastAddedCategory) return;
    if (v.type !== 'transfer' && lastAddedCategory.kind === v.type) set('categoryId', lastAddedCategory.id);
    clearLastAddedCategory();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAddedCategory]);
  // If the selected category is removed in the Manage screen, clear the selection.
  useEffect(() => { if (v.categoryId && !v.fixed && !categories.some(c => c.id === v.categoryId)) set('categoryId', ''); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories]);
  const input = { fontFamily: t.font.medium, fontSize: 16, color: t.text, paddingVertical: 8, paddingHorizontal: 0, ...noOutline } as const;
  const divider = <View style={{ height: 1, backgroundColor: t.line }} />;
  const toggle = (k: Exclude<Open, null>) => (DATE_TIME_AS_POPUP ? setSheet(k) : setOpen(open === k ? null : k));
  const isOpen = (k: Exclude<Open, null>) => (DATE_TIME_AS_POPUP ? sheet === k : open === k);

  return (
    <FormScreen title={edit ? `Edit ${shared?.loanWith ? (shared.settled ? 'repayment' : v.type === 'expense' ? 'loan (lent)' : 'loan (borrowed)') : loan ? 'loan' : v.type}` : 'New transaction'} footer={edit && onDelete ? <View style={{ flexDirection: 'row', gap: 10 }}><Pressable onPress={() => setSheet('delete')} accessibilityRole="button" accessibilityLabel="Delete transaction" style={({ pressed }) => ({ width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: t.danger + '66', backgroundColor: t.danger + '14', opacity: pressed ? 0.7 : 1 })}><Icon name="trash-2" size={20} color={t.danger} /></Pressable><View style={{ flex: 1 }}><Button label={edit ? 'Save changes' : sp.on && v.type === 'expense' && sp.sel.length ? `Add and split with ${sp.sel.length === 1 ? people.find(p => p.id === sp.sel[0])?.name ?? '1 person' : `${sp.sel.length} people`}` : verb} disabled={(edit && !isDirty) || (v.type === 'expense' && !splitValid(sp, total))} onPress={submit} /></View></View> : <Button label={edit ? 'Save changes' : sp.on && v.type === 'expense' && sp.sel.length ? `Add and split with ${sp.sel.length === 1 ? people.find(p => p.id === sp.sel[0])?.name ?? '1 person' : `${sp.sel.length} people`}` : verb} disabled={(edit && !isDirty) || (v.type === 'expense' && !splitValid(sp, total))} onPress={submit} />}>
      {!edit && !shared?.loanWith && <Controller control={control} name="type" render={({ field }) => (
        <Segmented options={TABS} value={(loan ?? field.value) as Kind} onChange={k => {
          const quiet = (n: keyof Values, val: string) => setValue(n, val as never, { shouldValidate: false, shouldDirty: true });
          setOpen(null); quiet('categoryId', '');
          if (k === 'lent' || k === 'borrowed') { quiet('type', k === 'lent' ? 'expense' : 'income'); quiet('loan', k); setSp(emptySplit); }
          else { quiet('type', k); quiet('loan', ''); }
          clearErrors(); // a new tab starts clean: warnings from the last tab don't carry over
        }} />
      )} />}
      <Controller control={control} name="amount" render={({ field }) => <AmountInput hero label="Amount" value={field.value} onChange={field.onChange} error={errors.amount?.message} />} />

      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        {edit && shared?.loanWith && <DetailRow label={v.type === 'income' ? 'Received from' : shared.settled ? 'Paid to' : 'Lent to'} value={people.find(p => p.id === shared.loanWith)?.name} icon="users" />}
        {loan && <DetailRow label={loan === 'lent' ? 'Lent to' : 'Borrowed from'} value={who} placeholder="Choose" icon="users" onPress={() => { setOpen(null); setSheet('person'); }} />}
        {!transfer && !loan && !shared?.loanWith && <DetailRow label="Category" value={cat?.name} placeholder="Choose" icon={catRoot?.icon} color={catRoot?.color} onPress={() => { setOpen(null); setSheet('category'); }} last={friendPaid && v.type === 'expense'} />}
        {!(friendPaid && v.type === 'expense') && <DetailRow label={transfer ? 'From' : v.type === 'income' ? 'Received in' : 'Paid from'} value={from?.name} placeholder="Choose" icon={fromStyle?.icon ?? 'credit-card'} color={fromStyle?.color} onPress={() => { setOpen(null); setSheet('account'); }} last={!transfer} />}
        {transfer && <DetailRow label="To" value={to?.name} placeholder="Choose" icon={toStyle?.icon ?? 'credit-card'} color={toStyle?.color} onPress={() => { setOpen(null); setSheet('to'); }} last />}
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PickCell label="Date" value={fdate(v.date)} icon="calendar" active={isOpen('date')} onPress={() => toggle('date')} />
        <PickCell label="Time" value={fmtTime(v.time)} icon="clock" active={isOpen('time')} onPress={() => toggle('time')} />
      </View>
      {!DATE_TIME_AS_POPUP && open === 'date' && <Card style={{ paddingHorizontal: 16 }}><CalendarPanel value={v.date} onChange={d => { set('date', d); setOpen(null); }} /></Card>}
      {!DATE_TIME_AS_POPUP && open === 'time' && <Card style={{ paddingHorizontal: 16 }}><TimePanel value={v.time} onChange={tm => set('time', tm)} /></Card>}
      {tagged && (
        <View>
          <Pressable onPress={() => { setOpen(null); setSheet('tags'); }} accessibilityRole="button" accessibilityLabel={`Tags: ${picked.length ? picked.join(', ') : 'none'}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 4, opacity: pressed ? 0.6 : 1 })}>
            <Icon name="tag" size={18} color={t.muted} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt v="h">Tags</Txt>
              <Txt v="caption" color="muted" numberOfLines={1}>{picked.length ? picked.join(', ') : 'Add a tag'}</Txt>
            </View>
            {picked.length ? <View style={{ backgroundColor: t.accentSoft, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 }}><Txt v="semi" style={{ fontSize: 13, color: t.accent }}>{picked.length}</Txt></View> : null}
            <Icon name="chevron-right" size={18} color={t.muted} />
          </Pressable>
        </View>
      )}
      {loan && errors.person?.message ? err(errors.person.message) : null}
      {err(errors.title?.message ?? errors.categoryId?.message ?? errors.accountId?.message ?? errors.toAccountId?.message ?? errors.date?.message ?? errors.time?.message)}

      {edit && shared?.loanWith && <Txt v="caption" color="muted" style={{ paddingHorizontal: 4 }}>{shared.settled ? 'Repayments' : 'Loans'} don&apos;t count as income or expenses. Changing the amount or date also updates {people.find(p => p.id === shared.loanWith)?.name ?? 'your friend'}&apos;s balance.</Txt>}

      <View style={{ paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: t.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="message-square" size={18} color={t.muted} />
          <Controller control={control} name="title" render={({ field }) => (
            <TextInput value={field.value} onChangeText={field.onChange} placeholder="Add a note" placeholderTextColor={t.muted} accessibilityLabel="Description" style={[input, { minHeight: 46, flex: 1 }]} />
          )} />
        </View>
        {!!v.note && <>{divider}<Controller control={control} name="note" render={({ field }) => (
          <TextInput value={field.value} onChangeText={field.onChange} placeholder="Notes" placeholderTextColor={t.muted} accessibilityLabel="Notes" multiline style={[input, { minHeight: 56, textAlignVertical: 'top', paddingTop: 12 }]} />
        )} /></>}
      </View>

      {v.type === 'expense' && !loan && !edit && <View style={{ paddingHorizontal: 4, marginTop: 14 }}><SplitSection embedded value={sp} onChange={setSp} total={total} hasAccount={!!v.accountId} /></View>}

      {edit && shared?.myShare !== undefined && (() => {
        const nameOf = (id?: string) => people.find(p => p.id === id)?.name ?? 'Friend', mine = shared.myShare ?? 0, payer = shared.paidBy;
        const rows = [{ k: 'You', v: mine, note: payer ? `you owe ${nameOf(payer)}` : 'your share' }, ...(payer ? [] : ledger.filter(e => e.txId === shared.id).map(e => ({ k: nameOf(e.personId), v: e.amount, note: 'owes you' })))];
        return (
          <View style={{ paddingHorizontal: 4, marginTop: 14, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Txt v="h">Split with friends</Txt>
              <Txt v="caption" color="muted">Paid by {payer ? nameOf(payer) : 'you'}</Txt>
            </View>
            {rows.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 50 }}>
                <View><Txt v="semi">{r.k}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12 }}>{r.note}</Txt></View>
                <Txt v="semi">{inr(r.v)}</Txt>
              </View>
            ))}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 40, borderTopWidth: 1, borderTopColor: t.line }}>
              <Txt v="caption" color="muted">Total</Txt><Txt v="caption" color="muted">{inr(Number(v.amount) || 0)}</Txt>
            </View>
            <Txt v="caption" color="muted">Counts {inr(mine)} in your reports. To change the split, delete this and add it again.</Txt>
          </View>
        );
      })()}

      {edit && onDelete && (
        <Popup visible={sheet === 'delete'} onClose={() => setSheet(null)} title="Delete this transaction?">
          <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>It will be removed from your balances, budgets and reports. This can&apos;t be undone.</Txt>
          <View style={{ gap: 10, paddingBottom: 8 }}><Button label="Delete" variant="danger" onPress={() => { setSheet(null); onDelete(); }} /><Button label="Cancel" variant="secondary" onPress={() => setSheet(null)} /></View>
        </Popup>
      )}
      {DATE_TIME_AS_POPUP && <>
        <Popup visible={sheet === 'date'} onClose={() => setSheet(null)} title="Choose date"><CalendarPanel value={v.date} onChange={d => { set('date', d); setSheet(null); }} /></Popup>
        <Popup visible={sheet === 'time'} onClose={() => setSheet(null)} title="Choose time" action={<Pressable onPress={() => set('time', nowHHmm())} hitSlop={10} accessibilityRole="button" accessibilityLabel="Set to now" style={{ height: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: t.surface2, justifyContent: 'center' }}><Txt v="semi" style={{ fontSize: 13.5 }}>Now</Txt></Pressable>}><TimePanel value={v.time} onChange={tm => set('time', tm)} /><View style={{ paddingBottom: 8 }}><Button label="Done" onPress={() => setSheet(null)} /></View></Popup>
      </>}
      <Popup visible={sheet === 'person'} onClose={() => { setSheet(null); setAdding(false); }} title={loan === 'lent' ? 'Lent to' : 'Borrowed from'}
        action={adding ? undefined : <Pressable onPress={() => setAdding(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add person" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="plus" size={15} color={t.accent} /><Txt v="semi" color="accent" style={{ fontSize: 14 }}>Add person</Txt></Pressable>}>
        {people.length ? people.map((p, i) => (
          <Pressable key={p.id} onPress={() => { set('person', p.id); setSheet(null); }} accessibilityRole="button" accessibilityLabel={p.name}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
            <Avatar name={p.name} size={34} /><Txt v="semi" style={{ flex: 1 }} numberOfLines={1}>{p.name}</Txt>{v.person === p.id && <Icon name="check" size={18} color={t.accent} />}
          </Pressable>
        )) : null}
        {adding ? (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: people.length ? 8 : 4 }}>
            <TextInput value={newName} onChangeText={setNewName} placeholder="Name" placeholderTextColor={t.muted} accessibilityLabel="New person name" autoFocus returnKeyType="done"
              onSubmitEditing={() => { if (newName.trim()) { set('person', addPerson(newName)); setNewName(''); setAdding(false); setSheet(null); } }}
              style={{ flex: 1, minWidth: 0, fontFamily: t.font.medium, fontSize: 16, color: t.text, backgroundColor: t.surface2, borderRadius: 12, paddingHorizontal: 14, height: 46, ...noOutline }} />
            <Pressable onPress={() => { if (newName.trim()) { set('person', addPerson(newName)); setNewName(''); setAdding(false); setSheet(null); } }} disabled={!newName.trim()} accessibilityRole="button" accessibilityLabel="Save person"
              style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: newName.trim() ? t.accent : t.surface2 }}><Icon name="check" size={20} color={newName.trim() ? t.onAccent : t.muted} /></Pressable>
          </View>
        ) : null}
        <View style={{ height: 8 }} />
      </Popup>
      <Popup visible={sheet === 'tags'} onClose={() => { setSheet(null); setTagDraft(''); }} title="Tags"
        action={picked.length ? <Txt v="caption" color="muted" style={{ fontFamily: t.font.semi }}>{picked.length} selected</Txt> : undefined}>
        {(() => {
          const q = normTag(tagDraft), pool = allTags(useStore.getState().txns).filter(g => !picked.includes(g));
          const long = q.length >= 3, found = q ? pool.filter(g => g.includes(q)) : [], matches = found.slice(0, TAG_LIMIT), hidden = found.length - matches.length, canCreate = long && !picked.includes(q) && !pool.includes(q);
          const label = (x: string) => <Txt v="label" color="muted" style={{ fontFamily: t.font.semi, fontSize: 11.5, letterSpacing: 0.8, paddingBottom: 8 }}>{x}</Txt>;
          return (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: 14, backgroundColor: t.surface2, paddingHorizontal: 14, marginBottom: 16 }}>
                <Icon name="tag" size={16} color={t.muted} />
                <TextInput value={tagDraft} onChangeText={setTagDraft} placeholder="Search or add a tag" placeholderTextColor={t.muted} accessibilityLabel="Search or add a tag" maxLength={24} returnKeyType="done" onSubmitEditing={addTag}
                  style={[{ flex: 1, height: 46, color: t.text, fontFamily: t.font.body, fontSize: 15 }, noOutline]} />
              </View>
              {picked.length ? (
                <View style={{ paddingBottom: 16 }}>
                  {label('SELECTED')}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {picked.map(g => (
                      <Pressable key={g} onPress={() => toggleTag(g)} accessibilityRole="button" accessibilityLabel={`Remove tag ${g}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 11, paddingRight: 8, paddingVertical: 5, borderRadius: 999, backgroundColor: t.accent }}>
                        <Txt v="semi" style={{ fontSize: 12.5, color: '#FFFFFF' }}>{g}</Txt><Icon name="x" size={13} color="#FFFFFF" />
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
              {matches.length || canCreate ? (
                <View style={{ paddingBottom: 16 }}>
                  {matches.length ? label('MATCHING') : null}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {canCreate ? <Pressable onPress={addTag} accessibilityRole="button" accessibilityLabel={`Create tag ${q}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingLeft: 9, paddingRight: 11, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderStyle: 'dashed', borderColor: t.accent }}><Icon name="plus" size={13} color={t.accent} /><Txt v="semi" style={{ fontSize: 12.5, color: t.accent }}>Create “{q}”</Txt></Pressable> : null}
                    {matches.map(g => (
                      <Pressable key={g} onPress={() => { toggleTag(g); setTagDraft(''); }} accessibilityRole="button" accessibilityLabel={`Add tag ${g}`} style={{ paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: t.surface2 }}>
                        <Txt v="semi" style={{ fontSize: 12.5 }}>{g}</Txt>
                      </Pressable>
                    ))}
                  </View>
                  {hidden > 0 ? <Txt v="caption" color="muted" style={{ paddingTop: 8 }}>{`${hidden} more matches. Keep typing to narrow down.`}</Txt> : null}
                </View>
              ) : null}
              <View style={{ paddingBottom: 8 }}><Button label="Done" onPress={() => { addTag(); setSheet(null); }} /></View>
            </>
          );
        })()}
      </Popup>
      {!transfer && <CategorySheet visible={sheet === 'category'} onClose={() => setSheet(null)} kind={v.type === 'income' ? 'income' : 'expense'} selected={v.categoryId} onSelect={id => set('categoryId', id)}
        onManage={() => { setSheet(null); router.push({ pathname: '/category/manage', params: { kind: v.type === 'income' ? 'income' : 'expense' } }); }} />}
      <AccountSheet visible={sheet === 'account'} onClose={() => setSheet(null)} title={transfer ? 'From account' : 'Account'} selected={v.accountId} onSelect={id => set('accountId', id)} />
      <AccountSheet visible={sheet === 'to'} onClose={() => setSheet(null)} title="To account" selected={v.toAccountId} disabledId={v.accountId} onSelect={id => set('toAccountId', id)} />
    </FormScreen>
  );
}
