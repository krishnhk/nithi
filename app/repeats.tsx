import { useMemo, useState } from 'react';
import { Animated, PanResponder, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { rootOf } from '../src/domain/categories';
import { todayNow } from '../src/domain/clock';
import { describe, dueOccurrences, nextDate } from '../src/domain/repeat';
import { fdate } from '../src/domain/dates';
import type { Repeat } from '../src/domain/types';
import { Screen } from '../src/ui/Screen';
import { ScreenTitle } from '../src/ui/ScreenTitle';
import { Txt } from '../src/ui/Txt';
import { Amt } from '../src/ui/Amt';
import { AddChip } from '../src/ui/AddChip';
import { Icon } from '../src/ui/Icon';
import { Card } from '../src/ui/Card';
import { Button } from '../src/ui/Button';
import { ConfirmPopup } from '../src/ui/ConfirmPopup';

/** Drag a row to the left past the threshold to trigger `onSwipe`; it springs back either way. */
function SwipeRow({ onSwipe, label, children }: { onSwipe: () => void; label: string; children: React.ReactNode }) {
  const t = useTheme(), [x] = useState(() => new Animated.Value(0));
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_e, g) => x.setValue(Math.max(-96, Math.min(0, g.dx))),
    onPanResponderRelease: (_e, g) => { if (g.dx < -64) onSwipe(); Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(); },
    onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(),
  }), [onSwipe, x]);
  return (
    <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: t.danger + '33' }}>
      <View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 96, alignItems: 'center', justifyContent: 'center' }}><Txt v="semi" style={{ color: t.danger, fontSize: 14 }}>{label}</Txt></View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>{children}</Animated.View>
    </View>
  );
}

const STARTERS = [
  { title: 'Rent', type: 'expense', icon: 'home', hint: 'Expense' },
  { title: 'Salary', type: 'income', icon: 'briefcase', hint: 'Income' },
  { title: 'Subscription', type: 'expense', icon: 'tv', hint: 'Expense' },
];

