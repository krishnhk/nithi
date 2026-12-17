import { useCallback, useEffect, useState } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { useRepeatDraft } from '../store/repeatDraft';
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
import { picked as pickedRow } from './picked';
import { Card } from './Card';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { AmountInput } from './AmountInput';
import { CalendarPanel } from './CalendarPanel';
import { TimePanel } from './TimePanel';
import { AccountSheet, CategorySheet } from './Pickers';
import { ConfirmPopup } from './ConfirmPopup';
import { Popup } from './Popup';
import { Segmented } from './Segmented';
import { inr } from './format';
import { goBack } from '../lib/nav';
import { noOutline } from './TextField';
import { SplitSection, SplitState, emptySplit, splitAmounts, splitValid } from './SplitSection';
import { toast } from './Toast';
import { allTags, cleanTags, normTag } from '../domain/tags';
import { noRepeat, repText, ruleFrom, type RepCfg } from './RepeatEditor';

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
const TABS: { key: Kind; label: string; icon: string }[] = [{ key: 'expense', label: 'Expense', icon: 'arrow-up-right' }, { key: 'income', label: 'Income', icon: 'arrow-down-left' }, { key: 'transfer', label: 'Transfer', icon: 'repeat' }, { key: 'lent', label: 'Lent', icon: 'corner-up-right' }, { key: 'borrowed', label: 'Borrowed', icon: 'corner-down-left' }];
type Open = 'date' | 'time' | null;
/** The tag popup shows at most this many search matches. */
const TAG_LIMIT = 12;
/** true: date and time open in a centered popup. false: they expand inline inside their card. */
const DATE_TIME_AS_POPUP = true;

/** One half of the date/time row. */
function PickCell({ label, value, icon, active, onPress, big }: { label: string; value: string; icon: string; active: boolean; onPress: () => void; /** Full-width cell: a larger badge. */ big?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: active }}
      style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: t.surface, borderWidth: 1, borderColor: active ? t.accent : t.line, borderRadius: t.r, ...t.lift, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 24, height: 24, borderRadius: big ? 12 : 10, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={big ? 18 : 16} color={active ? t.accent : t.muted} /></View>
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
      <View style={{ width: 28, height: 28, borderRadius: 12, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Icon name={(icon ?? 'tag') as never} size={18} color={c} /></View>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="caption" color="muted" style={{ fontSize: 12 }}>{label}</Txt>
        <Txt v="semi" color={value ? 'text' : 'muted'} numberOfLines={1}>{value || placeholder}</Txt>
      </View>
      {onPress ? <Icon name="chevron-right" size={16} color={t.muted} /> : null}
    </Pressable>
  );
}

