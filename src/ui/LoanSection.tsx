import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { Card } from './Card';
import { Txt } from './Txt';
import { Icon } from './Icon';
import { Avatar } from './Avatar';
import { inr } from './format';
import { noOutline } from './TextField';

export interface LoanState { on: boolean; personId: string | null }
export const emptyLoan: LoanState = { on: false, personId: null };

/** "Lent to a friend" (on an Expense) or "Borrowed from a friend" (on an Income). Stays out of reports. */
export function LoanSection({ kind, value: s, onChange, total }: { kind: 'expense' | 'income'; value: LoanState; onChange: (s: LoanState) => void; total: number }) {
  const t = useTheme(); const { people, addPerson } = useStore(); const [q, setQ] = useState('');
  const lend = kind === 'expense', who = people.find(p => p.id === s.personId);
  const needle = q.trim().toLowerCase();
  const matches = people.filter(p => p.id !== s.personId && p.name.toLowerCase().includes(needle)).slice(0, 6);
  const canAdd = needle.length > 0 && !people.some(p => p.name.toLowerCase() === needle);
  const pick = (id: string) => { onChange({ on: true, personId: id }); setQ(''); };
  return (
    <Card style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 12 }}>
      <Txt v="label" color="muted">{lend ? 'Lent to' : 'Borrowed from'}</Txt>
      {(
        <>
          {who && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={who.name} size={44} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt v="h" numberOfLines={1}>{who.name}</Txt>
                <Txt v="caption" style={{ color: lend ? t.accent : t.warn }} numberOfLines={1}>{total > 0 ? (lend ? `Will owe you ${inr(total)}` : `You will owe ${inr(total)}`) : (lend ? 'Will owe you' : 'You will owe')}</Txt>
              </View>
              <Pressable onPress={() => onChange({ on: true, personId: null })} accessibilityRole="button" accessibilityLabel={`Change ${who.name}`} hitSlop={8}><Txt v="semi" color="accent">Change</Txt></Pressable>
            </View>
          )}
          {!who && (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 12, backgroundColor: t.surface2, paddingHorizontal: 12 }}>
                <Icon name="search" size={16} color={t.muted} />
                <TextInput value={q} onChangeText={setQ} onSubmitEditing={() => (canAdd ? pick(addPerson(q)) : matches[0] && pick(matches[0].id))} placeholder="Search or add a friend" placeholderTextColor={t.muted} accessibilityLabel="Search or add a friend" returnKeyType="done"
                  style={{ flex: 1, fontFamily: t.font.medium, fontSize: 15, color: t.text, ...noOutline }} />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {matches.map(p => (
                  <Pressable key={p.id} onPress={() => pick(p.id)} accessibilityRole="button" accessibilityLabel={p.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingLeft: 5, paddingRight: 13, borderRadius: 999, borderWidth: 1, borderColor: t.line }}>
                    <Avatar name={p.name} size={28} /><Txt v="label" style={{ fontFamily: t.font.semi }}>{p.name}</Txt>
                  </Pressable>
                ))}
                {canAdd && (
                  <Pressable onPress={() => pick(addPerson(q))} accessibilityRole="button" accessibilityLabel={`Add ${q.trim()}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 999, backgroundColor: t.accentSoft }}>
                    <Icon name="plus" size={15} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Add “{q.trim()}”</Txt>
                  </Pressable>
                )}
              </View>
            </>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: t.line }}>
            <Icon name="info" size={13} color={t.muted} /><Txt v="caption" color="muted" style={{ flex: 1, fontSize: 12 }}>Not counted in income or expense reports</Txt>
          </View>
        </>
      )}
    </Card>
  );
}
