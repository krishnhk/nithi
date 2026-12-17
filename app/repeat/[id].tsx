import { useCallback, useState } from 'react';
import { TextInput, View, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useRepeatDraft } from '../../src/store/repeatDraft';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { goBack } from '../../src/lib/nav';
import { rootOf } from '../../src/domain/categories';
import { todayNow } from '../../src/domain/clock';
import { nextDate } from '../../src/domain/repeat';
import { fdate } from '../../src/domain/dates';
import { FormScreen } from '../../src/ui/FormScreen';
import { AmountInput } from '../../src/ui/AmountInput';
import { cfgFrom, ruleFrom, repText, type RepCfg } from '../../src/ui/RepeatEditor';
import { ConfirmPopup } from '../../src/ui/ConfirmPopup';
import { Button } from '../../src/ui/Button';
import { Card } from '../../src/ui/Card';
import { Icon } from '../../src/ui/Icon';
import { Toggle } from '../../src/ui/Toggle';
import { Txt } from '../../src/ui/Txt';
import { noOutline } from '../../src/ui/TextField';

/** Change what a repeat adds from now on, how often it runs, or pause or delete it. Entries already added are not touched. */
export default function EditRepeat() {
  const t = useTheme(), router = useRouter(), { id } = useLocalSearchParams<{ id: string }>();
  const { repeats, categories, updateRepeat, setRepeatActive, removeRepeat } = useStore(), r = repeats.find(x => x.id === id);
  const [amount, setAmount] = useState(r ? String(r.amount) : ''), [title, setTitle] = useState(r?.title ?? ''), [cfg, setCfg] = useState<RepCfg>(() => (r ? cfgFrom(r) : cfgFrom({ freq: 'monthly', every: 1, lastDay: false })));
  const next0 = r ? nextDate(r) : null;
  const [ask, setAsk] = useState(false), [err, setErr] = useState(''), [anchor, setAnchor] = useState<string | null>(null);
  useFocusEffect(useCallback(() => { const d = useRepeatDraft.getState(); if (!d.changed) return; d.taken(); setCfg(d.cfg); if (d.start && d.start !== (next0 ?? '')) setAnchor(d.start); }, [next0]));
  if (!r) return <FormScreen title="Repeat"><Txt v="caption" color="muted">This repeat could not be found.</Txt></FormScreen>;
  const was = cfgFrom(r), dirty = Number(amount) !== r.amount || title.trim() !== r.title || JSON.stringify(cfg) !== JSON.stringify(was) || anchor !== null;
  const cat = categories.find(c => c.id === r.categoryId), catRoot = cat ? rootOf(categories, cat) : undefined, next = nextDate(r), ic = { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' } as const;
  const save = () => {
    const n = Number(amount);
    if (!(n > 0)) { setErr('Enter an amount greater than zero.'); return; }
    const schedule = cfg.freq !== was.freq || cfg.every !== was.every || cfg.lastDay !== was.lastDay || anchor !== null;
    // A new rhythm starts from the next date that was due, so nothing already added is repeated or skipped.
    const rule = schedule ? { ...ruleFrom(cfg, anchor ?? next ?? todayNow()), done: 0, ...(cfg.end === 'count' && cfg.endCount === was.endCount && r.endCount !== undefined ? { endCount: Math.max(1, r.endCount - r.done) } : {}) } : { ...ruleFrom(cfg, r.start) };
    updateRepeat(r.id, { amount: n, title: title.trim() || r.title, ...rule, endDate: rule.endDate, endCount: rule.endCount });
    goBack(router);
  };
  return (
    <FormScreen title={`Edit ${r.type} repeat`} footer={
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable onPress={() => setAsk(true)} accessibilityRole="button" accessibilityLabel="Delete repeat" style={({ pressed }) => ({ width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: t.danger + '66', backgroundColor: t.danger + '14', opacity: pressed ? 0.7 : 1 })}><Icon name="trash-2" size={20} color={t.danger} /></Pressable>
        <View style={{ flex: 1 }}><Button label="Save changes" disabled={!dirty} onPress={save} /></View>
      </View>}>
      <AmountInput hero color={r.type === 'income' ? t.income : r.type === 'transfer' ? t.text : t.expense} label="Amount" value={amount} onChange={v => { setAmount(v); setErr(''); }} error={err} />
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 }}>
          <View style={ic}><Icon name="edit-3" size={18} color={t.muted} /></View>
          <View style={{ flex: 1 }}>
            {title ? <Txt v="caption" color="muted" style={{ fontSize: 13, lineHeight: 15 }}>Title</Txt> : null}
            <TextInput maxFontSizeMultiplier={1.3} value={title} onChangeText={setTitle} placeholder="Title" placeholderTextColor={t.muted} accessibilityLabel="Repeat title" maxLength={40} style={[{ padding: 0, margin: 0, height: 20, lineHeight: 20, fontFamily: t.font.semi, fontSize: 15, color: t.text, textAlignVertical: 'top' }, noOutline]} />
          </View>
        </View>
        {r.type !== 'transfer' ? (
          <>
            <View style={{ height: 1, backgroundColor: t.line }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62 }} accessible accessibilityLabel={`Category: ${cat?.name ?? 'none'}`}>
              <View style={ic}><Icon name={(catRoot?.icon ?? 'tag') as never} size={18} color={catRoot?.color ?? t.muted} /></View>
              <View style={{ flex: 1 }}>
                <Txt v="caption" color="muted" style={{ fontSize: 13 }}>Category</Txt>
                <Txt v="body" color="muted" numberOfLines={1}>{cat?.name ?? 'None'}</Txt>
              </View>
            </View>
          </>
        ) : null}
      </Card>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <Pressable onPress={() => { useRepeatDraft.getState().open({ cfg, start: anchor ?? next ?? r.start, allowNever: false, moveStart: true }); router.push('/repeat/schedule'); }} accessibilityRole="button" accessibilityLabel="Repeat"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, opacity: pressed ? 0.6 : 1 })}>
          <View style={ic}><Icon name="repeat" size={18} color={t.accent} /></View>
          <View style={{ flex: 1 }}><Txt v="caption" color="muted" style={{ fontSize: 13 }}>Repeat</Txt><Txt v="semi">{repText(cfg, anchor ?? next ?? r.start)}</Txt></View>
          <Icon name="chevron-right" size={16} color={t.muted} />
        </Pressable>
        <View style={{ height: 1, backgroundColor: t.line }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62 }}>
          <View style={ic}><Icon name="calendar" size={18} color={t.muted} /></View>
          <View style={{ flex: 1 }}>
            <Txt v="caption" color="muted" style={{ fontSize: 13 }}>Next payment</Txt>
            <Txt v="body" color="muted">{!r.active ? 'Paused' : next ? fdate(next) : 'Finished'}</Txt>
          </View>
        </View>
      </Card>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62 }}>
          <View style={ic}><Icon name="power" size={18} color={r.active ? t.accent : t.muted} /></View>
          <View style={{ flex: 1 }}>
            <Txt v="semi">{r.active ? 'Active' : 'Paused'}</Txt>
            <Txt v="caption" color={r.problem ? 'warn' : 'muted'} style={{ fontSize: 13 }}>{r.problem ? 'Paused: its account is archived or missing' : r.active ? 'Shows up when it is due' : 'Adds nothing until switched on'}</Txt>
          </View>
          <Toggle value={r.active} onChange={on => setRepeatActive(r.id, on)} label="Repeat on or off" />
        </View>
      </Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
        <Icon name="mc:information-outline" size={16} color={t.muted} />
        <Txt v="caption" color="muted" style={{ fontSize: 13 }}>Changes apply to future payments only.</Txt>
      </View>
      <ConfirmPopup visible={ask} title="Delete this repeat?" detail="Entries it already added stay in your transactions. Nothing new is added." onCancel={() => setAsk(false)} onConfirm={() => { setAsk(false); goBack(router); removeRepeat(r.id); }} />
    </FormScreen>
  );
}