/** Shared by New transaction and Edit transaction. */
export function TransactionForm({ mode, initial, onSubmit, onDelete, shared, repeatOnly, fromRepeat }: { mode: 'new' | 'edit'; /** The repeat this entry is being added from: its name and schedule, shown at the top. */ fromRepeat?: { name: string; rule: string }; /** Used to create a repeat from the Repeats screen: saves a rule, no transaction yet. */ repeatOnly?: boolean; initial: Values; shared?: Pick<Txn, 'id' | 'myShare' | 'paidBy' | 'loanWith' | 'settled' | 'repeatId'>; onSubmit: (t: Omit<Txn, 'id'>) => void; onDelete?: () => void }) {
  const t = useTheme(); const router = useRouter(); const edit = mode === 'edit';
  const { accounts, categories, lastAddedCategory, clearLastAddedCategory } = useStore();
  const { saveSplitExpense, saveLoan, people, ledger, addPerson, repeats, addRepeat } = useStore(); const [newName, setNewName] = useState(''), [adding, setAdding] = useState(false); const router2 = router;
  const [sp, setSp] = useState<SplitState>(emptySplit), [rep, setRep] = useState<RepCfg>(repeatOnly ? { ...noRepeat, freq: 'monthly' } : noRepeat);
  const { control, handleSubmit, watch, setValue, setError, clearErrors, formState: { errors, isSubmitted, isDirty } } = useForm<Values>({ resolver: zodResolver<Values>(schema), defaultValues: initial });
  // After a failed submit, re-validate on every change so stale messages clear as soon as they are fixed.
  const set = (name: keyof Values, value: string) => setValue(name, value as never, { shouldValidate: isSubmitted, shouldDirty: true });
  const [sheet, setSheet] = useState<'category' | 'account' | 'to' | 'person' | 'tags' | 'date' | 'time' | 'delete' | null>(null);
  const [tagDraft, setTagDraft] = useState('');
  const [open, setOpen] = useState<Open>(null);
  const v = watch(); const transfer = v.type === 'transfer';
  // Back from the Repeat screen: take its choices.
  useFocusEffect(useCallback(() => { const d = useRepeatDraft.getState(); if (!d.changed) return; d.taken(); setRep(d.cfg); if (repeatOnly && d.start) setValue('date', d.start, { shouldDirty: true }); }, [repeatOnly, setValue]));
  const cat = categories.find(c => c.id === v.categoryId), catRoot = cat ? rootOf(categories, cat) : undefined, from = accounts.find(a => a.id === v.accountId), to = accounts.find(a => a.id === v.toAccountId);
  const fromStyle = from ? accountStyle(from.type) : undefined, toStyle = to ? accountStyle(to.type) : undefined;
  const withFriend = mode === 'new' && !!initial.loan && !!initial.person; // opened from a person's screen: the person is fixed
  const loan = v.loan === 'lent' || v.loan === 'borrowed' ? v.loan : null, who = people.find(p => p.id === v.person)?.name;
  const tagged = !transfer && !loan && !shared?.loanWith && !repeatOnly, picked = cleanTags(v.tags);
  const setTags = (l: string[]) => setValue('tags', cleanTags(l), { shouldDirty: true });
  const toggleTag = (g: string) => setTags(picked.includes(g) ? picked.filter(x => x !== g) : [...picked, g]);
  const addTag = () => { const g = normTag(tagDraft); if (g) { setTags([...picked, g]); setTagDraft(''); } };
  const verb = repeatOnly ? 'Save repeat' : loan ? (loan === 'lent' ? 'Save lent' : 'Save borrowed') : { income: 'Add income', expense: 'Add expense', transfer: 'Add transfer' }[v.type];
  const err = (m?: string) => (m ? <Txt v="caption" color="danger" style={{ paddingHorizontal: 4 }}>{m}</Txt> : null);

  const total = sp.on ? Math.round((Number(v.amount) || 0) * 100) / 100 : Number(v.amount) || 0;
  const friendPaid = (sp.on && !!sp.payer) || !!shared?.paidBy;
  // Repeating is for plain income, expenses and transfers: not loans, repayments or shared bills.
  const existingRule = repeats.find(r => r.id === shared?.repeatId), canRepeat = !loan && !shared?.loanWith && !shared?.paidBy && !sp.on && !(edit && shared?.myShare !== undefined);
  const newRepeat = canRepeat && !existingRule && !!rep.freq, repChanged = edit && newRepeat;
  const submit = handleSubmit(f => {
    if (repeatOnly && !f.title.trim()) { setError('title', { message: 'Give the repeat a title.' }); return; }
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
      title: f.title.trim() || fromRepeat?.name || (f.type === 'transfer' ? `${from?.name} → ${to?.name}` : cat?.name ?? ''), note: f.note.trim(), ...(tagged && cleanTags(f.tags).length ? { tags: cleanTags(f.tags) } : {}) } as const;
    if (repeatOnly) {
      addRepeat({ id: 'r-' + Math.random().toString(36).slice(2, 8), ...ruleFrom(rep, f.date), done: 0, type: base.type, amount: base.amount, time: base.time, title: base.title, categoryId: base.categoryId, accountId: base.accountId, toAccountId: base.toAccountId, note: base.note, ...(base.tags ? { tags: [...base.tags] } : {}) });
      toast('Repeat saved'); onSubmit(base); return;
    }
    if (f.type === 'expense' && sp.on && !edit && splitValid(sp, total)) {
      const amounts = splitAmounts(sp, total), others = sp.sel.map((id, i) => ({ personId: id, amount: amounts[i + 1] })), owed = others.reduce((a, o) => a + o.amount, 0);
      saveSplitExpense({ txn: { ...base, amount: total, accountId: sp.payer ? '' : f.accountId }, payerId: sp.payer, myShare: amounts[0], others });
      const who = people.find(p => p.id === sp.payer)?.name, n = others.filter(o => o.amount > 0).length;
      toast(sp.payer ? `Saved. You owe ${who} ${inr(amounts[0])}` : `Saved. ${n} ${n === 1 ? 'person owes' : 'people owe'} you ${inr(owed)}`);
      router2.replace('/people'); return;
    }
    let repeatId = shared?.repeatId;
    if (newRepeat) {
      repeatId = 'r-' + Math.random().toString(36).slice(2, 8);
      addRepeat({ id: repeatId, ...ruleFrom(rep, f.date), type: base.type, amount: base.amount, time: base.time, title: base.title, categoryId: base.categoryId, accountId: base.accountId, toAccountId: base.toAccountId, note: base.note, ...(base.tags ? { tags: [...base.tags] } : {}) });
    }
    onSubmit({ ...base, accountId: shared?.paidBy ? '' : f.accountId, ...(repeatId ? { repeatId } : {}) });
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

  const typeOptions = withFriend ? TABS.filter(x => x.key === 'lent' || x.key === 'borrowed') : repeatOnly ? TABS.filter(x => x.key !== 'lent' && x.key !== 'borrowed') : TABS;
  const pickType = (k: Kind) => {
    const quiet = (n: keyof Values, val: string) => setValue(n, val as never, { shouldValidate: false, shouldDirty: true });
    setOpen(null); quiet('categoryId', '');
    if (k === 'lent' || k === 'borrowed') { quiet('type', k === 'lent' ? 'expense' : 'income'); quiet('loan', k); setSp(emptySplit); }
    else { quiet('type', k); quiet('loan', ''); }
    clearErrors(); // a new tab starts clean: warnings from the last tab don't carry over
  };

  return (
    <FormScreen title={repeatOnly ? 'New repeat' : fromRepeat ? 'New repeat transaction' : edit ? `Edit ${shared?.loanWith ? (shared.settled ? 'repayment' : v.type === 'expense' ? 'loan (lent)' : 'loan (borrowed)') : loan ? 'loan' : v.type}` : withFriend && who ? `Loan with ${who}` : 'New transaction'} footer={fromRepeat ? <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Button variant="secondary" label="Cancel" onPress={() => goBack(router)} /></View><View style={{ flex: 1.6 }}><Button label={verb} onPress={submit} /></View></View> : edit && onDelete ? <View style={{ flexDirection: 'row', gap: 10 }}><Pressable onPress={() => setSheet('delete')} accessibilityRole="button" accessibilityLabel="Delete transaction" style={({ pressed }) => ({ width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: t.danger + '66', backgroundColor: t.danger + '14', opacity: pressed ? 0.7 : 1 })}><Icon name="trash-2" size={20} color={t.danger} /></Pressable><View style={{ flex: 1 }}><Button label={edit ? 'Save changes' : sp.on && v.type === 'expense' && sp.sel.length ? `Add and split with ${sp.sel.length === 1 ? people.find(p => p.id === sp.sel[0])?.name ?? '1 person' : `${sp.sel.length} people`}` : verb} disabled={(edit && !isDirty && !repChanged) || (v.type === 'expense' && !splitValid(sp, total))} onPress={submit} /></View></View> : <Button label={edit ? 'Save changes' : sp.on && v.type === 'expense' && sp.sel.length ? `Add and split with ${sp.sel.length === 1 ? people.find(p => p.id === sp.sel[0])?.name ?? '1 person' : `${sp.sel.length} people`}` : verb} disabled={(edit && !isDirty && !repChanged) || (v.type === 'expense' && !splitValid(sp, total))} onPress={submit} />}>
      {!edit && !shared?.loanWith && !fromRepeat && <Segmented iconTabs options={typeOptions} value={(loan ?? v.type) as Kind} onChange={pickType} />}
      {fromRepeat ? (
        <>
          <Card style={{ padding: 0, overflow: 'hidden', borderColor: t.accent, borderWidth: 1.5 }}>
            <View style={{ paddingVertical: 16, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, backgroundColor: t.accent + '2E', borderBottomWidth: 1, borderBottomColor: t.accent + '55' }}>
            <View style={{ flex: 1, minWidth: 0 }}><Txt v="title" numberOfLines={1} style={{ fontSize: 18 }}>{fromRepeat.name}</Txt><Txt v="body" numberOfLines={1} style={{ fontSize: 13.5, color: t.text, opacity: 0.75 }}>{fromRepeat.rule}</Txt></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, backgroundColor: t.accent }}><Icon name="repeat" size={12} color={t.onAccent} /><Txt v="semi" style={{ fontSize: 11.5, letterSpacing: 0.8, color: t.onAccent }}>REPEAT</Txt></View>
            </View>
            <Controller control={control} name="amount" render={({ field }) => <AmountInput hero compact label="Amount" value={field.value} onChange={field.onChange} error={errors.amount?.message} />} />
          </Card>
        </>
      ) : (
        <>
      <Controller control={control} name="amount" render={({ field }) => <AmountInput hero label="Amount" color={v.type === 'income' ? t.income : v.type === 'expense' ? t.expense : undefined} value={field.value} onChange={field.onChange} error={errors.amount?.message} />} />
      {edit && existingRule && canRepeat && (
        <Pressable onPress={() => router.push({ pathname: '/repeat/[id]', params: { id: existingRule.id } })} accessibilityRole="button" accessibilityLabel={`From repeat ${existingRule.title}. Edit the repeat`} style={({ pressed }) => ({ alignSelf: 'center', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: t.accent + '77', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, marginTop: -4, opacity: pressed ? 0.6 : 1 })}>
          <Icon name="repeat" size={14} color={t.accent} />
          <Txt numberOfLines={1} style={{ flexShrink: 1, fontSize: 13 }}><Txt v="semi" style={{ fontSize: 13 }}>{existingRule.title}</Txt> · {repText({ freq: existingRule.freq, every: existingRule.every, lastDay: !!existingRule.lastDay, end: 'never', endDate: '', endCount: 12, auto: !!existingRule.auto }, existingRule.start)}</Txt>
          <Icon name="chevron-right" size={14} color={t.accent} />
        </Pressable>
      )}
        </>
      )}

      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        {repeatOnly && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 64, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <View style={{ width: 28, height: 28, borderRadius: 12, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Icon name="edit-3" size={18} color={t.muted} /></View>
            <Controller control={control} name="title" render={({ field }) => (
              <View style={{ flex: 1 }}>
                {field.value ? <Txt v="caption" color="muted" style={{ fontSize: 12.5, lineHeight: 15 }}>Title</Txt> : null}
                <TextInput value={field.value} onChangeText={field.onChange} placeholder="Title" placeholderTextColor={t.muted} accessibilityLabel="Repeat title" maxLength={40} style={[input, { padding: 0, margin: 0, minHeight: 0, height: 20, lineHeight: 20, fontFamily: t.font.semi, fontSize: 15, textAlignVertical: 'top' }]} />
              </View>
            )} />
          </View>
        )}
        {edit && shared?.loanWith && <DetailRow label={v.type === 'income' ? 'Received from' : shared.settled ? 'Paid to' : 'Lent to'} value={people.find(p => p.id === shared.loanWith)?.name} icon="users" />}
        {loan && <DetailRow label={loan === 'lent' ? 'Lent to' : 'Borrowed from'} value={who} placeholder="Choose" icon="users" onPress={withFriend ? undefined : () => { setOpen(null); setSheet('person'); }} />}
        {!transfer && !loan && !shared?.loanWith && <DetailRow label="Category" value={cat?.name} placeholder="Choose" icon={catRoot?.icon} color={catRoot?.color} onPress={fromRepeat ? undefined : () => { setOpen(null); setSheet('category'); }} last={(repeatOnly && !transfer) || (friendPaid && v.type === 'expense')} />}
        {!(friendPaid && v.type === 'expense') && !(repeatOnly && !transfer) && <DetailRow label={transfer ? 'From' : v.type === 'income' ? 'Received in' : 'Paid from'} value={from?.name} placeholder="Choose" icon={fromStyle?.icon ?? 'credit-card'} color={fromStyle?.color} onPress={() => { setOpen(null); setSheet('account'); }} last={!transfer} />}
        {transfer && <DetailRow label="To" value={to?.name} placeholder="Choose" icon={toStyle?.icon ?? 'credit-card'} color={toStyle?.color} onPress={() => { setOpen(null); setSheet('to'); }} last />}
      </Card>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <PickCell big={repeatOnly} label={repeatOnly ? 'Starts' : 'Date'} value={fdate(v.date)} icon="calendar" active={isOpen('date')} onPress={() => toggle('date')} />
        {!repeatOnly && <PickCell label="Time" value={fmtTime(v.time)} icon="clock" active={isOpen('time')} onPress={() => toggle('time')} />}
      </View>
      {canRepeat && !fromRepeat && !existingRule && (
        <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
          <DetailRow label="Repeat" value={repText(rep, v.date)} placeholder="Never" icon="repeat" color={rep.freq ? t.accent : undefined}
            onPress={() => { setOpen(null); useRepeatDraft.getState().open({ cfg: rep, start: v.date, allowNever: !repeatOnly, moveStart: !!repeatOnly }); router.push('/repeat/schedule'); }} last />
        </Card>
      )}
      {!DATE_TIME_AS_POPUP && open === 'date' && <Card style={{ paddingHorizontal: 16 }}><CalendarPanel value={v.date} onChange={d => { set('date', d); setOpen(null); }} /></Card>}
      {!DATE_TIME_AS_POPUP && open === 'time' && <Card style={{ paddingHorizontal: 16 }}><TimePanel value={v.time} onChange={tm => set('time', tm)} /></Card>}
      {!repeatOnly && <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        {tagged && (
          <Pressable onPress={() => { setOpen(null); setSheet('tags'); }} accessibilityRole="button" accessibilityLabel={`Tags: ${picked.length ? picked.join(', ') : 'none'}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ width: 28, height: 28, borderRadius: 12, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Icon name="tag" size={18} color={t.muted} /></View>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
              {picked.length ? <>
                {picked.slice(0, 3).map(g => <View key={g} style={{ borderRadius: 8, paddingHorizontal: 9, paddingVertical: 3, backgroundColor: t.accent + '1F', flexShrink: 1 }}><Txt v="semi" color="accent" numberOfLines={1} style={{ fontSize: 12.5 }}>{g}</Txt></View>)}
                {picked.length > 3 ? <Txt v="semi" color="muted" style={{ fontSize: 12.5 }}>+{picked.length - 3}</Txt> : null}
              </> : <Txt v="body" color="muted" style={{ fontSize: 15 }}>Add a tag</Txt>}
            </View>
            <Icon name="chevron-right" size={16} color={t.muted} />
          </Pressable>
        )}
        <View style={{ borderTopWidth: tagged ? 1 : 0, borderTopColor: t.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
            <View style={{ width: 28, height: 28, borderRadius: 12, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Icon name="message-square" size={18} color={t.muted} /></View>
            <Controller control={control} name="title" render={({ field }) => (
              <TextInput value={field.value} onChangeText={field.onChange} placeholder="Add a note" placeholderTextColor={t.muted} accessibilityLabel="Description" style={[input, { minHeight: 54, flex: 1 }]} />
            )} />
          </View>
          {!!v.note && !fromRepeat && <>{divider}<Controller control={control} name="note" render={({ field }) => (
            <TextInput value={field.value} onChangeText={field.onChange} placeholder="Notes" placeholderTextColor={t.muted} accessibilityLabel="Notes" multiline style={[input, { minHeight: 56, textAlignVertical: 'top', paddingTop: 12 }]} />
          )} /></>}
        </View>
      </Card>}
      {loan && errors.person?.message ? err(errors.person.message) : null}
      {err(errors.title?.message ?? errors.categoryId?.message ?? errors.accountId?.message ?? errors.toAccountId?.message ?? errors.date?.message ?? errors.time?.message)}

      {edit && shared?.loanWith && <Txt v="caption" color="muted" style={{ paddingHorizontal: 4 }}>{shared.settled ? 'Repayments' : 'Loans'} don&apos;t count as income or expenses. Changing the amount or date also updates {people.find(p => p.id === shared.loanWith)?.name ?? 'your person'}&apos;s balance.</Txt>}

      {v.type === 'expense' && !loan && !edit && !repeatOnly && !fromRepeat && <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}><SplitSection embedded value={sp} onChange={setSp} total={total} hasAccount={!!v.accountId} /></Card>}

      {edit && shared?.myShare !== undefined && (() => {
        const nameOf = (id?: string) => people.find(p => p.id === id)?.name ?? 'Person', mine = shared.myShare ?? 0, payer = shared.paidBy;
        const rows = [{ k: 'You', v: mine, note: payer ? `you owe ${nameOf(payer)}` : 'your share' }, ...(payer ? [] : ledger.filter(e => e.txId === shared.id).map(e => ({ k: nameOf(e.personId), v: e.amount, note: 'owes you' })))];
        return (
          <>
          <Card style={{ paddingVertical: 12, paddingHorizontal: 16, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="users" size={18} color={t.muted} /><Txt v="h">Split with people</Txt></View>
              <Txt v="caption" color="muted">Paid by {payer ? nameOf(payer) : 'you'}</Txt>
            </View>
            {rows.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 50 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar name={r.k} size={30} /><View><Txt v="semi">{r.k}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12 }}>{r.note}</Txt></View></View>
                <Txt v="semi">{inr(r.v)}</Txt>
              </View>
            ))}
          </Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, marginTop: -4 }}>
            <Icon name="mc:information" size={16} color={t.muted} />
            <Txt v="caption" color="muted" style={{ flex: 1, fontSize: 12 }}>Delete and add again to change it.</Txt>
          </View>
          </>
        );
      })()}

      {edit && onDelete && <ConfirmPopup visible={sheet === 'delete'} title="Delete this transaction?" detail="It will be removed from your balances, budgets and reports. This can't be undone." onCancel={() => setSheet(null)} onConfirm={() => { setSheet(null); onDelete(); }} />}
      {DATE_TIME_AS_POPUP && <>
        <Popup visible={sheet === 'date'} onClose={() => setSheet(null)} title="Choose date"><CalendarPanel value={v.date} onChange={d => { set('date', d); setSheet(null); }} /></Popup>
        <Popup visible={sheet === 'time'} onClose={() => setSheet(null)} title="Choose time" action={<Pressable onPress={() => set('time', nowHHmm())} hitSlop={10} accessibilityRole="button" accessibilityLabel="Set to now" style={{ height: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: t.surface2, justifyContent: 'center' }}><Txt v="semi" style={{ fontSize: 13.5 }}>Now</Txt></Pressable>}><TimePanel value={v.time} onChange={tm => set('time', tm)} /><View style={{ paddingBottom: 8 }}><Button label="Done" onPress={() => setSheet(null)} /></View></Popup>
      </>}
      <Popup visible={sheet === 'person'} onClose={() => { setSheet(null); setAdding(false); }} title={loan === 'lent' ? 'Lent to' : 'Borrowed from'}
        action={adding ? undefined : <Pressable onPress={() => setAdding(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add person" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="plus" size={15} color={t.accent} /><Txt v="semi" color="accent" style={{ fontSize: 14 }}>Add person</Txt></Pressable>}>
        {people.length ? people.map((p, i) => (
          <Pressable key={p.id} onPress={() => { set('person', p.id); setSheet(null); }} accessibilityRole="button" accessibilityLabel={p.name}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1, ...pickedRow(t, v.person === p.id) })}>
            <Avatar name={p.name} size={34} /><Txt v="semi" style={{ flex: 1 }} numberOfLines={1}>{p.name}</Txt>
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
      </Popup>
      <Popup visible={sheet === 'tags'} onClose={() => { setSheet(null); setTagDraft(''); }} title="Tags">
        {(() => {
          const q = normTag(tagDraft), pool = allTags(useStore.getState().txns).filter(g => !picked.includes(g));
          const sectionLabel = (x: string) => <Txt v="label" color="muted" style={{ fontFamily: t.font.semi, fontSize: 11, letterSpacing: 0.9, paddingBottom: 8 }}>{x}</Txt>;
          const found = q ? pool.filter(g => g.includes(q)) : [], matches = found.slice(0, TAG_LIMIT), hidden = found.length - matches.length, canCreate = !!q && !picked.includes(q) && !pool.includes(q);
          return (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: 14, backgroundColor: t.surface2, paddingHorizontal: 14 }}>
                <Icon name="search" size={16} color={t.muted} />
                <TextInput value={tagDraft} onChangeText={setTagDraft} placeholder="Search or add a tag" placeholderTextColor={t.muted} accessibilityLabel="Search or add a tag" maxLength={24} returnKeyType="done" onSubmitEditing={addTag} autoCapitalize="none" autoCorrect={false}
                  style={[{ flex: 1, height: 46, color: t.text, fontFamily: t.font.medium, fontSize: 15 }, noOutline]} />
                {tagDraft ? <Pressable onPress={() => setTagDraft('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear"><Icon name="x" size={16} color={t.muted} /></Pressable> : null}
              </View>
              {picked.length ? (
                <View style={{ paddingTop: 20 }}>
                  {sectionLabel(`SELECTED · ${picked.length}`)}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {picked.map(g => (
                    <Pressable key={g} onPress={() => toggleTag(g)} accessibilityRole="button" accessibilityLabel={`Remove tag ${g}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8, paddingLeft: 10, paddingRight: 7, paddingVertical: 5, backgroundColor: t.accent + '26' }}>
                      <Txt v="semi" color="accent" style={{ fontSize: 13 }}>{g}</Txt><Icon name="x" size={13} color={t.accent} />
                    </Pressable>
                  ))}
                  </View>
                </View>
              ) : null}
              {matches.length ? (
                <View style={{ paddingTop: 20 }}>
                  {sectionLabel('SUGGESTIONS')}
                  {matches.map((g, i) => (
                    <Pressable key={g} onPress={() => { toggleTag(g); setTagDraft(''); }} accessibilityRole="button" accessibilityLabel={`Add tag ${g}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                      <Icon name="tag" size={16} color={t.muted} /><Txt v="body" numberOfLines={1} style={{ flex: 1 }}>{g}</Txt>
                    </Pressable>
                  ))}
                  {hidden > 0 ? <Txt v="caption" color="muted" style={{ paddingTop: 6 }}>{`${hidden} more matches. Keep typing to narrow down.`}</Txt> : null}
                </View>
              ) : null}
              <View style={{ paddingTop: 16, paddingBottom: 8 }}><Button variant={canCreate ? 'accent' : 'primary'} label={canCreate ? `Create “${q}”` : 'Done'} onPress={() => { addTag(); if (!canCreate) setSheet(null); }} /></View>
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
