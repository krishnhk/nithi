import { useMemo } from 'react';
import { useTxnTab } from '../../src/store/txnTab';
import { View } from 'react-native';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { sumT, txnsIn } from '../../src/domain/calc';
import { dayLabel, monthBounds, monthOf, mShort, shiftMonth } from '../../src/domain/dates';
import type { Txn, TxnType } from '../../src/domain/types';
import { usePeriod } from '../../src/lib/usePeriod';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { PeriodStepper } from '../../src/ui/PeriodStepper';
import { Segmented } from '../../src/ui/Segmented';
import { TxnRow } from '../../src/ui/TxnRow';

const TABS: { key: TxnType; label: string }[] = [{ key: 'income', label: 'Income' }, { key: 'expense', label: 'Expense' }, { key: 'transfer', label: 'Transfer' }];

export default function Transactions() {
  const t = useTheme(); const { txns } = useStore();
  const { anchor, setAnchor } = usePeriod('/transactions'); // monthly only; resets to the current month on tab change
  const { type, setType } = useTxnTab();
  const [a, z] = monthBounds(anchor);

  const month = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const list = useMemo(() => month.filter(x => x.type === type).sort((p, r) => (r.date + r.time).localeCompare(p.date + p.time)), [month, type]);
  const groups = useMemo(() => {
    const m = new Map<string, Txn[]>();
    list.forEach(x => m.set(x.date, [...(m.get(x.date) ?? []), x]));
    return [...m.entries()];
  }, [list]);
  const shown = (n: number) => (type === 'expense' ? -n : n); // expenses negative, income positive, transfers neutral

  return (
    <Screen rule ruleGap={4} header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Transactions</Txt>}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 5 }}><Txt v="caption" color="muted">In</Txt><Amt value={sumT(month, 'income')} v="label" color="income" /></View>
          <View style={{ flexDirection: 'row', gap: 5 }}><Txt v="caption" color="muted">Out</Txt><Amt value={sumT(month, 'expense')} v="label" color="expense" /></View>
        </View>
        <PeriodStepper minWidth={64} label={mShort(anchor)} onPrev={() => setAnchor(shiftMonth(anchor, -1))} onNext={() => setAnchor(shiftMonth(anchor, 1))} nextDisabled={shiftMonth(anchor, 1) > monthOf(TODAY)} />
      </View>
      <Segmented options={TABS} value={type} onChange={setType} />

      {!txns.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="list" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>No transactions yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Record income, expenses and transfers as they happen. Everything stays on this device.</Txt>
        </View>
      ) : !list.length ? (
        <View style={{ alignItems: 'center', gap: 8, paddingTop: 50, paddingHorizontal: 20 }}>
          <Icon name="list" size={26} color={t.muted} />
          <Txt v="h">No {type} this month</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>Step to another month to see more.</Txt>
        </View>
      ) : (
        groups.map(([date, items]) => (
          <View key={date} style={{ marginTop: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 4, borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Txt v="h">{dayLabel(date, TODAY)}</Txt>
              <Amt value={shown(sumT(items, type))} sign={type !== 'transfer'} v="label" color="muted" />
            </View>
            {items.map((x, i) => <TxnRow key={x.id} tx={x} meta="category-account" last={i === items.length - 1} />)}
          </View>
        ))
      )}
    </Screen>
  );
}
