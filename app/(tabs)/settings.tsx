import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import type { Settings as SettingsT } from '../../src/domain/types';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Icon } from '../../src/ui/Icon';
import { Segmented } from '../../src/ui/Segmented';
import { AccountSheet } from '../../src/ui/Pickers';
import { Popup } from '../../src/ui/Popup';
import { Button } from '../../src/ui/Button';
import { TextField } from '../../src/ui/TextField';
import { TimePanel } from '../../src/ui/TimePanel';
import { fmtTime } from '../../src/domain/dates';
import { pickBackup, shareText, stamp, toBackup, toCsv, type Snapshot } from '../../src/lib/dataIO';
import { SEED_ACCOUNTS, SEED_CATEGORIES, SEED_GOALS, SEED_TXNS } from '../../src/data/seed';
import { inr } from '../../src/ui/format';
import { cancelDaily, scheduledTime, scheduleDaily } from '../../src/lib/reminder';

/** One row: icon tile, title, value on the right, chevron. */
function Row({ icon, title, value, onPress, last, danger }: { icon: string; title: string; value?: string; onPress: () => void; last?: boolean; danger?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: danger ? t.danger + '22' : t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={18} color={danger ? t.danger : t.accent} /></View>
      <Txt v="semi" style={{ flex: 1, color: danger ? t.danger : t.text }}>{title}</Txt>
      {value ? <Txt v="caption" color="muted" numberOfLines={1} style={{ maxWidth: 140 }}>{value}</Txt> : null}
      <Icon name="chevron-right" size={18} color={t.muted} />
    </Pressable>
  );
}

const Fact = ({ k, v, last }: { k: string; v: string; last?: boolean }) => {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line }}>
      <Txt v="caption" color="muted">{k}</Txt><Txt v="caption">{v}</Txt>
    </View>
  );
};

