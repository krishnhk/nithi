import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { CASH_ACCOUNT } from '../src/data/seed';
import { Txt } from '../src/ui/Txt';
import { Button } from '../src/ui/Button';
import { AmountInput } from '../src/ui/AmountInput';
import { noOutline } from '../src/ui/TextField';
import { Icon } from '../src/ui/Icon';
import { inr } from '../src/ui/format';
import { WelcomeBackdrop } from '../src/ui/WelcomeBackdrop';
import { toast } from '../src/ui/Toast';
import { pickBackup } from '../src/lib/dataIO';
import { cancelDaily, scheduleDaily } from '../src/lib/reminder';

const STEPS = 4;

/** First-run slides: welcome, restore a backup, opening balance and UPI, daily reminder. Shown once. */
export default function Welcome() {
  const t = useTheme(), router = useRouter(), insets = useSafeAreaInsets();
  const { settings, updateAccount, setUpiId, setReminder, restore, finishOnboarding } = useStore();
  const [i, setI] = useState(0), [cash, setCash] = useState(''), [upi, setUpi] = useState(''), [warn, setWarn] = useState('');
  const finish = () => { finishOnboarding(); router.replace('/'); };
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (i > 0) { setI(i - 1); return true; } return false; });
    return () => sub.remove();
  }, [i]);

  const chooseBackup = async () => {
    try { const d = await pickBackup(); if (d) { restore(d); toast('Backup restored'); router.replace('/'); } }
    catch (e) { toast(e instanceof Error ? e.message : 'Could not read that file'); }
  };
  const saveSetup = () => { updateAccount(CASH_ACCOUNT.id, { opening: Math.max(0, Number(cash) || 0) }); if (upi.trim()) setUpiId(upi.trim()); setI(3); };
  const flipReminder = async () => {
    setWarn('');
    if (settings.reminderOn) { await cancelDaily(); setReminder(false); return; }
    if (await scheduleDaily()) setReminder(true); else setWarn('Notifications are off. You can allow them in your phone settings, or turn this on later in Settings.');
  };

  const h = (a: string, b: string) => <Txt v="display" style={{ fontSize: 31, lineHeight: 35, letterSpacing: -1 }}>{a}{'\n'}<Txt v="display" color="accent" style={{ fontSize: 31, lineHeight: 35, letterSpacing: -1 }}>{b}</Txt></Txt>;
  const sub = (s: string) => <Txt color="muted" style={{ fontSize: 15, lineHeight: 22 }}>{s}</Txt>;

  const slides = [
    { body: <>{h('Your money,', 'made simple.')}{sub('Works offline, with no account needed. Your data never leaves this phone.')}
      <View style={{ gap: 14, marginTop: 10 }}>
        {([['trending-up', 'Expenses and income', 'Log in seconds, see where it goes'], ['users', 'Split with people', 'Share a bill and settle up later'], ['repeat', 'Lent and borrowed', 'Never lose track of who owes what']] as const).map(([icon, title, note]) => (
          <View key={title} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={t.accent} /></View>
            <View style={{ flex: 1 }}><Txt v="h">{title}</Txt><Txt v="caption" color="muted">{note}</Txt></View>
          </View>
        ))}
      </View></>,
      foot: <Button label="Get started" onPress={() => setI(1)} /> },
    { body: <>{h('New here, or', 'coming back?')}{sub('Start fresh, or pick up where you left off.')}
      <View style={{ gap: 12, marginTop: 8 }}>
        {([
          { icon: 'plus', title: 'Start fresh', note: 'Set up in under a minute', on: () => setI(2), strong: true },
          { icon: 'upload', title: 'Restore a backup', note: 'Open a backup file from this phone', on: chooseBackup, strong: false },
        ] as const).map(o => (
          <Pressable key={o.title} onPress={o.on} accessibilityRole="button" accessibilityLabel={o.title}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: o.strong ? t.accentSoft : t.surface, borderWidth: 1, borderColor: o.strong ? t.accent + '66' : t.line, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: o.strong ? t.accent : t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={o.icon} size={20} color={o.strong ? t.bg : t.muted} /></View>
            <View style={{ flex: 1, gap: 2 }}><Txt v="h">{o.title}</Txt><Txt v="caption" color="muted">{o.note}</Txt></View>
            <Icon name="chevron-right" size={18} color={t.muted} />
          </Pressable>
        ))}
      </View></>,
      foot: <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 14 }}>Everything stays on this phone.</Txt> },
    { body: <>{h('Set up', 'your money')}{sub('Cash is ready. Enter what you have right now.')}
      <View style={{ alignItems: 'center', gap: 2, paddingTop: 6 }}>
        <Txt v="caption" color="muted" style={{ marginBottom: -16 }}>Cash in hand</Txt>
        <AmountInput hero label="Cash balance" value={cash} onChange={setCash} />
        <Txt v="caption" color="muted" style={{ marginTop: -18, minHeight: 18 }}>{cash && !isNaN(Number(cash)) ? inr(Number(cash)) : 'You can change this later'}</Txt>
      </View>
      <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 20, overflow: 'hidden', marginTop: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 58 }}>
          <Txt v="semi" numberOfLines={1} style={{ flexShrink: 0 }}>UPI ID</Txt>
          <TextInput maxFontSizeMultiplier={1.3} value={upi} onChangeText={setUpi} placeholder="name@bank (optional)" placeholderTextColor={t.muted} autoCapitalize="none" autoCorrect={false} accessibilityLabel="UPI ID"
            style={{ flex: 1, fontSize: 15, color: t.text, fontFamily: t.font.medium, paddingVertical: 8, ...noOutline }} />
        </View>
        <View style={{ height: 1, backgroundColor: t.line }} />
        <Pressable onPress={() => router.push('/account/new')} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 58, opacity: pressed ? 0.6 : 1 })}>
          <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={16} color={t.accent} /></View>
          <Txt v="semi" style={{ flex: 1 }}>Add a bank or wallet</Txt>
          <Icon name="chevron-right" size={18} color={t.muted} />
        </Pressable>
      </View>
      <Txt v="caption" color="muted" style={{ paddingHorizontal: 4 }}>Your UPI ID lets people pay you straight from your reminders.</Txt></>,
      foot: <Button label="Next" onPress={saveSetup} /> },
    { body: <>{h('Never forget', 'to log.')}{sub('A few gentle nudges through the day so nothing goes unlogged.')}
      <View style={{ backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: 20, padding: 16, gap: 14, marginTop: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="bell" size={19} color={t.accent} /></View>
          <View style={{ flex: 1 }}><Txt v="h">Daily reminder</Txt><Txt v="caption" color="muted">Every evening at {(() => { const [hh, mm] = settings.reminderTime.split(':').map(Number); return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`; })()}</Txt></View>
          <Switch value={settings.reminderOn} onValueChange={flipReminder} trackColor={{ true: t.accent, false: t.line }} thumbColor="#FFFFFF" accessibilityLabel="Daily reminder" />
        </View>
        <View style={{ backgroundColor: t.surface2, borderRadius: 14, padding: 12, gap: 2 }}>
          <Txt v="caption" color="muted" style={{ fontSize: 12 }}>NITHI · now</Txt>
          <Txt v="semi" style={{ fontSize: 14 }}>Anything to log today?</Txt>
          <Txt v="caption" color="muted">Take ten seconds to add today&apos;s spending.</Txt>
        </View>
      </View>
      {warn ? <Txt v="caption" color="warn">{warn}</Txt> : null}
      <Txt v="caption" color="muted" style={{ paddingHorizontal: 4 }}>You can change the time or turn this off any time in Settings.</Txt></>,
      foot: <Button label="Start tracking" onPress={finish} /> },
  ];
  const s = slides[i];
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.bg }}>{/* lifts the field and the button above the keyboard (the window does not resize on edge-to-edge Android) */}
      <WelcomeBackdrop step={i} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: insets.top + 14, paddingHorizontal: 22, minHeight: 56 + insets.top }}>
        {i > 0 ? <Pressable onPress={() => setI(i - 1)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back"><Txt v="label" color="muted">‹ Back</Txt></Pressable> : <View />}
        {i < STEPS - 1 && <Pressable onPress={finish} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip"><Txt v="label" color="muted">Skip</Txt></Pressable>}
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 16, paddingHorizontal: 22, paddingVertical: 20 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{s.body}</ScrollView>
      <View style={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: 16 + insets.bottom }}>{s.foot}</View>
    </KeyboardAvoidingView>
  );
}
