import { useRef, useState, type ComponentRef } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { describe, occurrence, type Freq } from '../domain/repeat';
import { fdate, MONTHS, shiftMonth } from '../domain/dates';
import type { Repeat } from '../domain/types';
import { Txt } from './Txt';
import { Icon } from './Icon';
import { Toggle } from './Toggle';
import { CalendarPanel } from './CalendarPanel';

/** What the person has chosen for how a transaction repeats. `freq` '' means it does not repeat. */
export interface RepCfg { freq: Freq | ''; every: number; lastDay: boolean; end: 'never' | 'date' | 'count'; endDate: string; endCount: number; /** Add entries on their own instead of waiting for you. */ auto: boolean }
export const noRepeat: RepCfg = { freq: '', every: 1, lastDay: false, end: 'never', endDate: '', endCount: 12, auto: false };

/** The schedule part of a rule, from the choices made for a transaction dated `start`. */
export const ruleFrom = (c: RepCfg, start: string): Pick<Repeat, 'freq' | 'every' | 'start' | 'lastDay' | 'endDate' | 'endCount' | 'auto'> => ({
  freq: c.freq as Freq, every: c.every, start, auto: c.auto,
  ...(c.freq === 'monthly' && c.lastDay ? { lastDay: true } : {}),
  ...(c.end === 'date' && c.endDate ? { endDate: c.endDate < start ? start : c.endDate } : {}), ...(c.end === 'count' ? { endCount: c.endCount } : {}),
});
export const cfgFrom = (r: Pick<Repeat, 'freq' | 'every' | 'lastDay' | 'endDate' | 'endCount' | 'auto'>): RepCfg => ({ auto: !!r.auto, freq: r.freq, every: r.every, lastDay: !!r.lastDay, end: r.endCount !== undefined ? 'count' : r.endDate ? 'date' : 'never', endDate: r.endDate ?? '', endCount: r.endCount ?? 12 });


const FREQS: { key: Freq; label: string; unit: string }[] = [{ key: 'daily', label: 'Daily', unit: 'day' }, { key: 'weekly', label: 'Weekly', unit: 'week' }, { key: 'monthly', label: 'Monthly', unit: 'month' }, { key: 'yearly', label: 'Yearly', unit: 'year' }];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dimOf = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const isoOf = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const weekday = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; };
/** The first date on or after `start` that falls on weekday `w` (Monday = 0). */
const toWeekday = (start: string, w: number) => { const [y, m, d] = start.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + ((w - weekday(start) + 7) % 7))); return isoOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
/** The first date on or after `start` that falls on day-of-month `day` (short months use their last day). */
const toDay = (start: string, day: number) => { const [y, m] = start.split('-').map(Number), a = isoOf(y, m, Math.min(day, dimOf(y, m))); if (a >= start) return a; const t = new Date(Date.UTC(y, m, 1)), ty = t.getUTCFullYear(), tm = t.getUTCMonth() + 1; return isoOf(ty, tm, Math.min(day, dimOf(ty, tm))); };
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;

