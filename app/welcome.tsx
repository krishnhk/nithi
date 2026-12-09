import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { CASH_ACCOUNT } from '../src/data/seed';
import { Txt } from '../src/ui/Txt';
import { Button } from '../src/ui/Button';
import { AmountInput } from '../src/ui/AmountInput';
import { TextField } from '../src/ui/TextField';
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
      <View style={{ gap: 12, marginTop: 6 }}>{['Expenses and income', 'Split with friends', 'Lent and borrowed'].map(x => <View key={x} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.accent }} /><Txt v="semi">{x}</Txt></View>)}</View></>,
      foot: <Button label="Get started" onPress={() => setI(1)} /> },
    { body: <>{h('New here, or', 'coming back?')}{sub('Restore a backup file to continue where you left off.')}</>,
      foot: <View style={{ gap: 6 }}><Button label="Set up new" onPress={() => setI(2)} /><Pressable onPress={chooseBackup} accessibilityRole="button" hitSlop={8} style={{ alignItems: 'center', paddingVertical: 12 }}><Txt v="semi" color="muted">Restore from backup</Txt></Pressable></View> },
    { body: <>{h('Set up', 'your money')}{sub('Cash is ready. Enter what you have right now.')}
      <AmountInput label="Cash balance" value={cash} onChange={setCash} />
      <Pressable onPress={() => router.push('/account/new')} accessibilityRole="button" hitSlop={8}><Txt v="semi" color="accent">+ Add a bank or wallet</Txt></Pressable>
      <TextField label="UPI ID (optional)" value={upi} onChangeText={setUpi} placeholder="name@bank" autoCapitalize="none" autoCorrect={false} hint="Friends can pay you straight from your reminders." /></>,
      foot: <Button label="Next" onPress={saveSetup} /> },
    { body: <>{h('Never forget', 'to log.')}{sub('A few gentle nudges through the day so nothing goes unlogged.')}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: t.line }}>
        <Txt v="semi">Daily reminder</Txt>
        <Switch value={settings.reminderOn} onValueChange={flipReminder} trackColor={{ true: t.accent, false: t.line }} thumbColor="#FFFFFF" accessibilityLabel="Daily reminder" />
      </View>
      {warn ? <Txt v="caption" color="warn">{warn}</Txt> : null}</>,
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
