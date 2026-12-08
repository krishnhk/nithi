import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { equalSplit, exactDiff, SplitMode, weightedSplit } from '../domain/split';
import { Card } from './Card';
import { Txt } from './Txt';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { Popup } from './Popup';
import { Segmented } from './Segmented';
import { inr } from './format';
import { noOutline } from './TextField';

export interface SplitState { step: 1 | 2 | 3; on: boolean; sel: string[]; payer: string | null; mode: SplitMode; weights: Record<string, number>; exact: Record<string, string> }
export const emptySplit: SplitState = { step: 1, on: false, sel: [], payer: null, mode: 'equal', weights: {}, exact: {} };

/** Each participant's share in whole rupees: index 0 is me, then `sel` in order. */
export function splitAmounts(s: SplitState, total: number): number[] {
  const ids = ['me', ...s.sel];
  if (s.mode === 'exact') return ids.map(id => Math.floor(Number(s.exact[id]) || 0));
  if (s.mode === 'shares') return weightedSplit(total, ids.map(id => s.weights[id] ?? 1));
  return equalSplit(total, ids.length);
}
export const splitValid = (s: SplitState, total: number) => !s.on || (s.step === 3 && s.sel.length > 0 && total > 0 && (s.mode !== 'exact' || exactDiff(total, splitAmounts(s, total)) === 0));

