import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { myShare, txnsIn } from '../../src/domain/calc';
import { dayLabel, monthBounds, mShort, shiftMonth } from '../../src/domain/dates';
import type { Txn } from '../../src/domain/types';
import { usePeriod } from '../../src/lib/usePeriod';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { PeriodStepper } from '../../src/ui/PeriodStepper';
import { TxnRow } from '../../src/ui/TxnRow';
import { Card } from '../../src/ui/Card';
import { Paged } from '../../src/ui/Paged';

export default function Transactions() {
  const t = useTheme(); const router = useRouter(); const { txns } = useStore();
  const { anchor, setAnchor } = usePeriod('/transactions'); // monthly only; resets to the current month on tab change
  const [a, z] = monthBounds(anchor);

  const month = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const list = useMemo(() => [...month].sort((p, r) => (r.date + r.time).localeCompare(p.date + p.time)), [month]);
  const groups = useMemo(() => {
    const m = new Map<string, Txn[]>();
    list.forEach(x => m.set(x.date, [...(m.get(x.date) ?? []), x]));
    return [...m.entries()];
  }, [list]);
  // Everything listed here counts, loans included, so the totals match the rows. Insights and Home still leave loans out.
  const sum = (items: Txn[], type: 'income' | 'expense') => items.filter(x => x.type === type).reduce((n, x) => n + myShare(x), 0);

  return (
    <Screen rule ruleGap={4} onSwipePrev={() => setAnchor(shiftMonth(anchor, -1))} onSwipeNext={() => setAnchor(shiftMonth(anchor, 1))} header={(
      <View style={{ paddingBottom: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Transactions</Txt>
          <Pressable onPress={() => router.push('/search')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Search" style={{ padding: 8 }}><Icon name="search" size={22} color={t.text} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 34 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexShrink: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Txt v="label" color="income" style={{ fontSize: 13 }}>↓</Txt><Amt value={sum(month, 'income')} v="label" color="muted" style={{ fontSize: 13 }} /></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Txt v="label" color="expense" style={{ fontSize: 13 }}>↑</Txt><Amt value={sum(month, 'expense')} v="label" color="muted" style={{ fontSize: 13 }} /></View>
          </View>
          <PeriodStepper minWidth={64} label={mShort(anchor)} onPrev={() => setAnchor(shiftMonth(anchor, -1))} onNext={() => setAnchor(shiftMonth(anchor, 1))} />
        </View>
      </View>
    )}>
      {!txns.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="list" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 20 }}>No transactions yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Record income, expenses and transfers as they happen. Everything stays on this device.</Txt>
        </View>
      ) : !list.length ? (
        <View style={{ alignItems: 'center', gap: 8, paddingTop: 50, paddingHorizontal: 20 }}>
          <Icon name="list" size={26} color={t.muted} />
          <Txt v="h">Nothing this month</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>Step to another month to see more.</Txt>
        </View>
      ) : (
        <View>
          <Paged items={groups} resetKey={anchor} page={31}>{shown => shown.map(([date, items], gi) => (
            <View key={date} style={{ marginTop: gi === 0 ? 0 : 26, gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 }}>
                <Txt v="body" style={{ fontFamily: t.font.bold, fontSize: 15 }}>{dayLabel(date, TODAY)}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Amt value={sum(items, 'expense')} v="label" color="expense" style={{ fontSize: 13 }} />
                  {sum(items, 'income') > 0 && (
                    <>
                      <Txt v="caption" color="muted">·</Txt>
                      <Amt value={sum(items, 'income')} v="label" color="income" style={{ fontSize: 13 }} />
                    </>
                  )}
                </View>
              </View>
              <Card style={{ paddingVertical: 0, paddingHorizontal: 14 }}>
                {items.map((x, i) => <TxnRow key={x.id} tx={x} meta="category" last={i === items.length - 1} />)}
              </Card>
            </View>
          ))}</Paged>
        </View>
      )}
    </Screen>
  );
}
