import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { myShare, txnsIn } from '../../src/domain/calc';
import { dayLabel, monthBounds, monthOf, mShort, shiftMonth } from '../../src/domain/dates';
import type { Txn } from '../../src/domain/types';
import { usePeriod } from '../../src/lib/usePeriod';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { PeriodStepper } from '../../src/ui/PeriodStepper';
import { TxnRow } from '../../src/ui/TxnRow';
import { Card } from '../../src/ui/Card';
import { noOutline } from '../../src/ui/TextField';
import { inr } from '../../src/ui/format';

export default function Transactions() {
  const t = useTheme(); const { txns, categories, accounts, people } = useStore();
  const [searching, setSearching] = useState(false), [q, setQ] = useState('');
  useFocusEffect(useCallback(() => () => { setSearching(false); setQ(''); }, [])); // leaving the tab closes the search
  const needle = q.trim().toLowerCase(), active = searching && needle.length > 0;
  const { anchor, setAnchor } = usePeriod('/transactions'); // monthly only; resets to the current month on tab change
  const [a, z] = monthBounds(anchor);

  const month = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const found = useMemo(() => { // a search looks through every month, in notes, titles, categories, accounts, tags, friends and amounts
    if (!needle) return [];
    const cat = (id: string | null) => { const c = categories.find(x => x.id === id), p = c?.parentId ? categories.find(x => x.id === c.parentId) : null; return `${c?.name ?? ''} ${p?.name ?? ''}`; };
    return txns.filter(x => [x.title, x.note, cat(x.categoryId), accounts.find(k => k.id === x.accountId)?.name ?? '', people.find(k => k.id === x.loanWith)?.name ?? '', (x.tags ?? []).join(' '), String(x.amount), inr(x.amount)].join(' ').toLowerCase().includes(needle));
  }, [txns, categories, accounts, people, needle]);
  const list = useMemo(() => [...(active ? found : month)].sort((p, r) => (r.date + r.time).localeCompare(p.date + p.time)), [month, found, active]);
  const groups = useMemo(() => {
    const m = new Map<string, Txn[]>();
    list.forEach(x => m.set(x.date, [...(m.get(x.date) ?? []), x]));
    return [...m.entries()];
  }, [list]);
  // Everything listed here counts, loans included, so the totals match the rows. Insights and Home still leave loans out.
  const sum = (items: Txn[], type: 'income' | 'expense') => items.filter(x => x.type === type).reduce((n, x) => n + myShare(x), 0);

  return (
    <Screen rule ruleGap={4} onSwipePrev={() => setAnchor(shiftMonth(anchor, -1))} onSwipeNext={shiftMonth(anchor, 1) > monthOf(TODAY) ? undefined : () => setAnchor(shiftMonth(anchor, 1))} header={searching ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Txt v="title" style={{ fontSize: 17, letterSpacing: -0.4 }} numberOfLines={1}>Transactions</Txt>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.surface, borderRadius: 14, paddingHorizontal: 12, height: 40 }}>
        <Icon name="search" size={16} color={t.muted} />
        <TextInput value={q} onChangeText={setQ} autoFocus placeholder="Search" placeholderTextColor={t.muted} accessibilityLabel="Search transactions" autoCapitalize="none" autoCorrect={false} returnKeyType="search"
          style={[{ flex: 1, minWidth: 0, fontFamily: t.font.medium, fontSize: 15, color: t.text, padding: 0 }, noOutline]} />
        <Pressable onPress={() => { setQ(''); setSearching(false); }} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close search"><Icon name="x" size={17} color={t.muted} /></Pressable>
        </View>
      </View>
    ) : (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Transactions</Txt>
        <Pressable onPress={() => setSearching(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Search" style={{ padding: 8 }}><Icon name="search" size={22} color={t.text} /></Pressable>
      </View>
    )}>
      {active ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 }}>
          <Txt v="caption" color="muted">{found.length} result{found.length === 1 ? '' : 's'}, all months</Txt>
        </View>
      ) : (
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 5 }}><Txt v="caption" color="muted">In</Txt><Amt value={sum(month, 'income')} v="label" color="income" /></View>
          <View style={{ flexDirection: 'row', gap: 5 }}><Txt v="caption" color="muted">Out</Txt><Amt value={sum(month, 'expense')} v="label" color="expense" /></View>
        </View>
        <PeriodStepper minWidth={64} label={mShort(anchor)} onPrev={() => setAnchor(shiftMonth(anchor, -1))} onNext={() => setAnchor(shiftMonth(anchor, 1))} nextDisabled={shiftMonth(anchor, 1) > monthOf(TODAY)} />
      </View>
      )}

      {!txns.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="list" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>No transactions yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Record income, expenses and transfers as they happen. Everything stays on this device.</Txt>
        </View>
      ) : !list.length ? (
        <View style={{ alignItems: 'center', gap: 8, paddingTop: 50, paddingHorizontal: 20 }}>
          <Icon name="list" size={26} color={t.muted} />
          <Txt v="h">{active ? 'No matches' : 'Nothing this month'}</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>{active ? 'Try a different word or amount.' : 'Step to another month to see more.'}</Txt>
        </View>
      ) : (
        <View style={{ marginTop: 4 }}>
          {groups.map(([date, items], gi) => (
            <View key={date} style={{ marginTop: gi === 0 ? 4 : 26, gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 }}>
                <Txt v="body" style={{ fontFamily: t.font.bold, fontSize: 15 }}>{dayLabel(date, TODAY)}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Amt value={sum(items, 'expense')} v="label" color="expense" style={{ fontSize: 12.5 }} />
                  {sum(items, 'income') > 0 && (
                    <>
                      <Txt v="caption" color="muted">·</Txt>
                      <Amt value={sum(items, 'income')} v="label" color="income" style={{ fontSize: 12.5 }} />
                    </>
                  )}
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
