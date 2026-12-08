import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { equalSplit, exactDiff, SplitMode, weightedSplit } from '../domain/split';
import { Card } from './Card';
import { Txt } from './Txt';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Popup } from './Popup';
import { Segmented } from './Segmented';
import { inr } from './format';
import { noOutline } from './TextField';

export interface SplitState { on: boolean; sel: string[]; payer: string | null; mode: SplitMode; weights: Record<string, number>; exact: Record<string, string> }
export const emptySplit: SplitState = { on: false, sel: [], payer: null, mode: 'equal', weights: {}, exact: {} };

/** Each participant's share in whole rupees: index 0 is me, then `sel` in order. */
export function splitAmounts(s: SplitState, total: number): number[] {
  const ids = ['me', ...s.sel];
  if (s.mode === 'exact') return ids.map(id => Math.floor(Number(s.exact[id]) || 0));
  if (s.mode === 'shares') return weightedSplit(total, ids.map(id => s.weights[id] ?? 1));
  return equalSplit(total, ids.length);
}
export const splitValid = (s: SplitState, total: number) => !s.on || (s.sel.length > 0 && total > 0 && (s.mode !== 'exact' || exactDiff(total, splitAmounts(s, total)) === 0));

function Chip({ label, on, onPress, dashed }: { label: string; on?: boolean; onPress: () => void; dashed?: boolean }) {
  const t = useTheme();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={{ height: 34, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderStyle: dashed ? 'dashed' : 'solid', borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accentSoft : t.surface, justifyContent: 'center' }}><Txt v="label" color={on ? 'accent' : dashed ? 'muted' : 'text'} style={{ fontFamily: t.font.semi }}>{label}</Txt></Pressable>;
}