/** Every repeat: the ones waiting for you ("due") first, then all rules with a switch to pause them. */
export default function Repeats() {
  const t = useTheme(), router = useRouter(), { repeats, categories, accounts, setRepeatActive, takeDue } = useStore(), today = todayNow();
  const [skipping, setSkipping] = useState<Repeat | null>(null);
  const usable = (r: Repeat) => [r.accountId, r.type === 'transfer' ? r.toAccountId : r.accountId].every(id => accounts.some(a => a.id === id && !a.archived));
  const due = repeats.filter(r => r.active && !r.auto).map(r => ({ r, list: dueOccurrences(r, today) })).filter(x => x.list.length);
  const byNext = (a: Repeat, b: Repeat) => (nextDate(a) ?? '9').localeCompare(nextDate(b) ?? '9');
  const upcoming = repeats.filter(r => r.active && !due.some(x => x.r.id === r.id)).sort(byNext);
  const paused = repeats.filter(r => !r.active).sort(byNext);
  const [picked, setPicked] = useState<'due' | 'upcoming' | 'paused' | null>(null);
  const tab = picked ?? (due.length ? 'due' : upcoming.length ? 'upcoming' : 'paused');
  const net = (r: Repeat, n = 1) => (r.type === 'income' ? 1 : r.type === 'expense' ? -1 : 0) * r.amount * n;
  const head = tab === 'due'
    ? { label: 'Due now', total: due.reduce((s, x) => s + net(x.r, x.list.length), 0), count: due.reduce((n, x) => n + x.list.length, 0), unit: 'payment' }
    : tab === 'upcoming' ? { label: 'Coming up', total: upcoming.reduce((s, r) => s + net(r), 0), count: upcoming.length, unit: 'repeat' }
    : { label: 'Paused', total: paused.reduce((s, r) => s + net(r), 0), count: paused.length, unit: 'repeat' };
  const dueOf = (r: Repeat) => due.find(x => x.r.id === r.id)?.list ?? [];
  const line = (r: Repeat) => {
    const next = nextDate(r), acct = accounts.find(a => a.id === r.accountId), d = dueOf(r);
    const tail = r.problem ? `Paused: ${acct?.archived ? 'account archived' : 'account missing'}` : !r.active ? 'Paused' : d.length ? `Due ${fdate(d[0].date)}` : next ? `Next ${fdate(next)}` : 'Finished';
    return `${describe(r)} · ${tail}${r.auto ? ' · automatic' : ''}`;
  };
  const badge = (r: Repeat, size = 38) => {
    const own = categories.find(c => c.id === r.categoryId), c = own ? rootOf(categories, own) : undefined, color = r.type === 'transfer' ? t.accent : c?.color ?? t.muted;
    return <View style={{ width: 28, height: 28, borderRadius: size / 3, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Icon name={(r.type === 'transfer' ? 'repeat' : c?.icon ?? 'repeat') as never} size={size > 40 ? 21 : 18} color={color} /></View>;
  };
  const open = (r: Repeat) => router.push({ pathname: '/repeat/add', params: { id: r.id } });
  const section = (x: string) => <Txt v="caption" style={{ fontFamily: t.font.semi, fontSize: 11.5, letterSpacing: 0.8, textTransform: 'uppercase', color: t.muted, marginTop: 4 }}>{x}</Txt>;
  return (
    <Screen tabbar="more" header={<ScreenTitle title="Repeats" />}>
      {repeats.length ? (
        <View style={{ gap: 16, marginTop: 8 }}>
          <View style={{ gap: 4 }}>
            <Txt v="caption" color="muted" style={{ fontSize: 14 }}>{head.label}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <Amt value={Math.abs(head.total)} v="title" color={head.total > 0 ? 'income' : 'text'} style={{ fontSize: 44, lineHeight: 50, letterSpacing: -1 }} />
              <AddChip onPress={() => router.push('/repeat/new')} accessibilityLabel="Add repeat" />
            </View>
            <Txt v="caption" color="muted" style={{ fontSize: 13.5 }}>{head.count ? `${head.count} ${head.unit}${head.count === 1 ? '' : 's'}` : 'Nothing here'}</Txt>
          </View>
          <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: t.dark ? t.line : '#B3C6BC', backgroundColor: t.surface, borderRadius: 14, overflow: 'hidden' }}>
            {([['due', 'Due'], ['upcoming', 'Upcoming'], ['paused', 'Paused']] as const).map(([k, label], i) => (
              <Pressable key={k} onPress={() => setPicked(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.dark ? t.line : '#B3C6BC', backgroundColor: tab === k ? (t.dark ? t.surface2 : '#CFE4DB') : 'transparent' }}>
                <Txt v="semi" style={{ fontSize: 14, color: tab === k ? t.accent : t.muted }}>{label}</Txt>
              </Pressable>
            ))}
          </View>
          {tab === 'due' ? (
            due.length ? (
              <View style={{ gap: 12 }}>
                {due.map(({ r, list }) => (
                  <SwipeRow key={r.id} label="Skip" onSwipe={() => setSkipping(r)}>
                    <Pressable onPress={() => open(r)} disabled={!usable(r)} accessibilityRole="button" accessibilityLabel={`Add ${r.title}`}>
                      <Card style={{ paddingVertical: 12, paddingHorizontal: 14, borderLeftWidth: 3, borderLeftColor: t.accent, opacity: usable(r) ? 1 : 0.6 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          {badge(r)}
                          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                            <Txt v="h" numberOfLines={1} style={{ fontSize: 16 }}>{r.title}</Txt>
                            <Txt v="caption" color={usable(r) ? 'muted' : 'warn'} numberOfLines={1} style={{ fontSize: 13 }}>{usable(r) ? `Due ${fdate(list[0].date)}${list.length > 1 ? ` · ${list.length - 1} more` : ''}` : 'Its account is archived or missing'}</Txt>
                          </View>
                          <Amt value={r.amount} v="semi" color={r.type === 'expense' ? 'expense' : r.type === 'income' ? 'income' : 'text'} />
                        </View>
                      </Card>
                    </Pressable>
                  </SwipeRow>
                ))}
                <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 12.5 }}>Tap to add · swipe left to skip</Txt>
              </View>
            ) : <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 28, fontSize: 14 }}>Nothing is due. You are all caught up.</Txt>
          ) : (tab === 'upcoming' ? upcoming : paused).length ? (
            <Card style={{ paddingVertical: 2, paddingHorizontal: 18 }}>
              {(tab === 'upcoming' ? upcoming : paused).map((r, i) => (
                <Pressable key={r.id} onPress={() => (r.active ? router.push({ pathname: '/repeat/[id]', params: { id: r.id } }) : setRepeatActive(r.id, true))} accessibilityRole="button" accessibilityLabel={`${r.title}, ${line(r)}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                  {badge(r)}
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Txt v="h" numberOfLines={1} style={{ fontSize: 16 }}>{r.title}</Txt>
                    <Txt v="caption" color={r.problem ? 'warn' : 'muted'} numberOfLines={1} style={{ fontSize: 13 }}>{r.problem ? `Paused: ${accounts.find(a => a.id === r.accountId)?.archived ? 'account archived' : 'account missing'}` : !r.active ? 'Paused · tap to resume' : `${nextDate(r) ? `Next ${fdate(nextDate(r) as string)}` : 'Finished'}${r.auto ? ' · automatic' : ''}`}</Txt>
                  </View>
                  <Amt value={r.amount} v="semi" color={r.type === 'expense' ? 'expense' : r.type === 'income' ? 'income' : 'text'} />
                </Pressable>
              ))}
            </Card>
          ) : <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 28, fontSize: 14 }}>{tab === 'upcoming' ? 'No upcoming repeats.' : 'No paused repeats.'}</Txt>}
        </View>
      ) : (
        <View style={{ gap: 20, paddingTop: 8 }}>
          <View style={{ gap: 6 }}>
            <Txt v="title" style={{ fontSize: 26, lineHeight: 32, letterSpacing: -0.6 }}>Add it once.{'\n'}nithi remembers.</Txt>
            <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20 }}>Rent, salary or a subscription shows up as due each time, ready to add with a tap.</Txt>
          </View>
          <View style={{ gap: 12, marginTop: 8 }}>
            {section('Start with')}
            {STARTERS.map(x => (
              <Pressable key={x.title} onPress={() => router.push({ pathname: '/repeat/new', params: { title: x.title, type: x.type } })} accessibilityRole="button" accessibilityLabel={`Repeat ${x.title}, ${x.hint}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: t.surface, opacity: pressed ? 0.7 : 1 })}>
                <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.icon as never} size={18} color={t.text} /></View>
                <View style={{ flex: 1, gap: 2 }}><Txt v="h">{x.title}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12 }}>{x.hint}</Txt></View>
                <Icon name="chevron-right" size={18} color={t.muted} />
              </Pressable>
            ))}
          </View>
          <Button label="Add your own" variant="secondary" onPress={() => router.push('/repeat/new')} />
        </View>
      )}

      <ConfirmPopup visible={!!skipping} title={skipping ? `Skip ${skipping.title}?` : ''} detail={skipping && dueOf(skipping)[0] ? `Nothing is added for ${fdate(dueOf(skipping)[0].date)}. The next one stays as it is.` : ''} confirmLabel="Yes, skip" onCancel={() => setSkipping(null)} onConfirm={() => { if (skipping) takeDue(skipping.id, today, 'skip'); setSkipping(null); }} />
    </Screen>
  );
}
