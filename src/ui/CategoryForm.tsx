import { Pressable, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { CAT_COLORS, CAT_ICONS } from '../domain/categories';
import { zodResolver } from '../lib/zodResolver';
import { Button } from './Button';
import { Card } from './Card';
import { FormScreen } from './FormScreen';
import { Icon } from './Icon';
import { Select } from './SelectSheet';
import { TextField } from './TextField';
import { Txt } from './Txt';

export type CategoryFormValues = { name: string; parentId: string; icon: string; color: string };
const NONE = 'None (top level)';

/** Shared by Add category and Edit category. The kind (income / expense) is fixed by the caller. */
export function CategoryForm({ mode, kind, id, initial, onSubmit }: { mode: 'new' | 'edit'; kind: 'income' | 'expense'; id?: string; initial: CategoryFormValues; onSubmit: (v: CategoryFormValues) => void }) {
  const t = useTheme(); const edit = mode === 'edit'; const { categories } = useStore();
  const hasChildren = !!id && categories.some(c => c.parentId === id);
  const roots = categories.filter(c => c.kind === kind && !c.parentId && c.id !== id);
  const schema = z.object({ name: z.string().trim().min(1, 'Enter a category name.'), parentId: z.string(), icon: z.string(), color: z.string() }).superRefine((v, ctx) => {
    const dup = categories.some(c => c.id !== id && c.kind === kind && (c.parentId ?? '') === v.parentId && c.name.toLowerCase() === v.name.trim().toLowerCase());
    if (dup) ctx.addIssue({ code: 'custom', path: ['name'], message: 'A category with this name already exists here.' });
  });
  const { control, handleSubmit, watch, formState: { errors, isDirty } } = useForm<CategoryFormValues>({ resolver: zodResolver<CategoryFormValues>(schema), defaultValues: initial });
  const v = watch(); const parentName = roots.find(r => r.id === v.parentId)?.name ?? NONE;
  return (
    <FormScreen title={edit ? 'Edit category' : kind === 'income' ? 'New income category' : 'New expense category'}
      footer={<Button label={edit ? 'Save changes' : 'Add category'} disabled={edit && !isDirty} onPress={handleSubmit(onSubmit)} />}>
      <Controller control={control} name="name" render={({ field }) => <TextField label="Name" value={field.value} onChangeText={field.onChange} placeholder="e.g. Health" error={errors.name?.message} />} />

      {!hasChildren && roots.length > 0 && (
        <Card style={{ paddingVertical: 0, paddingHorizontal: 16 }}>
          <Controller control={control} name="parentId" render={({ field }) => (
            <Select row label="Parent category" value={parentName} options={[NONE, ...roots.map(r => r.name)]} onChange={n => field.onChange(roots.find(r => r.name === n)?.id ?? '')} />
          )} />
        </Card>
      )}

      {/* Only top-level categories choose an icon and colour; subcategories inherit both from their parent. */}
      {!v.parentId && <Card style={{ gap: 18 }}>
          <View style={{ gap: 10 }}>
            <Txt v="label" color="muted">Icon</Txt>
            <Controller control={control} name="icon" render={({ field }) => (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {CAT_ICONS.map(i => (
                  <Pressable key={i} onPress={() => field.onChange(i)} accessibilityLabel={`Icon ${i}`} accessibilityState={{ selected: field.value === i }}
                    style={{ width: 46, height: 46, borderRadius: 14, borderWidth: 1.5, borderColor: field.value === i ? v.color : t.line, backgroundColor: field.value === i ? v.color + '26' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={i} size={20} color={field.value === i ? v.color : t.muted} />
                  </Pressable>
                ))}
              </View>
            )} />
          </View>
        <View style={{ gap: 10 }}>
          <Txt v="label" color="muted">Colour</Txt>
          <Controller control={control} name="color" render={({ field }) => (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
              {CAT_COLORS.map(c => (
                <Pressable key={c} onPress={() => field.onChange(c)} accessibilityLabel={`Colour ${c}`} accessibilityState={{ selected: field.value === c }}
                  style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, borderWidth: 3, borderColor: field.value === c ? t.text : 'transparent' }} />
              ))}
            </View>
          )} />
        </View>
      </Card>}
    </FormScreen>
  );
}
