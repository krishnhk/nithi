import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { CURRENCIES, currencyOf } from '../domain/currency';
import { Txt } from './Txt';
import { Icon } from './Icon';
import { AccountSheet } from './Pickers';
import { Popup } from './Popup';
import { Button } from './Button';
import { TextField, noOutline } from './TextField';
import { Label, Row } from './SettingsRow';
import { picked } from './picked';

/** The money settings: the account new entries use, the currency symbol and the UPI ID on reminders. Shown at the top of Settings. */
export function MoneySettings() {
  const t = useTheme();
  const { accounts, settings, setUpiId, setCurrency, setDefaultAccount } = useStore();
  const [pick, setPick] = useState(false);
  const [dlg, setDlg] = useState<null | 'upi' | 'currency'>(null);
  const [upi, setUpi] = useState('');
  const [cq, setCq] = useState('');
  const cn = cq.trim().toLowerCase();
  const shown = cn ? CURRENCIES.filter(c => c.name.toLowerCase().includes(cn) || c.code.toLowerCase().includes(cn) || c.symbol.trim().toLowerCase().includes(cn)) : CURRENCIES;
  const upiOk = /^[a-z0-9._-]{2,}@[a-z][a-z0-9]{1,}$/i.test(upi.trim());
  const def = accounts.find(a => a.id === settings.defaultAccountId);
  return (
    <>
      <Label first>Money</Label>
      <View>
        <Row icon="credit-card" title="Default account" value={def?.name ?? (accounts.some(a => !a.archived) ? undefined : 'No accounts yet')} disabled={!accounts.some(a => !a.archived)} onPress={() => setPick(true)} />
        <Row icon="dollar-sign" title="Currency" value={`${currencyOf(settings.currency).name} (${currencyOf(settings.currency).symbol.trim()})`} onPress={() => { setCq(''); setDlg('currency'); }} />
        <Row icon="at-sign" title="UPI ID" value={settings.upiId || 'Not set'} onPress={() => { setUpi(settings.upiId ?? ''); setDlg('upi'); }} last />
      </View>

      <Popup visible={dlg === 'currency'} onClose={() => setDlg(null)} title="Currency">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, borderRadius: 12, backgroundColor: t.surface2, paddingHorizontal: 12, marginTop: 6, marginBottom: 6 }}>
          <Icon name="search" size={16} color={t.muted} />
          <TextInput maxFontSizeMultiplier={1.3} value={cq} onChangeText={setCq} placeholder="Search currency" placeholderTextColor={t.muted} accessibilityLabel="Search currency" autoCapitalize="none" autoCorrect={false}
            style={[{ flex: 1, fontFamily: t.font.medium, fontSize: 15, color: t.text }, noOutline]} />
          {cq ? <Pressable onPress={() => setCq('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search"><Icon name="x" size={16} color={t.muted} /></Pressable> : null}
        </View>
        <ScrollView style={{ maxHeight: 320, marginHorizontal: -10 }} contentContainerStyle={{ paddingHorizontal: 10 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {!shown.length ? <Txt v="caption" color="muted" style={{ paddingVertical: 16, textAlign: 'center' }}>No currency matches “{cq.trim()}”.</Txt> : null}
          {shown.map((c, i) => {
            const on = c.code === currencyOf(settings.currency).code;
            return (
              <Pressable key={c.code} onPress={() => { setCurrency(c.code); setDlg(null); }} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${c.name}, ${c.code}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, ...picked(t, on) }}>
                <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Txt v="semi" color="accent" style={{ fontSize: c.symbol.trim().length > 2 ? 11 : 17 }}>{c.symbol.trim()}</Txt></View>
                <View style={{ flex: 1 }}><Txt v="semi">{c.name}</Txt><Txt v="caption" color="muted" style={{ fontSize: 13 }}>{c.code}</Txt></View>
              </Pressable>
            );
          })}
        </ScrollView>
        <Txt v="caption" color="muted" style={{ fontSize: 13, textAlign: 'center', paddingTop: 10, paddingBottom: 4 }}>Only the symbol changes. Amounts are not converted.</Txt>
      </Popup>
      <Popup visible={dlg === 'upi'} onClose={() => setDlg(null)} title="UPI ID">
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 12 }}>Used in payment reminders you send.</Txt>
        <TextField label="UPI ID" value={upi} onChangeText={setUpi} placeholder="name@bank" autoCapitalize="none" autoCorrect={false} error={upi.trim() && upi.includes('@') && !upiOk ? 'Use the form name@bank' : undefined} />
        {upiOk ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}><Icon name="check-circle" size={15} color={t.accent} /><Txt v="caption" color="accent">Looks good</Txt></View> : null}
        <View style={{ paddingTop: 14, paddingBottom: 8 }}><Button label="Save" disabled={!!upi.trim() && !upiOk} onPress={() => { setUpiId(upi.trim()); setDlg(null); }} /></View>
      </Popup>
      <AccountSheet visible={pick} onClose={() => setPick(false)} title="Default account" selected={settings.defaultAccountId} onSelect={id => { setDefaultAccount(id); setPick(false); }} />
    </>
  );
}