/** "Split with friends": who paid, who shares it, and how to divide it. Controlled by the transaction form. */
export function SplitSection({ value: s, onChange, total, hasAccount, embedded }: { value: SplitState; onChange: (s: SplitState) => void; total: number; hasAccount: boolean; embedded?: boolean }) {
  const t = useTheme(); const { people, addPerson } = useStore();
  const [paying, setPaying] = useState(false), [q, setQ] = useState('');
  const nameOf = (id: string) => (id === 'me' ? 'You' : people.find(p => p.id === id)?.name ?? '');
  const ids = ['me', ...s.sel], amounts = splitAmounts(s, total), mine = amounts[0], diff = exactDiff(total, amounts);
  const reset = (n: Partial<SplitState>): SplitState => ({ ...s, ...(n.sel && n.sel.length === 0 ? { step: 1 as const } : {}), ...(n.on === false ? { step: 1 as const } : {}), ...n, ...((n.sel || n.on === false) && s.mode === 'exact' ? { mode: 'equal' as const } : {}) });
  const toggle = (id: string) => { const sel = s.sel.includes(id) ? s.sel.filter(x => x !== id) : [...s.sel, id]; onChange(reset({ sel, payer: s.payer === id && !sel.includes(id) ? null : s.payer })); };
  const setMode = (mode: SplitMode) => onChange(mode === 'exact' ? { ...s, mode, exact: Object.fromEntries(ids.map((id, i) => [id, String(equalSplit(total, ids.length)[i])])) } : { ...s, mode });
  const bump = (id: string, d: number) => onChange({ ...s, weights: { ...s.weights, [id]: Math.min(9, Math.max(1, (s.weights[id] ?? 1) + d)) } });
  const owedToMe = amounts.slice(1).reduce((a, b) => a + b, 0), payerName = s.payer ? nameOf(s.payer) : '';
  const step = s.sel.length ? s.step : 1, go = (n: 1 | 2 | 3) => onChange({ ...s, step: n });
  const canNext = step === 1 ? s.sel.length > 0 : step === 2 ? s.mode !== 'exact' || diff === 0 : false;
  const needle = q.trim().toLowerCase();
  const matches = people.filter(p => !s.sel.includes(p.id) && p.name.toLowerCase().includes(needle)).slice(0, 6);
  const canAdd = needle.length > 0 && !people.some(p => p.name.toLowerCase() === needle);
  const pickPerson = (id: string) => { onChange(reset({ sel: [...s.sel, id] })); setQ(''); };
  const addNew = () => { const id = addPerson(q); pickPerson(id); };
  const Wrap = embedded ? View : Card;
  return (
    <Wrap style={embedded ? { paddingVertical: 15, gap: 12 } : { paddingVertical: 14, paddingHorizontal: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>{embedded ? <Txt v="body" color="muted" style={{ fontSize: 15 }}>Split with friends</Txt> : <><Txt v="semi">Split with friends</Txt><Txt v="caption" color="muted">Track who owes you</Txt></>}</View>
        <Pressable onPress={() => onChange(reset({ on: !s.on }))} accessibilityRole="switch" accessibilityState={{ checked: s.on }} accessibilityLabel="Split with friends" style={{ width: 46, height: 28, borderRadius: 14, backgroundColor: s.on ? t.accent : t.surface2, borderWidth: 1, borderColor: s.on ? t.accent : t.line, justifyContent: 'center', paddingHorizontal: 3, alignItems: s.on ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: s.on ? t.onAccent : t.muted }} />
        </Pressable>
      </View>
      {s.on && (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {[1, 2, 3].map(n => <View key={n} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: n <= step ? t.accent : t.line }} />)}
          </View>
          <Txt v="label" color="muted">Step {step} of 3 · {['Who is in', 'How to divide', 'Review'][step - 1]}</Txt>
          {step === 1 && (
            <>
          {s.sel.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {s.sel.map(id => (
                <Pressable key={id} onPress={() => toggle(id)} accessibilityRole="button" accessibilityLabel={`Remove ${nameOf(id)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingLeft: 12, paddingRight: 8, borderRadius: 999, backgroundColor: t.accentSoft, borderWidth: 1, borderColor: t.accent }}>
                  <Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>{nameOf(id)}</Txt><Icon name="x" size={14} color={t.accent} />
                </Pressable>
              ))}
            </View>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 12, backgroundColor: t.surface2, paddingHorizontal: 12 }}>
            <Icon name="search" size={16} color={t.muted} />
            <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => (canAdd ? addNew() : matches[0] && pickPerson(matches[0].id))} placeholder="Search or add a friend" placeholderTextColor={t.muted} accessibilityLabel="Search or add a friend" returnKeyType="done"
              style={{ flex: 1, fontFamily: t.font.medium, fontSize: 15, color: t.text, ...noOutline }} />
          </View>
          {(matches.length > 0 || canAdd) && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {matches.map(p => (
                <Pressable key={p.id} onPress={() => pickPerson(p.id)} accessibilityRole="button" accessibilityLabel={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingLeft: 5, paddingRight: 13, borderRadius: 999, borderWidth: 1, borderColor: t.line }}>
                  <Avatar name={p.name} size={28} /><Txt v="label" style={{ fontFamily: t.font.semi }}>{p.name}</Txt>
                </Pressable>
              ))}
              {canAdd && (
                <Pressable onPress={addNew} accessibilityRole="button" accessibilityLabel={`Add ${q.trim()}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: t.accentSoft }}>
                  <Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add “{q.trim()}”</Txt>
                </Pressable>
              )}
            </View>
          )}
            </>
          )}
          {s.sel.length > 0 && (
            <>
              {step === 2 && <Segmented<SplitMode> options={[{ key: 'equal', label: 'Equal' }, { key: 'exact', label: 'Exact' }, { key: 'shares', label: 'Shares' }]} value={s.mode} onChange={setMode} />}
              {step === 2 && <View style={{ backgroundColor: t.surface2, borderRadius: 14, paddingHorizontal: 12 }}>
                {ids.map((id, i) => (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 58, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                    <Avatar name={nameOf(id)} size={28} />
                    <View style={{ flex: 1 }}>
                      <Txt v="semi" numberOfLines={1}>{nameOf(id)}</Txt>
                      {(s.payer ?? 'me') === id && <Txt v="caption" color="accent" style={{ fontSize: 11 }}>Paid the bill</Txt>}
                    </View>
                    <View style={{ height: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                    {s.mode === 'shares' && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Pressable onPress={() => bump(id, -1)} accessibilityLabel={`Decrease ${nameOf(id)} share`} hitSlop={6} style={{ width: 26, height: 26, borderRadius: 8, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="minus" size={13} color={t.text} /></Pressable>
                        <Txt v="semi" style={{ width: 22, textAlign: 'center' }}>{s.weights[id] ?? 1}</Txt>
                        <Pressable onPress={() => bump(id, 1)} accessibilityLabel={`Increase ${nameOf(id)} share`} hitSlop={6} style={{ width: 26, height: 26, borderRadius: 8, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={13} color={t.text} /></Pressable>
                      </View>
                    )}
                    {s.mode === 'exact' ? (
                      <TextInput value={s.exact[id] ?? ''} onChangeText={v => onChange({ ...s, exact: { ...s.exact, [id]: v.replace(/[^0-9]/g, '') } })} keyboardType="number-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel={`${nameOf(id)} amount`}
                        style={{ width: 88, height: 36, backgroundColor: t.surface, borderRadius: 10, paddingHorizontal: 10, textAlign: 'right', fontFamily: t.font.semi, color: t.text, ...noOutline }} />
                    ) : <Txt v="semi" color={total ? 'text' : 'muted'} style={{ minWidth: 64, textAlign: 'right' }}>{inr(amounts[i])}</Txt>}
                    </View>
                  </View>
                ))}
              </View>}
              {step === 2 && <Txt v="label" color={s.mode === 'exact' && diff !== 0 ? 'warn' : 'muted'} style={{ height: 18 }}>{s.mode === 'exact' ? (diff > 0 ? `${inr(diff)} left to assign` : diff < 0 ? `${inr(-diff)} over the total` : 'Amounts add up to the total') : s.mode === 'shares' ? 'Use + and − to weight each share' : 'Everyone pays the same share'}</Txt>}
              {step === 3 && <>
              <Pressable onPress={() => setPaying(true)} accessibilityRole="button" accessibilityLabel="Paid by" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt v="caption" color="muted" style={{ fontSize: 14 }}>Paid by</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Txt v="semi" color="accent">{nameOf(s.payer ?? 'me')}</Txt><Icon name="chevron-down" size={16} color={t.accent} /></View>
              </Pressable>
              <View style={{ backgroundColor: t.accentSoft, borderRadius: 14, padding: 14, gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <Txt v="label" color="accent">Your share</Txt><Txt v="value" color="accent">{inr(mine)}</Txt>
                </View>
                <Txt v="caption" color="muted">{s.payer ? `You owe ${payerName} ${inr(mine)}` : `${s.sel.map(nameOf).join(', ')} owe${s.sel.length === 1 ? 's' : ''} you ${inr(owedToMe)}`}{total && !s.payer ? ` · ${inr(total)} leaves your account` : ''}</Txt>
              </View>
              </>}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                {step > 1 ? <Pressable onPress={() => go((step - 1) as 1 | 2)} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8}><Txt v="semi" color="muted">Back</Txt></Pressable> : <View />}
                {step < 3 && <Pressable onPress={() => go((step + 1) as 2 | 3)} disabled={!canNext} accessibilityRole="button" accessibilityLabel="Next" style={{ height: 38, paddingHorizontal: 20, borderRadius: 12, backgroundColor: t.accent, justifyContent: 'center', opacity: canNext ? 1 : 0.35 }}><Txt v="semi" style={{ color: t.onAccent }}>Next</Txt></Pressable>}
              </View>
            </>
          )}
        </>
      )}
      <Popup visible={paying} onClose={() => setPaying(false)} title="Paid by">
        {ids.map(id => (
          <Pressable key={id} onPress={() => { onChange({ ...s, payer: id === 'me' ? null : id }); setPaying(false); }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <Avatar name={nameOf(id)} size={32} /><Txt v="semi" style={{ flex: 1 }}>{nameOf(id)}</Txt>{(s.payer ?? 'me') === id && <Icon name="check" size={18} color={t.accent} />}
          </Pressable>
        ))}
      </Popup>
    </Wrap>
  );
}
