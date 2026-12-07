import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { goBack } from '../../src/lib/nav';
import { inherit } from '../../src/domain/categories';
import { CategoryForm } from '../../src/ui/CategoryForm';
import { FormScreen } from '../../src/ui/FormScreen';
import { Txt } from '../../src/ui/Txt';

export default function EditCategory() {
  const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { categories, updateCategory } = useStore(); const c = categories.find(x => x.id === id);
  if (!c) return <FormScreen title="Edit category"><Txt v="caption" color="muted">This category could not be found.</Txt></FormScreen>;
  return (
    <CategoryForm mode="edit" kind={c.kind} id={c.id} initial={{ name: c.name, parentId: c.parentId ?? '', icon: c.icon, color: c.color }}
      onSubmit={v => { updateCategory(c.id, { name: v.name.trim(), ...inherit(v.parentId, categories, v.icon, v.color), parentId: v.parentId || null }); goBack(router); }} />
  );
}
