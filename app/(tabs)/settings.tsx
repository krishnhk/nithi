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
import { AccountSheet } from '../../src/ui/Pickers';
import { Popup } from '../../src/ui/Popup';
import { Button } from '../../src/ui/Button';
import { TextField } from '../../src/ui/TextField';
import { pickBackup, shareText, stamp, toBackup, toCsv, type Snapshot } from '../../src/lib/dataIO';
import { inr } from '../../src/ui/format';
import { cancelDaily, remindersScheduled, scheduleDaily } from '../../src/lib/reminder';

/** One row: icon tile, title, value on the right, chevron. */
function Row({ icon, title, value, onPress, last, danger, disabled, toggle }: { icon: string; title: string; value?: string; onPress: () => void; last?: boolean; danger?: boolean; disabled?: boolean; toggle?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole={toggle === undefined ? 'button' : 'switch'} accessibilityLabel={title} accessibilityState={toggle === undefined ? { disabled: !!disabled } : { disabled: !!disabled, checked: toggle }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line, opacity: disabled ? 0.45 : pressed ? 0.6 : 1 })}>
      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: danger ? t.danger + '22' : t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={18} color={danger ? t.danger : t.muted} /></View>
      <Txt v="semi" style={{ flex: 1, color: danger ? t.danger : t.text }}>{title}</Txt>
      {value ? <Txt v="caption" color="muted" numberOfLines={1} style={{ maxWidth: 140 }}>{value}</Txt> : null}
      {toggle === undefined ? <Icon name="chevron-right" size={18} color={t.muted} /> : (
        <View style={{ width: 46, height: 28, borderRadius: 14, backgroundColor: toggle ? t.accent : t.surface2, borderWidth: 1, borderColor: toggle ? t.accent : t.line, justifyContent: 'center', paddingHorizontal: 3, alignItems: toggle ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: toggle ? t.onAccent : t.muted }} />
        </View>
      )}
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

const THEMES: { key: SettingsT['theme']; label: string; hint: string }[] = [{ key: 'system', label: 'System', hint: 'Follows your phone' }, { key: 'light', label: 'Light', hint: 'Always light' }, { key: 'dark', label: 'Dark', hint: 'Always dark' }];

export default function Settings() {
  const t = useTheme(); const router = useRouter();
  const { accounts, categories, txns, goals, people, ledger, settings, setUpiId, setTheme, setDefaultAccount, setReminder, restore, eraseAll } = useStore();
  const [pick, setPick] = useState(false);
  const [dlg, setDlg] = useState<null | 'export' | 'restore' | 'erase' | 'upi' | 'theme'>(null);
  const [notice, setNotice] = useState<null | { title: string; body: string }>(null);
  const [upi, setUpi] = useState('');
  const [pending, setPending] = useState<Snapshot | null>(null);
    const snap = (): Snapshot => ({ accounts, categories, txns, goals, settings, people, ledger });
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
  const def = accounts.find(a => a.id === settings.defaultAccountId);
  return (
    <Screen rule header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Settings</Txt>}>
      <Txt v="h">Appearance</Txt>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <Row icon={settings.theme === 'light' ? 'sun' : settings.theme === 'dark' ? 'moon' : 'smartphone'} title="Theme" value={THEMES.find(x => x.key === settings.theme)?.label} onPress={() => setDlg('theme')} last />
      </Card>

      <Txt v="h" style={{ marginTop: 10 }}>Money</Txt>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <Row icon="credit-card" title="Default account" value={def?.name ?? (accounts.some(a => !a.archived) ? undefined : 'No accounts yet')} disabled={!accounts.some(a => !a.archived)} onPress={() => setPick(true)} />
        <Row icon="at-sign" title="UPI ID" value={settings.upiId || 'Not set'} onPress={() => { setUpi(settings.upiId ?? ''); setDlg('upi'); }} />
        <Row icon="tag" title="Categories" onPress={() => router.push({ pathname: '/category/manage', params: { kind: 'expense' } })} last />
      </Card>

      <Txt v="h" style={{ marginTop: 10 }}>Reminders</Txt>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <Row icon="bell" title="Daily reminder" toggle={settings.reminderOn} onPress={flipReminder} last />
      </Card>

      <Txt v="h" style={{ marginTop: 10 }}>Backup</Txt>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <Row icon="download" title="Export data" value="CSV or JSON" onPress={() => setDlg('export')} />
        <Row icon="upload" title="Import data" value="JSON" onPress={chooseFile} last />
      </Card>

      <Txt v="h" style={{ marginTop: 10, color: t.danger }}>Danger zone</Txt>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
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
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>All accounts, transactions, friends and your UPI ID will be deleted and categories reset to the defaults. Back up first if you may need them. This can&apos;t be undone.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Erase everything" variant="danger" onPress={() => run(async () => { eraseAll(); await cancelDaily(); setReminder(false); setNotice({ title: 'Data erased', body: 'nithi is now empty. Add an account to start again.' }); })} />
          <Button label="Cancel" variant="secondary" onPress={() => setDlg(null)} />
        </View>
      </Popup>
      <Popup visible={dlg === 'theme'} onClose={() => setDlg(null)} title="Theme">
        <View style={{ paddingBottom: 8 }}>
          {THEMES.map((o, k) => (
            <Pressable key={o.key} onPress={() => { setTheme(o.key); setDlg(null); }} accessibilityRole="radio" accessibilityState={{ selected: settings.theme === o.key }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: k ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
              <View style={{ flex: 1 }}><Txt v="semi">{o.label}</Txt><Txt v="caption" color="muted">{o.hint}</Txt></View>
              {settings.theme === o.key && <Icon name="check" size={20} color={t.accent} />}
            </Pressable>
          ))}
        </View>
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
