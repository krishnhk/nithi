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
import { FormRow } from './FormRow';
import { CalendarPanel } from './CalendarPanel';
import { TimePanel } from './TimePanel';
import { AccountSheet, CategorySheet } from './Pickers';
import { Popup } from './Popup';
import { Segmented } from './Segmented';
import { inr } from './format';
import { noOutline } from './TextField';
import { SplitSection, SplitState, emptySplit, splitAmounts, splitValid } from './SplitSection';
import { toast } from './Toast';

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
}).superRefine((v, ctx) => {
  if (v.loan && !v.person) ctx.addIssue({ code: 'custom', path: ['person'], message: 'Choose who.' });
  if (v.type !== 'transfer' && !v.loan && !v.fixed && !v.categoryId) ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'Choose a category.' });
  if (v.type === 'transfer') {
    if (!v.toAccountId) ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Choose the destination account.' });
    else if (v.toAccountId === v.accountId) ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Source and destination must be different accounts.' });
  }
});
export type TransactionFormValues = Values;
type Values = { type: TxnType; amount: string; categoryId: string; accountId: string; toAccountId: string; date: string; time: string; title: string; note: string; loan?: '' | 'lent' | 'borrowed'; person?: string; /** Editing a loan or repayment: no category and no type switch. */ fixed?: boolean };
type Kind = TxnType | 'lent' | 'borrowed';
const TABS: { key: Kind; label: string }[] = [{ key: 'expense', label: 'Expense' }, { key: 'income', label: 'Income' }, { key: 'transfer', label: 'Transfer' }, { key: 'lent', label: 'Lent' }, { key: 'borrowed', label: 'Borrowed' }];
type Open = 'date' | 'time' | null;
/** true: date and time open in a centered popup. false: they expand inline inside their card. */
const DATE_TIME_AS_POPUP = true;

