import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTheme } from '../theme/tokens';
import { ACC_TYPES, accountStyle } from '../domain/accounts';
import { zodResolver } from '../lib/zodResolver';
import { FormScreen } from './FormScreen';
import { Txt } from './Txt';
import { picked } from './picked';
import { Icon } from './Icon';
import { Button } from './Button';
import { Popup } from './Popup';
import { noOutline } from './TextField';
import { currencySymbol } from './format';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter an account name.'),
  type: z.enum(ACC_TYPES),
  opening: z.string().trim().min(1, 'Enter the balance, or 0 if none.').refine(v => !isNaN(Number(v)), 'Enter a valid amount.'),
  makeDefault: z.boolean(),
});
export type AccountFormValues = { name: string; type: (typeof ACC_TYPES)[number]; opening: string; makeDefault: boolean };

/** Shared by New account and Edit account. */
export function AccountForm({ mode, initial, alreadyDefault, onSubmit }: { mode: 'new' | 'edit'; initial: AccountFormValues; alreadyDefault?: boolean; onSubmit: (v: AccountFormValues) => void }) {
  const t = useTheme(); const edit = mode === 'edit';
  const { control, handleSubmit, formState: { errors, isDirty } } = useForm<AccountFormValues>({ resolver: zodResolver<AccountFormValues>(schema), defaultValues: initial });
  const [pick, setPick] = useState(false);
  const input = { fontFamily: t.font.medium, fontSize: 16, color: t.text, paddingVertical: 8, paddingHorizontal: 0, ...noOutline } as const;
  const err = (m?: string) => (m ? <Txt v="caption" color="danger" style={{ paddingHorizontal: 4 }}>{m}</Txt> : null);
  const label = edit ? 'Opening balance' : 'Balance today';
  return (
    <FormScreen title={edit ? 'Edit account' : 'New account'}>
      <View style={{ alignItems: 'stretch', gap: 16, paddingTop: 10 }}>
      <Controller control={control} name="type" render={({ field }) => {
        const locked = edit && initial.type === 'Cash', st = accountStyle(field.value);
        return (
          <View style={{ alignItems: 'center', gap: 6 }}>
            <View style={{ width: 84, height: 84, borderRadius: 27, backgroundColor: st.color + '2E', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={36} color={st.color} /></View>
            <Controller control={control} name="name" render={({ field: nf }) => (
              <TextInput maxFontSizeMultiplier={1.3} value={nf.value} onChangeText={nf.onChange} placeholder="Account name" placeholderTextColor={t.muted} accessibilityLabel="Account name"
                style={[input, { alignSelf: 'stretch', textAlign: 'center', fontSize: 26, fontFamily: t.font.title, letterSpacing: -0.7, paddingVertical: 8, marginTop: 10 }]} />
            )} />
            {err(errors.name?.message)}
            <Pressable disabled={locked} onPress={() => setPick(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel={locked ? 'Type, Cash, cannot be changed' : `Type, ${field.value}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.5 : 1 })}>
              <Txt v="label" color={locked ? 'muted' : 'accent'} style={{ fontFamily: t.font.semi }}>{field.value}</Txt>
              {!locked && <Icon name="chevron-down" size={16} color={t.accent} />}
            </Pressable>
            <Popup visible={pick} onClose={() => setPick(false)} title="Type">
              {ACC_TYPES.map(o => (
                <Pressable key={o} onPress={() => { field.onChange(o); setPick(false); }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: t.line, ...picked(t, o === field.value) }}>
                  <Icon name={accountStyle(o).icon as never} size={18} color={accountStyle(o).color} />
                  <Txt v="semi" style={{ flex: 1 }}>{o}</Txt>
                </Pressable>
              ))}
            </Popup>
          </View>
        );
      }} />

      <View style={{ alignItems: 'center', marginTop: 20 }}>
        <Txt v="label" color="muted">{label}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, alignSelf: 'center' }}>
          <Txt style={{ fontFamily: t.font.title, fontSize: 22, color: t.muted }}>{currencySymbol()}</Txt>
          <Controller control={control} name="opening" render={({ field }) => (
            <TextInput maxFontSizeMultiplier={1.3} value={field.value} onChangeText={v => field.onChange(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel={label}
              style={[input, { width: Math.max(1, field.value.length) * 27 + 10, textAlign: 'center', fontFamily: t.font.title, fontSize: 44, letterSpacing: -1.4, paddingVertical: 4 }]} />
          )} />
        </View>
        {err(errors.opening?.message)}
        <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>{edit ? 'Changing this adjusts the current balance.' : 'Transactions adjust this balance from here.'}</Txt>
      </View>

      <View style={{ alignSelf: 'center', marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: t.line, borderRadius: 999, paddingVertical: 6, paddingLeft: 18, paddingRight: 8 }}>
        <Txt v="label" color="muted" style={{ fontFamily: t.font.semi }}>{alreadyDefault ? 'Default account' : 'Make default'}</Txt>
        <Controller control={control} name="makeDefault" render={({ field }) => {
          const on = alreadyDefault ? true : field.value;
          return (
            <Pressable disabled={alreadyDefault} onPress={() => field.onChange(!field.value)} accessibilityRole="switch" accessibilityState={{ checked: on, disabled: !!alreadyDefault }} accessibilityLabel="Use as default account" hitSlop={8}
              style={{ width: 42, height: 24, borderRadius: 12, backgroundColor: on ? t.accent : t.surface2, borderWidth: 1, borderColor: on ? t.accent : t.line, justifyContent: 'center', paddingHorizontal: 2, alignItems: on ? 'flex-end' : 'flex-start' }}>
              <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' }} />
            </Pressable>
          );
        }} />
      </View>
      <View style={{ marginTop: 18 }}><Button label={edit ? 'Save changes' : 'Add account'} disabled={edit && !isDirty} onPress={handleSubmit(onSubmit)} /></View>
      </View>
    </FormScreen>
  );
}
