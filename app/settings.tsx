import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import type { Settings as SettingsT } from '../src/domain/types';
import { CURRENCIES, currencyOf } from '../src/domain/currency';
import { Screen } from '../src/ui/Screen';
import { Txt } from '../src/ui/Txt';
import { Icon } from '../src/ui/Icon';
import { AccountSheet } from '../src/ui/Pickers';
import { Popup } from '../src/ui/Popup';
import { Button } from '../src/ui/Button';
import { TextField } from '../src/ui/TextField';
import { pickBackup, shareText, stamp, toBackup, toCsv, type Snapshot } from '../src/lib/dataIO';
import { cancelDaily, remindersScheduled, scheduleDaily } from '../src/lib/reminder';

/** One row: icon tile, title, value on the right, chevron. */
function Row({ icon, title, value, onPress, last, danger, disabled, toggle }: { icon: string; title: string; value?: string; onPress: () => void; last?: boolean; danger?: boolean; disabled?: boolean; toggle?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole={toggle === undefined ? 'button' : 'switch'} accessibilityLabel={title} accessibilityState={toggle === undefined ? { disabled: !!disabled } : { disabled: !!disabled, checked: toggle }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, opacity: disabled ? 0.45 : pressed ? 0.6 : 1 })}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: danger ? t.danger + '22' : t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={18} color={danger ? t.danger : t.muted} /></View>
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

/** Small uppercase section label. */
const Label = ({ children, danger, first }: { children: string; danger?: boolean; first?: boolean }) => {
  const t = useTheme();
  return <Txt v="caption" style={{ fontFamily: t.font.semi, fontSize: 11.5, letterSpacing: 0.8, textTransform: 'uppercase', color: danger ? t.danger : t.muted, marginTop: first ? 0 : 6, marginBottom: -4 }}>{children}</Txt>;
};

const THEMES: { key: SettingsT['theme']; label: string; hint: string }[] = [{ key: 'system', label: 'System', hint: 'Follows your phone' }, { key: 'light', label: 'Light', hint: 'Always light' }, { key: 'dark', label: 'Dark', hint: 'Always dark' }];

export default function Settings() {
  const t = useTheme(); const router = useRouter();
  const { accounts, categories, txns, goals, people, ledger, budgets, settings, setUpiId, setTheme, setCurrency, setDefaultAccount, setReminder, restore, eraseAll } = useStore();
  const [pick, setPick] = useState(false);
  const [dlg, setDlg] = useState<null | 'export' | 'restore' | 'erase' | 'upi' | 'currency'>(null);
  const [notice, setNotice] = useState<null | { title: string; body: string }>(null);
  const [upi, setUpi] = useState('');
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
  const def = accounts.find(a => a.id === settings.defaultAccountId);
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

      <Label>Money</Label>
      <View>
        <Row icon="credit-card" title="Default account" value={def?.name ?? (accounts.some(a => !a.archived) ? undefined : 'No accounts yet')} disabled={!accounts.some(a => !a.archived)} onPress={() => setPick(true)} />
        <Row icon="dollar-sign" title="Currency" value={`${currencyOf(settings.currency).name} (${currencyOf(settings.currency).symbol.trim()})`} onPress={() => setDlg('currency')} />
        <Row icon="at-sign" title="UPI ID" value={settings.upiId || 'Not set'} onPress={() => { setUpi(settings.upiId ?? ''); setDlg('upi'); }} />
        <Row icon="tag" title="Categories" onPress={() => router.push({ pathname: '/category/manage', params: { kind: 'expense' } })} last />
      </View>

      <Label>Reminders</Label>
      <Row icon="bell" title="Daily reminder" toggle={settings.reminderOn} onPress={flipReminder} last />

      <Label>Backup</Label>
      <View>
        <Row icon="download" title="Export data" value="CSV or JSON" onPress={() => setDlg('export')} />
        <Row icon="upload" title="Import data" value="JSON" onPress={chooseFile} last />
      </View>

      <Label danger>Danger zone</Label>
      <Row icon="trash-2" title="Erase all data" danger onPress={() => setDlg('erase')} last />

      <View style={{ alignItems: 'center', gap: 2, paddingVertical: 18 }}>
        <Txt style={{ fontFamily: t.font.brand, fontSize: 26, lineHeight: 32, color: t.brand }}>nithi</Txt>
        <Txt v="caption" color="muted">Your Money. Your Control.</Txt>
      </View>

      <Popup visible={dlg === 'currency'} onClose={() => setDlg(null)} title="Currency">
        <Txt v="caption" color="muted" style={{ fontSize: 13, marginTop: -4, marginBottom: 8 }}>Only the symbol changes. Amounts are not converted.</Txt>
        <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
          {CURRENCIES.map((c, i) => {
            const on = c.code === currencyOf(settings.currency).code;
            return (
              <Pressable key={c.code} onPress={() => { setCurrency(c.code); setDlg(null); }} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${c.name}, ${c.code}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Txt v="semi" color="accent" style={{ fontSize: c.symbol.trim().length > 2 ? 11 : 17 }}>{c.symbol.trim()}</Txt></View>
                <View style={{ flex: 1 }}><Txt v="semi">{c.name}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12.5 }}>{c.code}</Txt></View>
                {on && <Icon name="check" size={18} color={t.text} />}
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={{ height: 12 }} />
      </Popup>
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