/** "Split with friends": who paid, who shares it, and how to divide it. Controlled by the transaction form. */
export function SplitSection({ value: s, onChange, total, hasAccount }: { value: SplitState; onChange: (s: SplitState) => void; total: number; hasAccount: boolean }) {
  const t = useTheme(); const { people, addPerson } = useStore();
  const [adding, setAdding] = useState(false), [name, setName] = useState('');
  const nameOf = (id: string) => (id === 'me' ? 'You' : people.find(p => p.id === id)?.name ?? '');
  const ids = ['me', ...s.sel], amounts = splitAmounts(s, total), mine = amounts[0], diff = exactDiff(total, amounts);
  const reset = (n: Partial<SplitState>): SplitState => ({ ...s, ...n, ...((n.sel || n.on === false) && s.mode === 'exact' ? { mode: 'equal' as const } : {}) });
  const toggle = (id: string) => { const sel = s.sel.includes(id) ? s.sel.filter(x => x !== id) : [...s.sel, id]; onChange(reset({ sel, payer: s.payer === id && !sel.includes(id) ? null : s.payer })); };
  const setMode = (mode: SplitMode) => onChange(mode === 'exact' ? { ...s, mode, exact: Object.fromEntries(ids.map((id, i) => [id, String(equalSplit(total, ids.length)[i])])) } : { ...s, mode });
  const bump = (id: string, d: number) => onChange({ ...s, weights: { ...s.weights, [id]: Math.min(9, Math.max(1, (s.weights[id] ?? 1) + d)) } });
  const owedToMe = amounts.slice(1).reduce((a, b) => a + b, 0), payerName = s.payer ? nameOf(s.payer) : '';
  const addNew = () => { const n = name.trim(); if (n) { const id = addPerson(n); if (!s.sel.includes(id)) onChange(reset({ sel: [...s.sel, id] })); } setName(''); setAdding(false); };
  return (
    <Card style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}><Txt v="semi">Split with friends</Txt><Txt v="caption" color="muted">Track who owes you</Txt></View>
        <Pressable onPress={() => onChange(reset({ on: !s.on }))} accessibilityRole="switch" accessibilityState={{ checked: s.on }} accessibilityLabel="Split with friends" style={{ width: 46, height: 28, borderRadius: 14, backgroundColor: s.on ? t.accent : t.surface2, borderWidth: 1, borderColor: s.on ? t.accent : t.line, justifyContent: 'center', paddingHorizontal: 3, alignItems: s.on ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: s.on ? t.onAccent : t.muted }} />
        </Pressable>
      </View>
      {s.on && (
        <>
          <View style={{ gap: 8 }}>
            <Txt v="label" color="muted">Split with</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {people.map(p => <Chip key={p.id} label={p.name} on={s.sel.includes(p.id)} onPress={() => toggle(p.id)} />)}
              <Chip label="+ New" dashed onPress={() => setAdding(true)} />
            </View>
          </View>
          {s.sel.length > 0 && (
            <>
              <View style={{ gap: 8 }}>
                <Txt v="label" color="muted">Paid by</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{ids.map(id => <Chip key={id} label={nameOf(id)} on={(s.payer ?? 'me') === id} onPress={() => onChange({ ...s, payer: id === 'me' ? null : id })} />)}</View>
              </View>
              <Segmented<SplitMode> options={[{ key: 'equal', label: 'Equal' }, { key: 'exact', label: 'Exact' }, { key: 'shares', label: 'Shares' }]} value={s.mode} onChange={setMode} />
              <View>
                {ids.map((id, i) => (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
                    <Avatar name={nameOf(id)} size={30} />
                    <Txt v="semi" style={{ flex: 1 }} numberOfLines={1}>{nameOf(id)}</Txt>
                    {s.mode === 'shares' && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Pressable onPress={() => bump(id, -1)} accessibilityLabel={`Decrease ${nameOf(id)} share`} hitSlop={6} style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="minus" size={14} color={t.text} /></Pressable>
                        <Txt v="semi" style={{ width: 24, textAlign: 'center' }}>{s.weights[id] ?? 1}</Txt>
                        <Pressable onPress={() => bump(id, 1)} accessibilityLabel={`Increase ${nameOf(id)} share`} hitSlop={6} style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={14} color={t.text} /></Pressable>
                      </View>
                    )}
                    {s.mode === 'exact' ? (
                      <TextInput value={s.exact[id] ?? ''} onChangeText={v => onChange({ ...s, exact: { ...s.exact, [id]: v.replace(/[^0-9]/g, '') } })} keyboardType="number-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel={`${nameOf(id)} amount`}
                        style={{ width: 90, height: 38, borderWidth: 1, borderColor: t.line, borderRadius: 10, paddingHorizontal: 10, textAlign: 'right', fontFamily: t.font.semi, color: t.text, ...noOutline }} />
                    ) : <Txt v="semi" style={{ minWidth: 70, textAlign: 'right' }}>{inr(amounts[i])}</Txt>}
                  </View>
                ))}
                {s.mode === 'exact' && diff !== 0 && <View style={{ backgroundColor: t.warnSoft, borderRadius: 10, padding: 10, marginTop: 4 }}><Txt v="label" color="warn">{diff > 0 ? `${inr(diff)} left to assign` : `${inr(-diff)} over the total`}</Txt></View>}
              </View>
              <View style={{ gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: t.line }}>
                {([['Your share', inr(mine)], [s.payer ? `You owe ${payerName}` : 'Others owe you', inr(s.payer ? mine : owedToMe)], ['Account', s.payer ? 'No change' : hasAccount ? `−${inr(total)}` : '—']] as const).map(([k, v]) => (
                  <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt v="caption" color="muted" style={{ fontSize: 14 }}>{k}</Txt><Txt v="semi" style={{ fontSize: 14 }}>{v}</Txt></View>
                ))}
                <Txt v="caption" color="muted">Counts {inr(mine)} in your reports, not the full {inr(total)}.</Txt>
              </View>
            </>
          )}
        </>
      )}
      <Popup visible={adding} onClose={() => setAdding(false)} title="Add person">
        <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={t.muted} accessibilityLabel="Name" autoFocus onSubmitEditing={addNew}
          style={{ fontFamily: t.font.medium, fontSize: 16, color: t.text, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 14, height: 48, marginBottom: 14, ...noOutline }} />
        <View style={{ paddingBottom: 8 }}><Button label="Add" disabled={!name.trim()} onPress={addNew} /></View>
      </Popup>
    </Card>
  );
}
