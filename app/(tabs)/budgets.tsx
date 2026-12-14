import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { budgetSpent, budgetState, txnsIn, type BudgetState } from '../../src/domain/calc';
import { MONTHS, mLabel, monthBounds, monthOf, mShort, shiftMonth } from '../../src/domain/dates';
import { usePeriod } from '../../src/lib/usePeriod';
import { PeriodStepper } from '../../src/ui/PeriodStepper';
import { Gauge } from '../../src/ui/Gauge';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Icon, type IconName } from '../../src/ui/Icon';
import { Popup } from '../../src/ui/Popup';
import { inr } from '../../src/ui/format';

/** Monthly limits: one overall and/or one per category, with what was spent against each. */
export default function Budgets() {
  const t = useTheme(), router = useRouter(), { txns, categories, budgets: all, copyBudgets } = useStore();
  const [pick, setPick] = useState(false), [done, setDone] = useState('');
  const { anchor, setAnchor } = usePeriod('/budgets');
  const budgets = all.filter(b => b.month === anchor);
  // Earlier or later months that have budgets, newest first, to copy from.
  const prev = shiftMonth(anchor, -1), withBudgets = [...new Set(all.map(b => b.month))];
  const hasPrev = withBudgets.includes(prev), earlier = withBudgets.filter(m => m < prev).sort().reverse().slice(0, 12); // months before last month that have budgets
  const [a, z] = monthBounds(anchor), list = useMemo(() => txnsIn(txns, a, z), [txns, a, z]);
  const tone = (s: BudgetState) => (s === 'over' ? t.expense : s === 'near' ? t.warn : t.income);
  const rows = budgets.map(b => {
    const c = b.categoryId ? categories.find(x => x.id === b.categoryId) : null, spent = budgetSpent(list, categories, b.categoryId);
    return { id: b.id, categoryId: b.categoryId, name: b.categoryId ? c?.name ?? 'Removed category' : 'All spending', limit: b.amount, spent, state: budgetState(spent, b.amount) };
  }).sort((x, y) => (x.categoryId === null ? -1 : y.categoryId === null ? 1 : y.spent / y.limit - x.spent / x.limit));
  const overall = rows.find(r => r.categoryId === null), cats = rows.filter(r => r.categoryId !== null);
  // The headline is the overall budget when there is one, otherwise the category limits added up.
  const limit = overall ? overall.limit : cats.reduce((n, r) => n + r.limit, 0), spent = overall ? overall.spent : cats.reduce((n, r) => n + r.spent, 0);
  const last = +z.slice(8), day = anchor === monthOf(TODAY) ? +TODAY.slice(8) : anchor < monthOf(TODAY) ? last : 0;
  const note = anchor === monthOf(TODAY) ? `Day ${day} of ${last}` : anchor < monthOf(TODAY) ? 'Month ended' : 'Not started';
  const nextDisabled = shiftMonth(anchor, 1) > shiftMonth(monthOf(TODAY), 12); // budgets can be planned up to a year ahead
  const prevBudgets = all.filter(b => b.month === prev), prevOverall = prevBudgets.find(b => b.categoryId === null), prevTotal = prevOverall ? prevOverall.amount : prevBudgets.reduce((n, b) => n + b.amount, 0); // the overall limit already covers the rest
  const isNow = anchor === monthOf(TODAY);
  const add = () => router.push({ pathname: '/budget/new', params: { month: anchor } });
  const copy = (from: string) => { const n = copyBudgets(from, anchor); setPick(false); setDone(n ? `Copied ${n} budget${n === 1 ? '' : 's'} from ${mLabel(from)}` : `${mLabel(anchor)} already has everything from ${mLabel(from)}`); setTimeout(() => setDone(''), 3000); };

  return (
    <Screen onSwipePrev={() => setAnchor(shiftMonth(anchor, -1))} onSwipeNext={nextDisabled ? undefined : () => setAnchor(shiftMonth(anchor, 1))} header={(
      <View>
        <View style={{ minHeight: 40, justifyContent: 'center' }}><Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Budgets</Txt></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 34 }}>
          <Txt v="caption" color="muted">{note}</Txt>
          <PeriodStepper minWidth={64} label={mShort(anchor)} onPrev={() => setAnchor(shiftMonth(anchor, -1))} onNext={() => setAnchor(shiftMonth(anchor, 1))} nextDisabled={nextDisabled} />
        </View>
      </View>
    )}>
      {rows.length === 0 ? (
        <View style={{ gap: 10, paddingTop: 4 }}>
          <Txt v="caption" color="muted">Set up {MONTHS[+anchor.slice(5) - 1]}</Txt>
          {([
            { icon: 'plus', label: 'Add a budget', hint: 'Pick a category and a limit', onPress: add },
            ...(hasPrev ? [{ icon: 'copy', label: isNow ? 'Copy last month' : `Copy ${MONTHS[+prev.slice(5) - 1]}`, hint: `${MONTHS[+prev.slice(5) - 1]} · ${prevBudgets.length} budget${prevBudgets.length === 1 ? '' : 's'} · ${inr(prevTotal)}`, onPress: () => copy(prev) }] : []),
            ...(earlier.length > 0 ? [{ icon: 'calendar', label: 'Earlier months', hint: 'Pick any month to reuse', onPress: () => setPick(true) }] : []),
          ] as { icon: IconName; label: string; hint: string; onPress: () => void }[]).map(r => (
            <Pressable key={r.label} onPress={r.onPress} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, backgroundColor: t.surface, borderColor: t.line, ...t.lift, borderWidth: 1, borderRadius: 20, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={r.icon} size={19} color={t.accent} /></View>
              <View style={{ flex: 1, minWidth: 0 }}><Txt v="semi">{r.label}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12.5 }}>{r.hint}</Txt></View>
              <Icon name="chevron-right" size={18} color={t.muted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <>
          <View style={{ alignItems: 'center', paddingTop: 4 }}>
            <View style={{ width: 260, height: 137, alignItems: 'center' }}>
              <Gauge pct={limit > 0 ? spent / limit : 0} color={tone(budgetState(spent, limit))} />
              <View style={{ position: 'absolute', bottom: 0, alignItems: 'center' }}>
                <Txt v="title" style={{ fontSize: 34, letterSpacing: -1 }}>{inr(Math.abs(limit - spent))}</Txt>
                <Txt v="caption" color="muted" style={{ fontSize: 13 }}>{spent > limit ? 'over' : 'left'} of {inr(limit)}</Txt>
              </View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            {([['over', 'over', t.danger, t.dangerSoft], ['near', 'close', t.warn, t.warnSoft], ['ok', 'on track', t.income, t.okSoft]] as const).map(([k, label, c, bg]) => {
              const n = rows.filter(r => r.state === k).length;
              return n > 0 ? <View key={k} style={{ backgroundColor: bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 }}><Txt v="semi" style={{ fontSize: 12, color: c }}>{n} {label}</Txt></View> : null;
            })}
          </View>
          <View style={{ backgroundColor: t.surface, borderColor: t.line, ...t.lift, borderWidth: 1, borderRadius: 20, paddingHorizontal: 16 }}>
            {rows.map((r, i) => (
              <Pressable key={r.id} onPress={() => router.push({ pathname: '/budget/[id]', params: { id: r.id } })} accessibilityRole="button" accessibilityLabel={`${r.name} budget`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                <View style={{ width: 4, height: 36, borderRadius: 2, backgroundColor: tone(r.state) }} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt v="semi" numberOfLines={1}>{r.name}</Txt>
                  <Txt v="caption" color="muted" style={{ fontSize: 12.5 }}>{inr(r.spent)} of {inr(r.limit)}</Txt>
                </View>
                <Txt v="semi" style={{ color: r.state === 'ok' ? t.text : tone(r.state) }}>{r.state === 'over' ? `${inr(r.spent - r.limit)} over` : `${inr(r.limit - r.spent)} left`}</Txt>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={add} accessibilityRole="button" accessibilityLabel="Add a budget" style={({ pressed }) => ({ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 12, opacity: pressed ? 0.6 : 1 })}>
            <Icon name="plus" size={15} color={t.accent} />
            <Txt v="semi" color="accent" style={{ fontSize: 14 }}>Add a budget</Txt>
          </Pressable>
        </>
      )}
      {!!done && <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>{done}</Txt>}
      <Popup visible={pick} onClose={() => setPick(false)} title="Copy budgets">
        <Txt v="caption" color="muted" style={{ fontSize: 13, marginTop: -4, marginBottom: 10 }}>Pick a month to copy into {mLabel(anchor)}.</Txt>
        {earlier.map((m, i) => {
          const list = all.filter(b => b.month === m), overall = list.find(b => b.categoryId === null), total = overall ? overall.amount : list.reduce((n, b) => n + b.amount, 0);
          const names = list.map(b => (b.categoryId ? categories.find(c => c.id === b.categoryId)?.name ?? 'Removed category' : 'All spending')), shown = names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2}` : '');
          return (
            <Pressable key={m} onPress={() => copy(m)} accessibilityRole="button" accessibilityLabel={`Copy ${mLabel(m)}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="calendar" size={18} color={t.accent} /></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt v="semi">{mLabel(m)}</Txt>
                <Txt v="caption" color="muted" numberOfLines={1} style={{ fontSize: 12.5 }}>{shown}</Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}><Txt v="semi" style={{ fontSize: 14 }}>{inr(total)}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12 }}>{list.length} budget{list.length === 1 ? '' : 's'}</Txt></View>
            </Pressable>
          );
        })}
        <Txt v="caption" color="muted" style={{ fontSize: 12.5, marginTop: 10, marginBottom: 6 }}>Budgets already set for this month are kept.</Txt>
      </Popup>
    </Screen>
  );
}
