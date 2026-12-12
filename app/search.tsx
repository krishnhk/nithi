import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { TODAY } from '../src/domain/clock';
import { myShare } from '../src/domain/calc';
import { dayLabel } from '../src/domain/dates';
import type { Txn } from '../src/domain/types';
import { goBack } from '../src/lib/nav';
import { Screen } from '../src/ui/Screen';
import { Txt } from '../src/ui/Txt';
import { Amt } from '../src/ui/Amt';
import { Icon } from '../src/ui/Icon';
import { TxnRow } from '../src/ui/TxnRow';
import { Card } from '../src/ui/Card';
import { noOutline } from '../src/ui/TextField';
import { inr } from '../src/ui/format';

/** Search across every month: title, note, category, account, friend, tag and amount. Slides in from the Transactions tab. */
export default function Search() {
  const t = useTheme(); const router = useRouter(); const { txns, categories, accounts, people } = useStore();
  const [q, setQ] = useState(''); const needle = q.trim().toLowerCase();
  const found = useMemo(() => {
    if (!needle) return [];
    const cat = (id: string | null) => { const c = categories.find(x => x.id === id), p = c?.parentId ? categories.find(x => x.id === c.parentId) : null; return `${c?.name ?? ''} ${p?.name ?? ''}`; };
    return txns.filter(x => [x.title, x.note, cat(x.categoryId), accounts.find(k => k.id === x.accountId)?.name ?? '', people.find(k => k.id === x.loanWith)?.name ?? '', (x.tags ?? []).join(' '), String(x.amount), inr(x.amount)].join(' ').toLowerCase().includes(needle))
      .sort((p, r) => (r.date + r.time).localeCompare(p.date + p.time));
  }, [txns, categories, accounts, people, needle]);
  const groups = useMemo(() => {
    const m = new Map<string, Txn[]>();
    found.forEach(x => m.set(x.date, [...(m.get(x.date) ?? []), x]));
    return [...m.entries()];
  }, [found]);
  const sum = (items: Txn[], type: 'income' | 'expense') => items.filter(x => x.type === type).reduce((n, x) => n + myShare(x), 0);

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Pressable onPress={() => goBack(router)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back" style={{ padding: 6 }}><Icon name="arrow-left" size={22} color={t.text} /></Pressable>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, height: 46 }}>
        <Icon name="search" size={18} color={t.muted} />
        <TextInput value={q} onChangeText={setQ} autoFocus placeholder="Search transactions" placeholderTextColor={t.muted} accessibilityLabel="Search transactions" autoCapitalize="none" autoCorrect={false} returnKeyType="search"
          style={[{ flex: 1, minWidth: 0, fontFamily: t.font.medium, fontSize: 16, color: t.text, padding: 0 }, noOutline]} />
        {q ? <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear"><Icon name="x" size={17} color={t.muted} /></Pressable> : null}
      </View>
    </View>
  );

  return (
    <Screen header={header}>
      {!needle ? (
        <View style={{ alignItems: 'center', gap: 8, paddingTop: 60, paddingHorizontal: 24 }}>
          <Icon name="search" size={26} color={t.muted} />
          <Txt v="h">Search all your transactions</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>By title, note, category, tag, account, friend or amount. Every month is included.</Txt>
        </View>
      ) : !found.length ? (
        <View style={{ alignItems: 'center', gap: 8, paddingTop: 60, paddingHorizontal: 24 }}>
          <Icon name="search" size={26} color={t.muted} />
          <Txt v="h">No matches</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>Try a different word or amount.</Txt>
        </View>
      ) : (
        <View style={{ gap: 4 }}>
          <Txt v="caption" color="muted" style={{ paddingHorizontal: 2 }}>{found.length} result{found.length === 1 ? '' : 's'}</Txt>
          {groups.map(([date, items], gi) => (
            <View key={date} style={{ marginTop: gi === 0 ? 8 : 22, gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 }}>
                <Txt v="body" style={{ fontFamily: t.font.bold, fontSize: 15 }}>{dayLabel(date, TODAY)}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Amt value={sum(items, 'expense')} v="label" color="expense" style={{ fontSize: 12.5 }} />
                  {sum(items, 'income') > 0 && (<><Txt v="caption" color="muted">·</Txt><Amt value={sum(items, 'income')} v="label" color="income" style={{ fontSize: 12.5 }} /></>)}
                </View>
              </View>
              <Card style={{ paddingVertical: 0, paddingHorizontal: 14 }}>
                {items.map((x, i) => <TxnRow key={x.id} tx={x} meta="category" last={i === items.length - 1} />)}
              </Card>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
