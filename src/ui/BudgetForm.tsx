import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { useStore } from '../store/useStore';
import { budgetSpent, txnsIn } from '../domain/calc';
import { MONTHS, mLabel, monthBounds, shiftMonth } from '../domain/dates';
import { Button } from './Button';
import { AmountInput } from './AmountInput';
import { FormScreen } from './FormScreen';
import { Icon } from './Icon';
import { Popup } from './Popup';
import { inr } from './format';
import { Txt } from './Txt';

const ALL = 'All spending';

/** Add or edit a budget for one month. Adding picks the category from a grid; editing keeps the category and changes only the limit. */
export function BudgetForm({ month, categoryId, initialAmount, onSave, onDelete }: { month: string; categoryId?: string | null; initialAmount?: number; onSave: (categoryId: string | null, amount: number) => void; onDelete?: () => void }) {
  const t = useTheme(), { categories, budgets, txns } = useStore(), edit = categoryId !== undefined;
  const taken = new Set(budgets.filter(b => b.month === month).map(b => b.categoryId));
  const free = [...(taken.has(null) ? [] : [{ id: null as string | null, name: ALL, icon: 'layers', color: t.accent }]), ...categories.filter(c => c.kind === 'expense' && !c.parentId && !c.loan && !taken.has(c.id)).map(c => ({ id: c.id as string | null, name: c.name, icon: c.icon, color: c.color }))];
  const [pick, setPick] = useState<string | null>(edit ? categoryId : free[0]?.id ?? null), [amount, setAmount] = useState(initialAmount ? String(initialAmount) : ''), [err, setErr] = useState('');
  const name = pick === null ? ALL : categories.find(c => c.id === pick)?.name ?? ALL;
  const prev = shiftMonth(month, -1), [a, z] = monthBounds(prev);
  const lastSpent = budgetSpent(txnsIn(txns, a, z), categories, pick);
  const save = () => { const n = Number(amount); if (!amount || isNaN(n) || n <= 0) { setErr('Enter a limit greater than zero.'); return; } onSave(pick, n); };
  const nudge = (d: number) => { setAmount(String(Math.max(0, (Number(amount) || 0) + d))); setErr(''); };
  const none = !edit && free.length === 0, cur = free.find(f => f.id === pick), cur0 = pick === null ? { icon: 'layers', color: t.accent } : categories.find(c => c.id === pick), [open, setOpen] = useState(false), [ask, setAsk] = useState(false);
  return (
    <FormScreen title={edit ? 'Edit budget' : 'New budget'}
      footer={
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          {onDelete && (
            <Pressable onPress={() => setAsk(true)} accessibilityRole="button" accessibilityLabel="Delete budget" style={({ pressed }) => ({ width: 54, height: 54, borderRadius: 16, backgroundColor: t.danger + '1F', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Icon name="trash-2" size={20} color={t.danger} />
            </Pressable>
          )}
          <View style={{ flex: 1 }}><Button label={edit ? 'Save changes' : 'Add budget'} onPress={save} disabled={none} /></View>
        </View>}>
      {none ? <Txt v="caption" color="muted">Every category already has a budget for {mLabel(month)}.</Txt> : (
        <>
          {edit && cur0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: cur0.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={cur0.icon as never} size={21} color={cur0.color} /></View>
              <View><Txt v="semi" style={{ fontSize: 17 }}>{name}</Txt><Txt v="caption" color="muted">{mLabel(month)}</Txt></View>
            </View>
          )}
          {!edit && <Txt v="caption" color="muted">Budget for {mLabel(month)}</Txt>}
          {!edit && cur && (
            <>
              <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Category, ${cur.name}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14, borderRadius: t.r, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface }}>
                <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: cur.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={cur.icon as never} size={19} color={cur.color} /></View>
                <View style={{ flex: 1, minWidth: 0 }}><Txt v="caption" color="muted" style={{ fontSize: 12 }}>Category</Txt><Txt v="semi" numberOfLines={1}>{cur.name}</Txt></View>
                <Icon name="chevron-down" size={18} color={t.muted} />
              </Pressable>
              <Popup visible={open} onClose={() => setOpen(false)} title="Choose a category">
                {free.map((f, i) => (
                  <Pressable key={String(f.id)} onPress={() => { setPick(f.id); setOpen(false); }} accessibilityRole="radio" accessibilityState={{ selected: f.id === pick }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                    <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: f.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={f.icon as never} size={17} color={f.color} /></View>
                    <Txt v="semi" style={{ flex: 1 }}>{f.name}</Txt>
                    {f.id === pick && <Icon name="check" size={18} color={t.text} />}
                  </Pressable>
                ))}
                <View style={{ height: 12 }} />
              </Popup>
            </>
          )}
          <View style={{ alignItems: 'center', paddingTop: 4 }}>
            <Txt v="caption" color="muted">Monthly limit</Txt>
            <AmountInput hero label="Monthly limit" value={amount} onChange={v => { setAmount(v); setErr(''); }} error={err} />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: -6 }}>
              {[-1000, -500, 500, 1000].map(d => (
                <Pressable key={d} onPress={() => nudge(d)} accessibilityRole="button" accessibilityLabel={`${d > 0 ? 'Add' : 'Subtract'} ${Math.abs(d)}`} style={({ pressed }) => ({ backgroundColor: t.surface2, paddingHorizontal: 14, height: 36, borderRadius: 18, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                  <Txt v="semi" style={{ fontSize: 13 }}>{d > 0 ? '+' : '−'}{Math.abs(d).toLocaleString('en-IN')}</Txt>
                </Pressable>
              ))}
            </View>
            {lastSpent > 0 && (
              <Pressable onPress={() => { setAmount(String(lastSpent)); setErr(''); }} accessibilityRole="button" style={{ marginTop: 16, paddingVertical: 6 }}>
                <Txt v="caption" color="muted" style={{ fontSize: 13, textAlign: 'center' }}>You spent {inr(lastSpent)} on {name === ALL ? 'everything' : name} in {MONTHS[+prev.slice(5) - 1]}. <Txt v="semi" color="accent" style={{ fontSize: 13 }}>Use this</Txt></Txt>
              </Pressable>
            )}
            <Txt v="caption" color="muted" style={{ fontSize: 12.5, marginTop: lastSpent > 0 ? 8 : 14 }}>{pick === null ? 'Counts everything you spend in a month.' : 'Includes its subcategories.'}</Txt>
          </View>
        </>
      )}
      {onDelete && (
        <Popup visible={ask} onClose={() => setAsk(false)} title="Delete this budget?">
          <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>The {name} budget for {mLabel(month)} will be removed. Your spending is not affected.</Txt>
          <View style={{ gap: 10, paddingBottom: 8 }}><Button label="Delete budget" variant="danger" onPress={() => { setAsk(false); onDelete(); }} /><Button label="Keep it" variant="secondary" onPress={() => setAsk(false)} /></View>
        </Popup>
      )}
    </FormScreen>
  );
}