/** A small field of the settings grid: a muted label over its value. `full` takes the whole width. */
function Field({ label, children, onPress, hint, full, cardRef }: { label: string; children?: React.ReactNode; onPress?: () => void; hint?: string; full?: boolean; cardRef?: React.Ref<ComponentRef<typeof View>> }) {
  const t = useTheme();
  return (
    <View style={{ flexGrow: 1, flexBasis: full ? '100%' : '46%' }}>
      <Txt v="semi" color="muted" style={{ fontSize: 13, marginBottom: 6, marginLeft: 4 }}>{label}</Txt>
      <Pressable ref={cardRef} collapsable={false} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress ? `${label}${hint ? `: ${hint}` : ''}` : undefined}
        style={{ minHeight: 54, backgroundColor: t.surface, borderRadius: 16, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>{children}</Pressable>
    </View>
  );
}

/** A field whose value opens a floating list right under its card, lined up with the card's edge. */
function MenuRow({ label, value, options, selected, onPick, grid }: { label: string; value: string; options: { key: string; label: string }[]; selected: string; onPick: (key: string) => void; /** Show the options as a grid of days (the last option, if its key is 'last', as a wide button). */ grid?: boolean; last?: boolean; field?: boolean }) {
  const t = useTheme(), { width: ww, height: wh } = useWindowDimensions(), card = useRef<ComponentRef<typeof View>>(null), sref = useRef<ComponentRef<typeof ScrollView>>(null);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number } | null>(null);
  const open = () => card.current?.measureInWindow((x, y, w, h) => {
    const longest = Math.max(...options.map(o => o.label.length)), width = Math.min(ww - 24, Math.max(w, 36 + longest * 8.6 + 0));
    const need = Math.min(320, options.length * 48 + 12), below = wh - (y + h + 6) - 24, up = y - 6 - 24;
    const flip = need > below && up > below, maxHeight = Math.max(120, Math.min(need, flip ? up : below));
    const left = x + w / 2 > ww / 2 ? x + w - width : x; // the right-hand field's list ends at its right edge
    if (grid) { const gw = Math.min(ww - 24, 360), gh = 6 * 44 + 70, gflip = gh > below && up > below; setPos({ top: gflip ? Math.max(24, y - 6 - gh) : y + h + 6, left: Math.max(12, Math.min(x + w / 2 > ww / 2 ? x + w - gw : x, ww - gw - 12)), width: gw, maxHeight: gh }); return; }
    setPos({ top: flip ? y - 6 - maxHeight : y + h + 6, left: Math.max(12, Math.min(left, ww - width - 12)), width, maxHeight });
  });
  return (
    <>
      <View style={{ flexGrow: 1, flexBasis: '46%' }}>
        <Field label={label} hint={value} full cardRef={card} onPress={open}>
          <Txt v="body" style={{ fontSize: 16, flex: 1 }} numberOfLines={1}>{value}</Txt><Icon name={pos ? 'chevron-up' : 'chevron-down'} size={16} color={t.muted} />
        </Field>
      </View>
      <Modal transparent animationType="fade" visible={!!pos} onRequestClose={() => setPos(null)} statusBarTranslucent>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.25)' }} onPress={() => setPos(null)} accessibilityLabel="Close menu">
          {pos ? (
            <View style={{ position: 'absolute', top: pos.top, left: pos.left, width: pos.width, maxHeight: pos.maxHeight, backgroundColor: t.surface, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden', elevation: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }}>
              {grid ? (
                <View style={{ padding: 10 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {options.filter(o => o.key !== 'last').map(o => { const on = o.key === selected; return (
                      <Pressable key={o.key} onPress={() => { onPick(o.key); setPos(null); }} accessibilityRole="menuitem" accessibilityState={{ selected: on }} accessibilityLabel={o.label} style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                        <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.surface2 : 'transparent', borderWidth: on ? 1.5 : 0, borderColor: t.accent }}>
                          <Txt v="body" color={on ? 'text' : 'muted'} style={{ fontSize: 15 }}>{o.key}</Txt>
                        </View>
                      </Pressable>); })}
                  </View>
                  {options.some(o => o.key === 'last') ? (
                    <Pressable onPress={() => { onPick('last'); setPos(null); }} accessibilityRole="menuitem" accessibilityState={{ selected: selected === 'last' }} accessibilityLabel="Last day of the month"
                      style={{ marginTop: 6, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: selected === 'last' ? t.surface2 : 'transparent', borderWidth: 1.5, borderColor: selected === 'last' ? t.accent : t.line }}>
                      <Txt v="body" color={selected === 'last' ? 'text' : 'muted'} style={{ fontSize: 15 }}>Last day of the month</Txt>
                    </Pressable>
                  ) : null}
                </View>
              ) : (
              <ScrollView key={selected} ref={sref} onLayout={() => sref.current?.scrollTo({ y: Math.max(0, options.findIndex(o => o.key === selected) * 48 - 96), animated: false })} contentContainerStyle={{ paddingVertical: 6 }} showsVerticalScrollIndicator={false}>
                {options.map(o => { const on = o.key === selected; return (
                  <Pressable key={o.key || 'none'} onPress={() => { onPick(o.key); setPos(null); }} accessibilityRole="menuitem" accessibilityState={{ selected: on }} accessibilityLabel={o.label}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, marginHorizontal: 6, marginBottom: 2, paddingHorizontal: 8, borderRadius: 12, backgroundColor: on ? t.surface2 : 'transparent', opacity: pressed ? 0.6 : 1 })}>
                                        <Txt v="body" color={on ? 'text' : 'muted'} style={{ flex: 1, fontSize: 16 }}>{o.label}</Txt>
                  </Pressable>); })}
              </ScrollView>
              )}
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </>
  );
}