/** One half of the date/time row. */
function PickCell({ label, value, active, onPress }: { label: string; value: string; active: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: active }} style={({ pressed }) => ({ flex: 1, paddingVertical: 13, gap: 5, opacity: pressed ? 0.6 : 1 })}>
      <Txt v="label" color="muted">{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 6 }}>
        <Txt v="semi" color={active ? 'accent' : 'text'} numberOfLines={1} style={{ flexShrink: 1 }}>{value}</Txt>
        <Icon name={active ? 'chevron-up' : 'chevron-down'} size={17} color={active ? t.accent : t.muted} />
      </View>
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
  const [sheet, setSheet] = useState<'category' | 'account' | 'to' | 'person' | 'date' | 'time' | 'delete' | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const v = watch(); const transfer = v.type === 'transfer';
  const cat = categories.find(c => c.id === v.categoryId), catRoot = cat ? rootOf(categories, cat) : undefined, from = accounts.find(a => a.id === v.accountId), to = accounts.find(a => a.id === v.toAccountId);
  const fromStyle = from ? accountStyle(from.type) : undefined, toStyle = to ? accountStyle(to.type) : undefined;
  const loan = v.loan === 'lent' || v.loan === 'borrowed' ? v.loan : null, who = people.find(p => p.id === v.person)?.name;
  const verb = loan ? (loan === 'lent' ? 'Save lent' : 'Save borrowed') : { income: 'Add income', expense: 'Add expense', transfer: 'Add transfer' }[v.type];
  const err = (m?: string) => (m ? <Txt v="caption" color="danger" style={{ paddingHorizontal: 4 }}>{m}</Txt> : null);

  const total = sp.on ? Math.round(Number(v.amount) || 0) : Number(v.amount) || 0;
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
      title: f.title.trim() || (f.type === 'transfer' ? `${from?.name} → ${to?.name}` : cat?.name ?? ''), note: f.note.trim() } as const;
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
    <FormScreen title={edit ? 'Edit transaction' : 'New transaction'} footer={edit && onDelete ? <View style={{ flexDirection: 'row', gap: 10 }}><Pressable onPress={() => setSheet('delete')} accessibilityRole="button" accessibilityLabel="Delete transaction" style={({ pressed }) => ({ width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: t.danger + '66', backgroundColor: t.danger + '14', opacity: pressed ? 0.7 : 1 })}><Icon name="trash-2" size={20} color={t.danger} /></Pressable><View style={{ flex: 1 }}><Button label={edit ? 'Save changes' : sp.on && v.type === 'expense' && sp.sel.length ? `Add and split with ${sp.sel.length === 1 ? people.find(p => p.id === sp.sel[0])?.name ?? '1 person' : `${sp.sel.length} people`}` : verb} disabled={(edit && !isDirty) || (v.type === 'expense' && !splitValid(sp, total))} onPress={submit} /></View></View> : <Button label={edit ? 'Save changes' : sp.on && v.type === 'expense' && sp.sel.length ? `Add and split with ${sp.sel.length === 1 ? people.find(p => p.id === sp.sel[0])?.name ?? '1 person' : `${sp.sel.length} people`}` : verb} disabled={(edit && !isDirty) || (v.type === 'expense' && !splitValid(sp, total))} onPress={submit} />}>
      {!shared?.loanWith && <Controller control={control} name="type" render={({ field }) => (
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
        {loan && <><FormRow label={loan === 'lent' ? 'Lent to' : 'Borrowed from'} value={who} placeholder="Choose" onPress={() => { setOpen(null); setSheet('person'); }} />{divider}</>}
        {!transfer && !loan && !shared?.loanWith && <>
          <FormRow label="Category" value={cat?.name} placeholder="Choose" icon={catRoot?.icon} color={catRoot?.color} onPress={() => { setOpen(null); setSheet('category'); }} />
          {!(friendPaid && v.type === 'expense') && divider}
        </>}
        {!(friendPaid && v.type === 'expense') && <FormRow label={transfer ? 'From' : v.type === 'income' ? 'Received in' : 'Paid from'} value={from?.name} placeholder="Choose" icon={fromStyle?.icon} color={fromStyle?.color} onPress={() => { setOpen(null); setSheet('account'); }} />}
        {transfer && <>{divider}<FormRow label="To" value={to?.name} placeholder="Choose" icon={toStyle?.icon} color={toStyle?.color} onPress={() => { setOpen(null); setSheet('to'); }} /></>}
        {divider}
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <PickCell label="Date" value={fdate(v.date)} active={isOpen('date')} onPress={() => toggle('date')} />
          <PickCell label="Time" value={fmtTime(v.time)} active={isOpen('time')} onPress={() => toggle('time')} />
        </View>
        {!DATE_TIME_AS_POPUP && open === 'date' && <>{divider}<CalendarPanel value={v.date} onChange={d => { set('date', d); setOpen(null); }} /></>}
        {!DATE_TIME_AS_POPUP && open === 'time' && <>{divider}<TimePanel value={v.time} onChange={tm => set('time', tm)} /></>}
      </Card>
      {v.type === 'expense' && !loan && !edit && <SplitSection value={sp} onChange={setSp} total={total} hasAccount={!!v.accountId} />}
      {loan && errors.person?.message ? err(errors.person.message) : null}
      {err(errors.title?.message ?? errors.categoryId?.message ?? errors.accountId?.message ?? errors.toAccountId?.message ?? errors.date?.message ?? errors.time?.message)}

      {edit && shared?.loanWith && <Txt v="caption" color="muted" style={{ paddingHorizontal: 4 }}>{shared.settled ? (v.type === 'expense' ? 'Paid to' : 'Received from') : v.type === 'expense' ? 'Lent to' : 'Borrowed from'} {people.find(p => p.id === shared.loanWith)?.name ?? 'a friend'}. Not counted in your reports. Their balance updates when you change the amount or date.</Txt>}
      {edit && shared?.myShare !== undefined && (() => {
        const nameOf = (id?: string) => people.find(p => p.id === id)?.name ?? 'Friend', mine = shared.myShare ?? 0, payer = shared.paidBy;
        const rows = payer ? [{ k: 'You', v: mine, note: `you owe ${nameOf(payer)}` }] : ledger.filter(e => e.txId === shared.id).map(e => ({ k: nameOf(e.personId), v: e.amount, note: 'owes you' }));
        return (
          <Card style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 10 }}>
            <Txt v="semi">Split details</Txt>
            <View style={{ gap: 2 }}>
              {[{ k: 'Total', v: Number(v.amount) || 0, note: payer ? `paid by ${nameOf(payer)}` : 'paid by you' }, ...(payer ? [] : [{ k: 'You', v: mine, note: 'your share' }]), ...rows].map((r, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                  <View><Txt v="semi" style={{ fontSize: 14 }}>{r.k}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12 }}>{r.note}</Txt></View>
                  <Txt v="semi">{inr(r.v)}</Txt>
                </View>
              ))}
            </View>
            <Txt v="caption" color="muted">Counts {inr(mine)} in your reports. To change the split, delete this and add it again.</Txt>
          </Card>
        );
      })()}

      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        <Controller control={control} name="title" render={({ field }) => (
          <TextInput value={field.value} onChangeText={field.onChange} placeholder="Add a note" placeholderTextColor={t.muted} accessibilityLabel="Description" style={[input, { minHeight: 46 }]} />
        )} />
        {!!v.note && <>{divider}<Controller control={control} name="note" render={({ field }) => (
          <TextInput value={field.value} onChangeText={field.onChange} placeholder="Notes" placeholderTextColor={t.muted} accessibilityLabel="Notes" multiline style={[input, { minHeight: 56, textAlignVertical: 'top', paddingTop: 12 }]} />
        )} /></>}
      </Card>

      {edit && onDelete && (
        <Popup visible={sheet === 'delete'} onClose={() => setSheet(null)} title="Delete this transaction?">
          <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>It will be removed from your balances, budgets and reports. This can't be undone.</Txt>
          <View style={{ gap: 10, paddingBottom: 8 }}><Button label="Delete" variant="danger" onPress={() => { setSheet(null); onDelete(); }} /><Button label="Cancel" variant="secondary" onPress={() => setSheet(null)} /></View>
        </Popup>
      )}
      {DATE_TIME_AS_POPUP && <>
        <Popup visible={sheet === 'date'} onClose={() => setSheet(null)} title="Choose date"><CalendarPanel value={v.date} onChange={d => { set('date', d); setSheet(null); }} /></Popup>
        <Popup visible={sheet === 'time'} onClose={() => setSheet(null)} title="Choose time"><TimePanel value={v.time} onChange={tm => set('time', tm)} /><View style={{ paddingBottom: 8 }}><Button label="Done" onPress={() => setSheet(null)} /></View></Popup>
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
      {!transfer && <CategorySheet visible={sheet === 'category'} onClose={() => setSheet(null)} kind={v.type === 'income' ? 'income' : 'expense'} selected={v.categoryId} onSelect={id => set('categoryId', id)}
        onManage={() => { setSheet(null); router.push({ pathname: '/category/manage', params: { kind: v.type === 'income' ? 'income' : 'expense' } }); }} />}
      <AccountSheet visible={sheet === 'account'} onClose={() => setSheet(null)} title={transfer ? 'From account' : 'Account'} selected={v.accountId} onSelect={id => set('accountId', id)} />
      <AccountSheet visible={sheet === 'to'} onClose={() => setSheet(null)} title="To account" selected={v.toAccountId} disabledId={v.accountId} onSelect={id => set('toAccountId', id)} />
    </FormScreen>
  );
}
