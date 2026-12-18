import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { budgetSpent, budgetState, txnsIn } from '../../src/domain/calc';
import { MONTHS, mLabel, monthBounds, monthOf, mShort, shiftMonth } from '../../src/domain/dates';
import { usePeriod } from '../../src/lib/usePeriod';
import { PeriodStepper } from '../../src/ui/PeriodStepper';
import { AddChip } from '../../src/ui/AddChip';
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
  const rows = budgets.map(b => {
    const c = b.categoryId ? categories.find(x => x.id === b.categoryId) : null, spent = budgetSpent(list, categories, b.categoryId);
    return { id: b.id, categoryId: b.categoryId, icon: c?.icon ?? 'layers', color: c?.color ?? t.accent, name: b.categoryId ? c?.name ?? 'Removed category' : 'All spending', limit: b.amount, spent, state: budgetState(spent, b.amount) };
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
              <View style={{ flex: 1, minWidth: 0 }}><Txt v="semi">{r.label}</Txt><Txt v="caption" color="muted" style={{ fontSize: 13 }}>{r.hint}</Txt></View>
              <Icon name="chevron-right" size={18} color={t.muted} />
            </Pressable>
          ))}
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingBottom: 14 }}>
            <View style={{ flexShrink: 1 }}>
              <Txt v="label" color="muted" style={{ textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 12 }}>{spent > limit ? 'Over' : 'Left'} of {inr(limit)}</Txt>
              <Txt v="title" style={{ fontSize: 40, letterSpacing: -1.2, lineHeight: 48, marginTop: 4, color: spent > limit ? t.expense : t.text }}>{inr(Math.abs(limit - spent))}</Txt>
            </View>
            <AddChip onPress={add} accessibilityLabel="Add a budget" />
          </View>
          <View style={{ gap: 12, paddingTop: 4 }}>
            {rows.map(r => {
              const over = r.state === 'over', left = over ? `${inr(r.spent - r.limit)} over` : `${inr(r.limit - r.spent)} left`;
              return (
                <Pressable key={r.id} onPress={() => router.push({ pathname: '/budget/[id]', params: { id: r.id } })} accessibilityRole="button" accessibilityLabel={`${r.name} budget, ${inr(r.spent)} of ${inr(r.limit)}, ${left}`}
                  style={({ pressed }) => ({ backgroundColor: t.surface, borderColor: over ? '#D93A2B55' : t.line, ...t.lift, borderWidth: 1, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, opacity: pressed ? 0.6 : 1 })}>
                  {over ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 18, backgroundColor: '#D93A2B1A' }} /> : null}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
                      <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: r.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={r.icon as never} size={15} color={r.color} /></View>
                      <Txt v="semi" numberOfLines={1} style={{ fontSize: 17, flexShrink: 1 }}>{r.name}</Txt>
                    </View>
                    <Txt v="caption" color="muted" style={{ fontSize: 14 }}><Txt v="caption" style={{ fontSize: 14, color: over ? '#D93A2B' : t.text }}>{inr(r.spent)}</Txt> / {inr(r.limit)}</Txt>
                  </View>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: t.surface2, marginTop: 12, overflow: 'hidden' }}>
                    <View style={{ width: `${Math.min(100, r.limit > 0 ? (r.spent / r.limit) * 100 : 0)}%`, height: 6, borderRadius: 3, backgroundColor: over ? '#D93A2B' : r.color }} />
                  </View>
                </Pressable>
              );
            })}
          </View>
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
                <Txt v="caption" color="muted" numberOfLines={1} style={{ fontSize: 13 }}>{shown}</Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}><Txt v="semi" style={{ fontSize: 14 }}>{inr(total)}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12 }}>{list.length} budget{list.length === 1 ? '' : 's'}</Txt></View>
            </Pressable>
          );
        })}
        <Txt v="caption" color="muted" style={{ fontSize: 13, marginTop: 10, marginBottom: 6 }}>Budgets already set for this month are kept.</Txt>
      </Popup>
    </Screen>
  );
}