/** Small square minus / plus buttons around a value. */
function Nudge({ text, onMinus, onPlus, minusOff, plusOff, label, compact }: { text: string; onMinus: () => void; onPlus: () => void; minusOff?: boolean; plusOff?: boolean; label: string; compact?: boolean }) {
  const t = useTheme();
  const btn = (name: 'minus' | 'plus' | 'chevron-left' | 'chevron-right', fn: () => void, off?: boolean) => (
    <Pressable onPress={fn} disabled={off} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${name === 'minus' || name === 'chevron-left' ? 'Decrease' : 'Increase'} ${label}`}
      style={({ pressed }) => ({ width: compact ? 32 : 38, height: compact ? 32 : 38, borderRadius: 19, backgroundColor: t.surface2, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : pressed ? 0.6 : 1 })}><Icon name={name} size={compact ? 17 : 19} color={t.text} /></Pressable>
  );
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: text ? 6 : 8, ...(text ? { flex: 1 } : {}) }}>{btn('minus', onMinus, minusOff)}{text ? <Txt v="body" style={{ flex: 1, textAlign: 'center', fontSize: compact ? 14.5 : 15 }} numberOfLines={1}>{text}</Txt> : null}{btn('plus', onPlus, plusOff)}</View>;
}

/** The repeat choices: how often, every how many, and when it stops. Used on the Repeat screen. `start` is the date the first one falls on. */
export function RepeatEditor({ value, onChange, start, allowNever = true, onStart }: { value: RepCfg; onChange: (c: RepCfg) => void; start: string; allowNever?: boolean; /** When given, the day can be chosen; it moves the start to the next such day. */ onStart?: (d: string) => void }) {
  const t = useTheme(), [cal, setCal] = useState(false), set = (p: Partial<RepCfg>) => onChange({ ...value, ...p });
  const f = FREQS.find(x => x.key === value.freq), endD = value.endDate < start ? start : value.endDate; // an end date can never fall before the start
  const monthly = value.freq === 'monthly', yearly = value.freq === 'yearly', period = monthly || yearly;
  const sched = { freq: value.freq as Freq, every: value.every, start, lastDay: value.lastDay, done: 0 };
  const endLabel = yearly ? endD.slice(0, 4) : `${MONTHS[+endD.slice(5, 7) - 1].slice(0, 3)} ${endD.slice(2, 4)}`;
  const setEndPeriod = (n: number) => { if (yearly) { const y = Math.max(+start.slice(0, 4), +endD.slice(0, 4) + n); set({ endDate: `${y}-12-31` }); } else { const k = shiftMonth(endD.slice(0, 7), n), [y, m] = k.split('-').map(Number), e = isoOf(y, m, dimOf(y, m)); set({ endDate: e < start ? start : e }); } };
  const day = +start.slice(8);
  const dates: string[] = []; if (f) for (let k = 0; k < 400; k++) { const d = occurrence(sched, k); if ((value.end === 'count' && k >= value.endCount) || (value.end === 'date' && d > endD) || (value.end === 'never' && k >= 8)) break; dates.push(d); }
  const total = value.end === 'never' ? null : value.end === 'count' ? value.endCount : dates.length;
  const lastDate = f && value.end === 'count' ? occurrence(sched, value.endCount - 1) : dates[dates.length - 1] ?? start;
  const opts = [...(allowNever ? [{ key: '', label: 'Never' }] : []), ...FREQS.map(x => ({ key: x.key as string, label: x.label }))];
  const cur = opts.find(o => o.key === value.freq) ?? opts[0];
  const unit = f ? (value.every === 1 ? f.unit : `${f.unit}s`) : '';
  const pickEnd = (k: string) => { if (k === 'date' && !value.endDate) set({ end: 'date', endDate: shiftMonth(start.slice(0, 7), 12) + '-' + start.slice(8) }); else set({ end: k as RepCfg['end'] }); setCal(false); };
  return (
    <View>
      {f ? (
        <View style={{ borderRadius: 24, paddingHorizontal: 18, paddingTop: 20, paddingBottom: 16, backgroundColor: t.surface, borderWidth: 1, borderColor: t.accent + '33' }}>
          <Txt v="title" style={{ fontSize: 24, lineHeight: 30 }}>{describe(sched)}</Txt>
          <Txt v="caption" color="muted" style={{ fontSize: 12.5, marginTop: 2 }}>{total ? `${total} ${total === 1 ? 'payment' : 'payments'} · ends ${fdate(lastDate)}` : 'No end date'}</Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 16, marginHorizontal: -4 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 4, alignItems: 'center' }}>
            {dates.slice(0, 12).map((d, i) => {
              const first = i === 0;
              return (
                <View key={d} style={{ width: 58, alignItems: 'center', paddingTop: 9, paddingBottom: 10, borderRadius: 16, backgroundColor: first ? t.accent : t.surface2 }}>
                  <Txt v="caption" style={{ fontSize: 13, lineHeight: 16, color: first ? t.bg : t.muted }}>{MONTHS[+d.slice(5, 7) - 1].slice(0, 3)}</Txt>
                  <Txt v="title" style={{ fontSize: 24, lineHeight: 30, color: first ? t.bg : t.text }}>{+d.slice(8)}</Txt>
                </View>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 16, marginTop: f ? 22 : 0 }}>
        <MenuRow field label="Repeats" value={cur.label} options={opts} selected={value.freq} onPick={k => { set({ freq: k as Freq | '' }); setCal(false); }} />
        {f && onStart && value.freq === 'weekly' ? <MenuRow field label="On" value={WEEKDAYS[weekday(start)]} options={WEEKDAYS.map((d, i) => ({ key: String(i), label: d }))} selected={String(weekday(start))} onPick={k => onStart(toWeekday(start, +k))} /> : null}
        {f && onStart && monthly ? (
          <MenuRow field grid label="On day" value={value.lastDay ? 'Last day' : ordinal(day)} selected={value.lastDay ? 'last' : String(day)}
            options={[...Array.from({ length: 31 }, (_, i) => ({ key: String(i + 1), label: ordinal(i + 1) })), { key: 'last', label: 'Last day of the month' }]}
            onPick={k => { if (k === 'last') set({ lastDay: true }); else { onStart(toDay(start, +k)); if (value.lastDay) set({ lastDay: false }); } }} />
        ) : null}
        {f && onStart && yearly ? <Field label="On"><Txt v="body" style={{ fontSize: 16 }}>{fdate(start).slice(0, 6)}</Txt></Field> : null}
        {f && !onStart && monthly ? <Field label="Last day of month"><Txt v="body" style={{ fontSize: 16 }}>{value.lastDay ? 'Yes' : 'No'}</Txt><Toggle value={value.lastDay} onChange={on => set({ lastDay: on })} label="Always the last day of the month" /></Field> : null}
        {f ? (
          <>
            <Field label="Every" full>
              <Txt v="body" style={{ fontSize: 17 }}>{value.every} {unit}</Txt>
              <Nudge text="" onMinus={() => set({ every: value.every - 1 })} onPlus={() => set({ every: value.every + 1 })} minusOff={value.every <= 1} plusOff={value.every >= 99} label="interval" compact />
            </Field>
            <MenuRow field label="Ends" value={value.end === 'never' ? 'Never' : value.end === 'date' ? 'On a date' : 'After'} selected={value.end} onPick={pickEnd}
              options={[{ key: 'never', label: 'Never' }, { key: 'date', label: 'On a date' }, { key: 'count', label: 'After a number of times' }]} />
            {value.end === 'count' ? (
              <Field label={value.every === 1 ? `How many ${f.unit}s` : 'How many times'}>
                <Nudge text={String(value.endCount)} onMinus={() => set({ endCount: value.endCount - 1 })} onPlus={() => set({ endCount: value.endCount + 1 })} minusOff={value.endCount <= 1} plusOff={value.endCount >= 999} label="number of times" compact />
              </Field>
            ) : null}
            {value.end === 'date' && period ? (
              <Field label="Last one in">
                <Nudge text={endLabel} onMinus={() => setEndPeriod(-1)} onPlus={() => setEndPeriod(1)} minusOff={yearly ? +endD.slice(0, 4) <= +start.slice(0, 4) : endD.slice(0, 7) <= start.slice(0, 7)} label={yearly ? 'year' : 'month'} compact />
              </Field>
            ) : null}
            {value.end === 'date' && !period ? (
              <Field label="Last one on" onPress={() => setCal(!cal)} hint={fdate(endD)}>
                <Txt v="body" style={{ fontSize: 16 }}>{fdate(endD).slice(0, 6)}</Txt><Icon name={cal ? 'chevron-up' : 'chevron-down'} size={16} color={t.muted} />
              </Field>
            ) : null}
          </>
        ) : null}
      </View>
      {f && value.end === 'date' && !period && cal ? <View style={{ marginTop: 10, backgroundColor: t.surface, borderRadius: 16, paddingHorizontal: 14 }}><CalendarPanel value={endD} min={start} onChange={d => { set({ endDate: d < start ? start : d }); setCal(false); }} /></View> : null}
      {f ? (
        <Pressable onPress={() => set({ auto: !value.auto })} accessibilityRole="checkbox" accessibilityState={{ checked: value.auto }} accessibilityLabel="Add as transaction automatically"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 28, backgroundColor: t.surface, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 14, opacity: pressed ? 0.7 : 1 })}>
          <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: value.auto ? t.accent : t.line, backgroundColor: value.auto ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{value.auto ? <Icon name="check" size={14} color={t.onAccent} /> : null}</View>
          <View style={{ flex: 1 }}>
            <Txt v="semi" style={{ fontSize: 15 }}>Add as transaction automatically</Txt>
            <Txt v="caption" color="muted" style={{ fontSize: 12.5 }}>{value.auto ? 'Added as a transaction for you when you open the app.' : 'Otherwise it waits under Repeats for you to add as a transaction.'}</Txt>
          </View>
        </Pressable>
      ) : null}
    </View>
  );
}

/** One line for a row or list, for example "Monthly on the 1st". */
export const repText = (c: RepCfg, start: string) => (c.freq ? describe({ freq: c.freq, every: c.every, start, lastDay: c.lastDay }) : 'Never');