export default function Settings() {
  const t = useTheme(); const router = useRouter();
  const { accounts, categories, txns, goals, people, ledger, settings, setUpiId, setTheme, setDefaultAccount, setReminder, restore, eraseAll } = useStore();
  const [pick, setPick] = useState(false);
  const [dlg, setDlg] = useState<null | 'export' | 'restore' | 'erase' | 'reminder' | 'upi'>(null);
  const [notice, setNotice] = useState<null | { title: string; body: string }>(null);
  const [upi, setUpi] = useState('');
  const [pending, setPending] = useState<Snapshot | null>(null);
  const [rOn, setROn] = useState(false), [rTime, setRTime] = useState('21:00');
  const snap = (): Snapshot => ({ accounts, categories, txns, goals, settings, people, ledger });
  const fail = (e: unknown) => setNotice({ title: 'Something went wrong', body: e instanceof Error ? e.message : 'Please try again.' });
  const run = async (fn: () => Promise<void>) => { setDlg(null); try { await fn(); } catch (e) { fail(e); } };

  // The store is in memory, so pick up a reminder that is already scheduled on the device.
  useEffect(() => { scheduledTime().then(tm => { if (tm) setReminder(true, tm); }).catch(() => {}); }, [setReminder]);

  const openReminder = () => { setROn(settings.reminderOn); setRTime(settings.reminderTime); setDlg('reminder'); };
  const saveReminder = () => run(async () => {
    if (!rOn) { await cancelDaily(); setReminder(false, rTime); return; }
    if (await scheduleDaily(rTime)) { setReminder(true, rTime); setNotice({ title: 'Reminder set', body: `You will be reminded every day at ${fmtTime(rTime)}.` }); }
    else { setReminder(false, rTime); setNotice({ title: 'Notifications are off', body: 'Allow notifications for nithi in your phone settings to get a daily reminder.' }); }
  });
  const doRestore = () => run(async () => { if (pending) { restore(pending); setPending(null); setNotice({ title: 'Data imported', body: 'Your accounts, categories and transactions were replaced with the imported file.' }); } });
  const chooseFile = () => run(async () => { const d = await pickBackup(); if (d) { setPending(d); setDlg('restore'); } });
  const loadDemo = () => { setPending({ accounts: SEED_ACCOUNTS, categories: SEED_CATEGORIES, txns: SEED_TXNS, goals: SEED_GOALS, settings: { ...settings, defaultAccountId: SEED_ACCOUNTS[0].id } }); setDlg('restore'); };
  const def = accounts.find(a => a.id === settings.defaultAccountId);
  return (
    <Screen rule header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Settings</Txt>}>
      <Card style={{ gap: 12 }}>
        <Txt v="semi">Theme</Txt>
        <Segmented<SettingsT['theme']> options={[{ key: 'system', label: 'System' }, { key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }]} value={settings.theme} onChange={setTheme} />
      </Card>

      <Txt v="h" style={{ marginTop: 10 }}>Preferences</Txt>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <Row icon="credit-card" title="Default account" value={def?.name} onPress={() => setPick(true)} />
        <Row icon="bell" title="Daily reminder" value={settings.reminderOn ? fmtTime(settings.reminderTime) : 'Off'} onPress={openReminder} />
        <Row icon="at-sign" title="UPI ID" value={settings.upiId || 'Not set'} onPress={() => { setUpi(settings.upiId ?? ''); setDlg('upi'); }} />
        <Row icon="tag" title="Categories" onPress={() => router.push({ pathname: '/category/manage', params: { kind: 'expense' } })} last />
      </Card>

      <Txt v="h" style={{ marginTop: 10 }}>Data</Txt>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <Row icon="share" title="Export data" value="CSV or JSON" onPress={() => setDlg('export')} />
        <Row icon="upload" title="Import data" value="JSON" onPress={chooseFile} />
        <Row icon="database" title="Load demo data" value="Sample" onPress={loadDemo} />
        <Row icon="trash-2" title="Erase all data" danger onPress={() => setDlg('erase')} last />
      </Card>

      <Txt v="h" style={{ marginTop: 10 }}>About</Txt>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
        <Fact k="Version" v={Constants.expoConfig?.version ?? '1.0.0'} />
        <Fact k="Data" v="Stored on this device" last />
      </Card>

      <View style={{ alignItems: 'center', gap: 2, paddingVertical: 18 }}>
        <Txt style={{ fontFamily: t.font.brand, fontSize: 26, lineHeight: 32, color: t.brand }}>nithi</Txt>
        <Txt v="caption" color="muted">Your Money. Your Control.</Txt>
      </View>

      <Popup visible={dlg === 'export'} onClose={() => setDlg(null)} title="Export data">
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>CSV opens in Excel or Google Sheets. JSON includes everything and can be restored later.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Export as CSV" onPress={() => run(() => shareText(`nithi-transactions-${stamp()}.csv`, toCsv({ txns, accounts, categories }), 'text/csv'))} />
          <Button label="Export as JSON" variant="secondary" onPress={() => run(() => shareText(`nithi-data-${stamp()}.json`, toBackup(snap()), 'application/json'))} />
        </View>
      </Popup>
      <Popup visible={dlg === 'restore'} onClose={() => { setDlg(null); setPending(null); }} title="Import this data?">
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>{pending ? `${pending.accounts.length} accounts, ${pending.txns.length} transactions and ${pending.categories.length} categories. ` : ''}This replaces everything currently in the app.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Import" variant="danger" onPress={doRestore} />
          <Button label="Cancel" variant="secondary" onPress={() => { setDlg(null); setPending(null); }} />
        </View>
      </Popup>
      <Popup visible={dlg === 'erase'} onClose={() => setDlg(null)} title="Erase all data?">
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>All accounts, transactions and goals will be deleted and categories reset to the defaults. Back up first if you may need them. This can&apos;t be undone.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Erase everything" variant="danger" onPress={() => run(async () => { eraseAll(); await cancelDaily(); setReminder(false); setNotice({ title: 'Data erased', body: 'nithi is now empty. Add an account to start again.' }); })} />
          <Button label="Cancel" variant="secondary" onPress={() => setDlg(null)} />
        </View>
      </Popup>
      <Popup visible={dlg === 'reminder'} onClose={() => setDlg(null)} title="Daily reminder">
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 12 }}>A gentle nudge each day to log your spending.</Txt>
        <Segmented options={[{ key: 'off', label: 'Off' }, { key: 'on', label: 'On' }]} value={rOn ? 'on' : 'off'} onChange={k => setROn(k === 'on')} />
        {rOn && <TimePanel value={rTime} onChange={setRTime} />}
        <View style={{ paddingTop: 14, paddingBottom: 8 }}><Button label="Save" onPress={saveReminder} /></View>
      </Popup>
      <Popup visible={dlg === 'upi'} onClose={() => setDlg(null)} title="UPI ID">
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 12 }}>Added to payment reminders you send to friends, so they can pay you back in one tap.</Txt>
        <TextField label="UPI ID" value={upi} onChangeText={setUpi} placeholder="name@bank" autoCapitalize="none" autoCorrect={false} />
        <View style={{ paddingTop: 14, paddingBottom: 8 }}><Button label="Save" onPress={() => { setUpiId(upi.trim()); setDlg(null); }} /></View>
      </Popup>
      <Popup visible={!!notice} onClose={() => setNotice(null)} title={notice?.title ?? ''}>
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>{notice?.body}</Txt>
        <View style={{ paddingBottom: 8 }}><Button label="OK" onPress={() => setNotice(null)} /></View>
      </Popup>

      <AccountSheet visible={pick} onClose={() => setPick(false)} title="Default account" selected={settings.defaultAccountId} onSelect={id => { setDefaultAccount(id); setPick(false); }} />
    </Screen>
  );
}
