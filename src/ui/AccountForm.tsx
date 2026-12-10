import { Switch, TextInput, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTheme } from '../theme/tokens';
import { ACC_TYPES, accountStyle } from '../domain/accounts';
import { zodResolver } from '../lib/zodResolver';
import { FormScreen } from './FormScreen';
import { Txt } from './Txt';
import { Icon } from './Icon';
import { Select } from './SelectSheet';
import { Button } from './Button';
import { Card } from './Card';
import { noOutline } from './TextField';
import { currencySymbol, inr } from './format';

const schema = z.object({
  name: z.string().trim().min(1, 'Enter an account name.'),
  type: z.enum(ACC_TYPES),
  opening: z.string().trim().min(1, 'Enter the balance, or 0 if none.').refine(v => !isNaN(Number(v)), 'Enter a valid amount.'),
  makeDefault: z.boolean(),
});
export type AccountFormValues = { name: string; type: (typeof ACC_TYPES)[number]; opening: string; makeDefault: boolean };

const Heading = ({ children }: { children: string }) => <Txt v="h" color="muted" style={{ paddingHorizontal: 4, marginTop: 10 }}>{children}</Txt>;

/** Shared by New account and Edit account. */
export function AccountForm({ mode, initial, alreadyDefault, onSubmit }: { mode: 'new' | 'edit'; initial: AccountFormValues; alreadyDefault?: boolean; onSubmit: (v: AccountFormValues) => void }) {
  const t = useTheme(); const edit = mode === 'edit';
  const { control, handleSubmit, watch, formState: { errors, isDirty } } = useForm<AccountFormValues>({ resolver: zodResolver<AccountFormValues>(schema), defaultValues: initial });
  const type = watch('type'), opening = watch('opening'), st = accountStyle(type);
  const input = { fontFamily: t.font.medium, fontSize: 16, color: t.text, paddingVertical: 8, paddingHorizontal: 0, ...noOutline } as const;
  const err = (m?: string) => (m ? <Txt v="caption" color="danger" style={{ paddingHorizontal: 4 }}>{m}</Txt> : null);
  const label = edit ? 'Opening balance' : 'Balance today';
  return (
    <FormScreen title={edit ? 'Edit account' : 'New account'} footer={<Button label={edit ? 'Save changes' : 'Add account'} disabled={edit && !isDirty} onPress={handleSubmit(onSubmit)} />}>
      <Heading>Account</Heading>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70 }}>
          <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: st.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={19} color={st.color} /></View>
          <Controller control={control} name="name" render={({ field }) => (
            <TextInput value={field.value} onChangeText={field.onChange} placeholder="Account name" placeholderTextColor={t.muted} accessibilityLabel="Account name" style={[input, { flex: 1, fontSize: 17, fontFamily: t.font.semi }]} />
          )} />
        </View>
        <View style={{ height: 1, backgroundColor: t.line }} />
        {edit && initial.type === 'Cash' ? (
          <View accessibilityLabel="Type, Cash, cannot be changed" style={{ minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt v="label" color="muted" style={{ fontSize: 14 }}>Type</Txt><Txt v="semi" color="muted">Cash</Txt>
          </View>
        ) : <Controller control={control} name="type" render={({ field }) => <Select row label="Type" value={field.value} options={ACC_TYPES} onChange={field.onChange} />} />}
      </Card>
      {err(errors.name?.message)}

      <Heading>Opening balance</Heading>
      <Card style={{ gap: 4 }}>
        <Txt v="label" color="muted">{label}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Txt style={{ fontFamily: t.font.title, fontSize: 26, color: t.muted }}>{currencySymbol()}</Txt>
          <Controller control={control} name="opening" render={({ field }) => (
            <TextInput value={field.value} onChangeText={v => field.onChange(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={t.muted} accessibilityLabel={label}
              style={[input, { flex: 1, fontFamily: t.font.title, fontSize: 30, letterSpacing: -0.8, paddingVertical: 4 }]} />
          )} />
        </View>
      </Card>
      {err(errors.opening?.message)}
      <Txt v="caption" color="muted" style={{ paddingHorizontal: 4 }}>{opening && !isNaN(Number(opening)) ? `${inr(Number(opening))} · ` : ''}{edit ? 'Changing this adjusts the current balance.' : 'Transactions adjust this balance from here.'}</Txt>

      <Heading>Preferences</Heading>
      <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68 }}>
          <View style={{ flex: 1, gap: 2 }}><Txt v="semi">Use as default account</Txt><Txt v="caption" color="muted">{alreadyDefault ? 'This is your default account. Make another account the default to change it.' : 'New transactions start with this account selected.'}</Txt></View>
          <Controller control={control} name="makeDefault" render={({ field }) => (
            <Switch value={alreadyDefault ? true : field.value} disabled={alreadyDefault} onValueChange={field.onChange} trackColor={{ true: t.accent, false: t.line }} thumbColor="#fff" accessibilityLabel="Use as default account" />
          )} />
        </View>
      </Card>
    </FormScreen>
  );
}
