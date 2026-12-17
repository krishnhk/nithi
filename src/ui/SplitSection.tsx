import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { equalSplit, exactDiff, SplitMode, weightedSplit } from '../domain/split';
import { Card } from './Card';
import { Txt } from './Txt';
import { picked } from './picked';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { Popup } from './Popup';
import { Segmented } from './Segmented';
import { inr } from './format';
import { noOutline } from './TextField';

export interface SplitState { on: boolean; sel: string[]; payer: string | null; mode: SplitMode; weights: Record<string, number>; exact: Record<string, string> }
export const emptySplit: SplitState = { on: false, sel: [], payer: null, mode: 'equal', weights: {}, exact: {} };

/** Each participant's share, to the paisa: index 0 is me, then `sel` in order. */
export function splitAmounts(s: SplitState, total: number): number[] {
  const ids = ['me', ...s.sel];
  if (s.mode === 'exact') return ids.map(id => Math.round((Number(s.exact[id]) || 0) * 100) / 100);
  if (s.mode === 'shares') return weightedSplit(total, ids.map(id => s.weights[id] ?? 1));
  return equalSplit(total, ids.length);
}
export const splitValid = (s: SplitState, total: number) => !s.on || (s.sel.length > 0 && total > 0 && (s.mode !== 'exact' || exactDiff(total, splitAmounts(s, total)) === 0));

