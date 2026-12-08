import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { TODAY } from '../domain/clock';
import { accountStyle } from '../domain/accounts';
import { fdate, fmtTime, nowHHmm } from '../domain/dates';
import { owedByFriend } from '../domain/calc';
import type { Share, Txn, TxnType } from '../domain/types';
import { zodResolver } from '../lib/zodResolver';
import { rootOf } from '../domain/categories';
import { FormScreen } from './FormScreen';
import { Txt } from './Txt';
import { Card } from './Card';
import { Icon } from './Icon';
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

const schema = z.object({
  type: z.enum(['income', 'expense', 'transfer']),
  amount: z.string().trim().min(1, 'Enter an amount.').refine(v => !isNaN(Number(v)) && Number(v) > 0, 'Enter an amount greater than zero.'),
  categoryId: z.string(),
  accountId: z.string().min(1, 'Choose an account.'),
  toAccountId: z.string(),
  date: z.string().min(1, 'Choose a date.'),
  time: z.string().min(1, 'Enter a valid time.'),
  title: z.string(),
  note: z.string(),
}).superRefine((v, ctx) => {
  if (v.type !== 'transfer' && !v.categoryId) ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'Choose a category.' });
  if (v.type === 'transfer') {
    if (!v.toAccountId) ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Choose the destination account.' });
    else if (v.toAccountId === v.accountId) ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Source and destination must be different accounts.' });
  }
});
export type TransactionFormValues = Values;
type Values = { type: TxnType; amount: string; categoryId: string; accountId: string; toAccountId: string; date: string; time: string; title: string; note: string };
const TABS: { key: TxnType; label: string }[] = [{ key: 'income', label: 'Income' }, { key: 'expense', label: 'Expense' }, { key: 'transfer', label: 'Transfer' }];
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
export function TransactionForm({ mode, initial, onSubmit, onDelete, initialSplit }: { mode: 'new' | 'edit'; initial: Values; initialSplit?: Share[]; onSubmit: (t: Omit<Txn, 'id'>) => void; onDelete?: () => void }) {
  const t = useTheme(); const router = useRouter(); const edit = mode === 'edit';
  const { accounts, categories, txns, lastAddedCategory, clearLastAddedCategory } = useStore();
  const [split, setSplit] = useState<Share[]>(initialSplit ?? []); const [splitErr, setSplitErr] = useState('');
  const known = owedByFriend(txns).map(x => x.name).filter(n => !split.some(s => s.name === n)).slice(0, 6);
  const { control, handleSubmit, watch, setValue, formState: { errors, isSubmitted, isDirty } } = useForm<Values>({ resolver: zodResolver<Values>(schema), defaultValues: initial });
  // After a failed submit, re-validate on every change so stale messages clear as soon as they are fixed.
  const set = (name: keyof Values, value: string) => setValue(name, value as never, { shouldValidate: isSubmitted, shouldDirty: true });
  const [sheet, setSheet] = useState<'category' | 'account' | 'to' | 'date' | 'time' | 'delete' | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const v = watch(); const transfer = v.type === 'transfer';
  const cat = categories.find(c => c.id === v.categoryId), catRoot = cat ? rootOf(categories, cat) : undefined, from = accounts.find(a => a.id === v.accountId), to = accounts.find(a => a.id === v.toAccountId);
  const fromStyle = from ? accountStyle(from.type) : undefined, toStyle = to ? accountStyle(to.type) : undefined;
  const verb = { income: 'Add income', expense: 'Add expense', transfer: 'Add transfer' }[v.type];
  const err = (m?: string) => (m ? <Txt v="caption" color="danger" style={{ paddingHorizontal: 4 }}>{m}</Txt> : null);

  const submit = handleSubmit(f => {
    const shares = f.type === 'expense' ? split.map(x => ({ ...x, name: x.name.trim() })).filter(x => x.name || x.amount) : [];
    if (shares.some(x => !x.name || !(x.amount > 0))) { setSplitErr('Give every friend a name and an amount.'); return; }
    if (shares.reduce((s, x) => s + x.amount, 0) > Number(f.amount)) { setSplitErr('Friends\' shares can\'t add up to more than the amount.'); return; }
    setSplitErr('');
    onSubmit({
      ...(shares.length ? { split: shares } : {}),
      type: f.type, amount: Number(f.amount), date: f.date, time: f.time, accountId: f.accountId,
      toAccountId: f.type === 'transfer' ? f.toAccountId : null, categoryId: f.type === 'transfer' ? null : f.categoryId,
      title: f.title.trim() || (f.type === 'transfer' ? `${from?.name} → ${to?.name}` : cat?.name ?? ''), note: f.note.trim(),
    });
  });
  // A category created from the picker comes back selected.
  useEffect(() => {
    if (!lastAddedCategory) return;
    if (v.type !== 'transfer' && lastAddedCategory.kind === v.type) set('categoryId', lastAddedCategory.id);
    clearLastAddedCategory();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAddedCategory]);
  // If the selected category is removed in the Manage screen, clear the selection.
  useEffect(() => { if (v.categoryId && !categories.some(c => c.id === v.categoryId)) set('categoryId', ''); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories]);
  const input = { fontFamily: t.font.medium, fontSize: 16, color: t.text, paddingVertical: 8, paddingHorizontal: 0, ...noOutline } as const;
  const divider = <View style={{ height: 1, backgroundColor: t.line }} />;
  const toggle = (k: Exclude<Open, null>) => (DATE_TIME_AS_POPUP ? setSheet(k) : setOpen(open === k ? null : k));
  const isOpen = (k: Exclude<Open, null>) => (DATE_TIME_AS_POPUP ? sheet === k : open === k);

  return (
    <FormScreen title={edit ? 'Edit transaction' : 'New transaction'} footer={<Button label={edit ? 'Save changes' : verb} disabled={edit && !isDirty} onPress={submit} />}>
      <Controller control={control} name="type" render={({ field }) => (
        <Segmented options={TABS} value={field.value} onChange={k => { field.onChange(k); set('categoryId', ''); setOpen(null); }} />
      )} />
      <Controller control={control} name="amount" render={({ field }) => <AmountInput label="Amount" value={field.value} onChange={field.onChange} error={errors.amount?.message} />} />

      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        {!transfer && <>
          <FormRow label="Category" value={cat?.name} placeholder="Choose" icon={catRoot?.icon} color={catRoot?.color} onPress={() => { setOpen(null); setSheet('category'); }} />
          {divider}
        </>}
        <FormRow label={transfer ? 'From' : v.type === 'income' ? 'Received in' : 'Paid from'} value={from?.name} placeholder="Choose" icon={fromStyle?.icon} color={fromStyle?.color} onPress={() => { setOpen(null); setSheet('account'); }} />
        {transfer && <>{divider}<FormRow label="To" value={to?.name} placeholder="Choose" icon={toStyle?.icon} color={toStyle?.color} onPress={() => { setOpen(null); setSheet('to'); }} /></>}
      </Card>

      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
          <PickCell label="Date" value={v.date === TODAY ? `Today, ${fdate(v.date).slice(0, 6)}` : fdate(v.date)} active={isOpen('date')} onPress={() => toggle('date')} />
          <View style={{ width: 1, backgroundColor: t.line, marginHorizontal: 14, marginVertical: 10 }} />
          <PickCell label="Time" value={fmtTime(v.time)} active={isOpen('time')} onPress={() => toggle('time')} />
        </View>
        {!DATE_TIME_AS_POPUP && open === 'date' && <>{divider}<CalendarPanel value={v.date} onChange={d => { set('date', d); setOpen(null); }} /></>}
        {!DATE_TIME_AS_POPUP && open === 'time' && <>{divider}<TimePanel value={v.time} onChange={tm => set('time', tm)} /></>}
      </Card>
      {err(errors.categoryId?.message ?? errors.accountId?.message ?? errors.toAccountId?.message ?? errors.date?.message ?? errors.time?.message)}

      {v.type === 'expense' && (
        <Card style={{ paddingVertical: 12, paddingHorizontal: 16, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Txt v="semi">Split with friends</Txt>
              <Txt v="caption" color="muted">{split.length ? `Your share ${inr(Math.max(0, (Number(v.amount) || 0) - split.reduce((s, x) => s + (x.amount || 0), 0)))}` : 'Paid for others too? Track who owes you.'}</Txt>
            </View>
            {!split.length && <Pressable onPress={() => setSplit([{ name: '', amount: 0, settled: false }])} accessibilityRole="button" accessibilityLabel="Add friend" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add</Txt></Pressable>}
          </View>
          {split.map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: x.settled ? 0.6 : 1 }}>
              <TextInput value={x.name} onChangeText={n => setSplit(split.map((y, j) => (j === i ? { ...y, name: n } : y)))} placeholder="Friend's name" placeholderTextColor={t.muted} accessibilityLabel="Friend name" style={[input, { flex: 1, minWidth: 0, borderBottomWidth: 1, borderBottomColor: t.line }]} />
              <Txt v="caption" color="muted">₹</Txt>
              <TextInput value={x.amount ? String(x.amount) : ''} onChangeText={a => setSplit(split.map((y, j) => (j === i ? { ...y, amount: Number(a.replace(/[^0-9.]/g, '')) || 0 } : y)))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel="Friend share" style={[input, { width: 84, minWidth: 0, textAlign: 'right', borderBottomWidth: 1, borderBottomColor: t.line }]} />
              <Pressable onPress={() => setSplit(split.filter((_, j) => j !== i))} accessibilityRole="button" accessibilityLabel="Remove friend" hitSlop={8}><Icon name="x" size={18} color={t.muted} /></Pressable>
            </View>
          ))}
          {split.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <Pressable onPress={() => { const n = split.length + 1, each = Math.floor(((Number(v.amount) || 0) / n) * 100) / 100; setSplit(split.map(y => ({ ...y, amount: each }))); }} accessibilityRole="button" accessibilityLabel="Split equally" style={{ borderWidth: 1, borderColor: t.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}><Txt v="label" color="accent">Split equally</Txt></Pressable>
              <Pressable onPress={() => setSplit([...split, { name: '', amount: 0, settled: false }])} accessibilityRole="button" accessibilityLabel="Add another friend" style={{ borderWidth: 1, borderColor: t.line, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}><Txt v="label" color="accent">+ Friend</Txt></Pressable>
              {known.map(n => <Pressable key={n} onPress={() => setSplit([...split.filter(y => y.name || y.amount), { name: n, amount: 0, settled: false }])} accessibilityRole="button" style={{ backgroundColor: t.accentSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}><Txt v="label" color="accent">{n}</Txt></Pressable>)}
            </View>
          )}
          {err(splitErr)}
        </Card>
      )}

      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        <Controller control={control} name="title" render={({ field }) => (
          <TextInput value={field.value} onChangeText={field.onChange} placeholder="Description (optional)" placeholderTextColor={t.muted} accessibilityLabel="Description" style={[input, { minHeight: 48 }]} />
        )} />
        {divider}
        <Controller control={control} name="note" render={({ field }) => (
          <TextInput value={field.value} onChangeText={field.onChange} placeholder="Notes (optional)" placeholderTextColor={t.muted} accessibilityLabel="Notes" multiline style={[input, { minHeight: 64, textAlignVertical: 'top', paddingTop: 12 }]} />
        )} />
      </Card>

      {edit && onDelete && (
        <Pressable onPress={() => setSheet('delete')} accessibilityRole="button" accessibilityLabel="Delete transaction" hitSlop={10} style={{ alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 18 }}>
          <Txt v="semi" color="danger">Delete transaction</Txt>
        </Pressable>
      )}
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
      {!transfer && <CategorySheet visible={sheet === 'category'} onClose={() => setSheet(null)} kind={v.type === 'income' ? 'income' : 'expense'} selected={v.categoryId} onSelect={id => set('categoryId', id)}
        onManage={() => { setSheet(null); router.push({ pathname: '/category/manage', params: { kind: v.type === 'income' ? 'income' : 'expense' } }); }} />}
      <AccountSheet visible={sheet === 'account'} onClose={() => setSheet(null)} title={transfer ? 'From account' : 'Account'} selected={v.accountId} onSelect={id => set('accountId', id)} />
      <AccountSheet visible={sheet === 'to'} onClose={() => setSheet(null)} title="To account" selected={v.toAccountId} disabledId={v.accountId} onSelect={id => set('toAccountId', id)} />
    </FormScreen>
  );
}
