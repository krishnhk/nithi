import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import type { Settings as SettingsT } from '../src/domain/types';
import { Screen } from '../src/ui/Screen';
import { Txt } from '../src/ui/Txt';
import { Popup } from '../src/ui/Popup';
import { Button } from '../src/ui/Button';
import { pickBackup, shareText, stamp, toBackup, toCsv, type Snapshot } from '../src/lib/dataIO';
import { cancelDaily, remindersScheduled, scheduleDaily } from '../src/lib/reminder';
import { Label, Row } from '../src/ui/SettingsRow';
import { useRouter } from 'expo-router';

const THEMES: { key: SettingsT['theme']; label: string; hint: string }[] = [{ key: 'system', label: 'System', hint: 'Follows your phone' }, { key: 'light', label: 'Light', hint: 'Always light' }, { key: 'dark', label: 'Dark', hint: 'Always dark' }];

export default function Settings() {
  const t = useTheme(); const router = useRouter();
  const { accounts, categories, txns, goals, people, ledger, budgets, settings, setTheme, setReminder, restore, eraseAll } = useStore();
  const [dlg, setDlg] = useState<null | 'export' | 'restore' | 'erase'>(null);
  const [notice, setNotice] = useState<null | { title: string; body: string }>(null);
  const [pending, setPending] = useState<Snapshot | null>(null);
    const snap = (): Snapshot => ({ accounts, categories, txns, goals, settings, people, ledger, budgets });
  const fail = (e: unknown) => setNotice({ title: 'Something went wrong', body: e instanceof Error ? e.message : 'Please try again.' });
  const run = async (fn: () => Promise<void>) => { setDlg(null); try { await fn(); } catch (e) { fail(e); } };

  // The store is in memory, so pick up a reminder that is already scheduled on the device.
  useEffect(() => { remindersScheduled().then(on => { if (on) setReminder(true); }).catch(() => {}); }, [setReminder]);

  const flipReminder = () => run(async () => {
    if (settings.reminderOn) { await cancelDaily(); setReminder(false); return; }
    if (await scheduleDaily()) setReminder(true);
    else setNotice({ title: 'Notifications are off', body: 'Allow notifications for nithi in your phone settings to get daily reminders.' });
  });
  const doRestore = () => run(async () => { if (pending) { restore(pending); setPending(null); setNotice({ title: 'Data imported', body: 'Your accounts, categories and transactions were replaced with the imported file.' }); } });
  const chooseFile = () => run(async () => { const d = await pickBackup(); if (d) { setPending(d); setDlg('restore'); } });
  return (
    <Screen header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Settings</Txt>}>
      <Label first>Appearance</Label>
      <View style={{ flexDirection: 'row', backgroundColor: t.surface2, borderRadius: 14, padding: 4, gap: 4 }}>
        {THEMES.slice().sort((x, y) => ['light', 'dark', 'system'].indexOf(x.key) - ['light', 'dark', 'system'].indexOf(y.key)).map(o => {
          const on = settings.theme === o.key;
          return (
            <Pressable key={o.key} onPress={() => setTheme(o.key)} accessibilityRole="radio" accessibilityLabel={`${o.label} theme`} accessibilityState={{ selected: on }}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: on ? t.bg : 'transparent' }}>
              <Txt v="semi" color={on ? 'text' : 'muted'} style={{ fontSize: 13.5 }}>{o.label}</Txt>
            </Pressable>
          );
        })}
      </View>

      <Label>Reminders</Label>
      <Row icon="bell" title="Daily reminder" toggle={settings.reminderOn} onPress={flipReminder} last />

      <Label>Security</Label>
      <Row icon="lock" title="App lock" value={settings.appLock ? 'On' : 'Off'} onPress={() => router.push('/app-lock')} last />

      <Label>Backup</Label>
      <View>
        <Row icon="download" title="Export data" value="CSV or JSON" onPress={() => setDlg('export')} />
        <Row icon="upload" title="Import data" value="JSON" onPress={chooseFile} last />
      </View>

      <Label danger>Danger zone</Label>
      <Row icon="trash-2" title="Erase all data" danger onPress={() => setDlg('erase')} last />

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
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>All accounts, transactions, friends and your UPI ID will be deleted and categories reset to the defaults. Back up first if you may need them. This can&apos;t be undone.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Erase everything" variant="danger" onPress={() => run(async () => { eraseAll(); await cancelDaily(); setReminder(false); setNotice({ title: 'Data erased', body: 'nithi is now empty. Add an account to start again.' }); })} />
          <Button label="Cancel" variant="secondary" onPress={() => setDlg(null)} />
        </View>
      </Popup>
      <Popup visible={!!notice} onClose={() => setNotice(null)} title={notice?.title ?? ''}>
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>{notice?.body}</Txt>
        <View style={{ paddingBottom: 8 }}><Button label="OK" onPress={() => setNotice(null)} /></View>
      </Popup>
    </Screen>
  );
}
