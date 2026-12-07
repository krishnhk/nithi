import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { CAT_COLORS, CAT_ICONS } from '../../src/domain/categories';
import { goBack } from '../../src/lib/nav';
import { inherit } from '../../src/domain/categories';
import { CategoryForm } from '../../src/ui/CategoryForm';

export default function NewCategory() {
  const router = useRouter(); const { kind = 'expense', parent = '' } = useLocalSearchParams<{ kind?: 'income' | 'expense'; parent?: string }>();
  const { addCategory, categories } = useStore();
  return (
    <CategoryForm mode="new" kind={kind} initial={{ name: '', parentId: parent, icon: CAT_ICONS[0], color: CAT_COLORS[0] }}
      onSubmit={v => { addCategory({ kind, name: v.name.trim(), ...inherit(v.parentId, categories, v.icon, v.color), parentId: v.parentId || null }); goBack(router); }} />
  );
}