/** "Split with people": who paid, who shares it, and how to divide it. Controlled by the transaction form. */
export function SplitSection({ value: s, onChange, total, hasAccount, embedded }: { value: SplitState; onChange: (s: SplitState) => void; total: number; hasAccount: boolean; embedded?: boolean }) {
  const t = useTheme(); const { people, addPerson } = useStore();
  const [paying, setPaying] = useState(false), [q, setQ] = useState('');
  const nameOf = (id: string) => (id === 'me' ? 'You' : people.find(p => p.id === id)?.name ?? '');
  const ids = ['me', ...s.sel], amounts = splitAmounts(s, total), diff = exactDiff(total, amounts);
  const reset = (n: Partial<SplitState>): SplitState => ({ ...s, ...n, ...((n.sel || n.on === false) && s.mode === 'exact' ? { mode: 'equal' as const } : {}) });
  const toggle = (id: string) => { const sel = s.sel.includes(id) ? s.sel.filter(x => x !== id) : [...s.sel, id]; onChange(reset({ sel, payer: s.payer === id && !sel.includes(id) ? null : s.payer })); };
  const setMode = (mode: SplitMode) => onChange(mode === 'exact' ? { ...s, mode, exact: Object.fromEntries(ids.map((id, i) => [id, String(equalSplit(total, ids.length)[i])])) } : { ...s, mode });
  const bump = (id: string, d: number) => onChange({ ...s, weights: { ...s.weights, [id]: Math.min(9, Math.max(1, (s.weights[id] ?? 1) + d)) } });
  const needle = q.trim().toLowerCase();
  const matches = people.filter(p => !s.sel.includes(p.id) && p.name.toLowerCase().includes(needle)).slice(0, 6);
  // Offer "Add" only from three characters, and only when nothing matches.
  const canAdd = needle.length >= 3 && matches.length === 0 && !people.some(p => p.name.toLowerCase() === needle);
  const pickPerson = (id: string) => { onChange(reset({ sel: [...s.sel, id] })); setQ(''); };
  const addNew = () => { const id = addPerson(q); pickPerson(id); };
  const Wrap = embedded ? View : Card;
  return (
    <Wrap style={embedded ? { paddingVertical: 15, gap: 16 } : { paddingVertical: 14, paddingHorizontal: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>{embedded ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="users" size={18} color={t.muted} /><Txt v="h">Split with people</Txt></View> : <><Txt v="semi">Split with people</Txt><Txt v="caption" color="muted">Track who owes you</Txt></>}</View>
        <Pressable onPress={() => onChange(reset({ on: !s.on }))} hitSlop={10} accessibilityRole="switch" accessibilityState={{ checked: s.on }} accessibilityLabel="Split with people" style={{ width: 46, height: 28, borderRadius: 14, backgroundColor: s.on ? t.accent : t.surface2, borderWidth: 1, borderColor: s.on ? t.accent : t.line, justifyContent: 'center', paddingHorizontal: 3, alignItems: s.on ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: s.on ? t.onAccent : t.muted }} />
        </Pressable>
      </View>
      {s.on && (
        <>
          {(
            <>
          {(
              <Pressable onPress={() => setPaying(true)} hitSlop={4} disabled={!s.sel.length} accessibilityRole="button" accessibilityLabel="Paid by" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
                <Txt v="caption" color="muted" style={{ fontSize: 14 }}>Paid by</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Txt v="semi" color="accent">{nameOf(s.payer ?? 'me')}</Txt>{s.sel.length ? <Icon name="chevron-down" size={16} color={t.accent} /> : null}</View>
              </Pressable>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 12, backgroundColor: t.surface2, paddingHorizontal: 12 }}>
            <Icon name="search" size={16} color={t.muted} />
            <TextInput maxFontSizeMultiplier={1.3} value={q} onChangeText={setQ} onSubmitEditing={() => (canAdd ? addNew() : matches[0] && pickPerson(matches[0].id))} placeholder="Search or add a person" placeholderTextColor={t.muted} accessibilityLabel="Search or add a person" returnKeyType="done"
              style={{ flex: 1, fontFamily: t.font.medium, fontSize: 15, color: t.text, ...noOutline }} />
            {canAdd ? <Pressable onPress={addNew} accessibilityRole="button" accessibilityLabel={`Add ${q.trim()}`} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 30, paddingHorizontal: 12, borderRadius: 999, backgroundColor: t.accentSoft }}><Icon name="plus" size={14} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add</Txt></Pressable> : null}
          </View>
          {needle.length > 0 && matches.length > 0 && (
            <View>
              {matches.map((p, i) => (
                <Pressable key={p.id} onPress={() => pickPerson(p.id)} accessibilityRole="button" accessibilityLabel={`Add ${p.name}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  <Avatar name={p.name} size={24} /><Txt v="semi" style={{ flex: 1 }}>{p.name}</Txt><Icon name="plus" size={16} color={t.accent} />
                </Pressable>
              ))}
            </View>
          )}
            </>
          )}
          {s.sel.length > 0 && (
            <>
              {<Segmented<SplitMode> compact options={[{ key: 'equal', label: 'Equal' }, { key: 'exact', label: 'Exact' }, { key: 'shares', label: 'Shares' }]} value={s.mode} onChange={setMode} />}
              {<View>
                {ids.map((id, i) => (
                  <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50 }}>
                    {id !== 'me' ? <Pressable onPress={() => toggle(id)} accessibilityRole="button" accessibilityLabel={`Remove ${nameOf(id)}`} hitSlop={10} style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: t.danger, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 8, height: 3, borderRadius: 1.5, backgroundColor: '#000000' }} /></Pressable> : <View style={{ width: 18 }} />}
                    <View style={{ flex: 1 }}>
                      <Txt v="semi" numberOfLines={1}>{nameOf(id)}</Txt>
                    </View>
                    <View style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
                    {s.mode === 'shares' && (
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Pressable onPress={() => bump(id, -1)} accessibilityLabel={`Decrease ${nameOf(id)} share`} hitSlop={6} style={{ width: 26, height: 26, borderRadius: 8, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="minus" size={13} color={t.text} /></Pressable>
                        <Txt v="semi" style={{ width: 22, textAlign: 'center' }}>{s.weights[id] ?? 1}</Txt>
                        <Pressable onPress={() => bump(id, 1)} accessibilityLabel={`Increase ${nameOf(id)} share`} hitSlop={6} style={{ width: 26, height: 26, borderRadius: 8, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={13} color={t.text} /></Pressable>
                      </View>
                    )}
                    {s.mode === 'exact' ? (
                      <TextInput maxFontSizeMultiplier={1.3} value={s.exact[id] ?? ''} onChangeText={v => onChange({ ...s, exact: { ...s.exact, [id]: v.replace(/[^0-9.]/g, '') } })} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel={`${nameOf(id)} amount`}
                        style={{ width: 88, height: 36, backgroundColor: t.surface, borderRadius: 10, paddingHorizontal: 10, textAlign: 'right', fontFamily: t.font.semi, color: t.text, ...noOutline }} />
                    ) : <Txt v="semi" color={total ? 'text' : 'muted'} style={{ minWidth: 64, textAlign: 'right' }}>{inr(amounts[i])}</Txt>}
                    </View>
                  </View>
                ))}
              </View>}
              {s.mode === 'exact' && diff !== 0 && <Txt v="label" color="warn" style={{ height: 18 }}>{diff > 0 ? `${inr(diff)} left to assign` : `${inr(-diff)} over the total`}</Txt>}
            </>
          )}
        </>
      )}
      <Popup visible={paying} onClose={() => setPaying(false)} title="Paid by">
        {ids.map((id, i) => (
          <Pressable key={id} onPress={() => { onChange({ ...s, payer: id === 'me' ? null : id }); setPaying(false); }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: i < ids.length - 1 ? 1 : 0, borderBottomColor: t.line, ...picked(t, (s.payer ?? 'me') === id) }}>
            <Avatar name={nameOf(id)} size={32} /><Txt v="semi" style={{ flex: 1 }}>{nameOf(id)}</Txt>
          </Pressable>
        ))}
      </Popup>
    </Wrap>
  );
}
