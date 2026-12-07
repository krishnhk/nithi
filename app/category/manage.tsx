import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/tokens';
import { goBack } from '../../src/lib/nav';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Icon } from '../../src/ui/Icon';
import { Segmented } from '../../src/ui/Segmented';
import { CategoryManager } from '../../src/ui/CategoryManager';
import { useCategoryRemoval } from '../../src/ui/CategoryRemoval';

type Kind = 'income' | 'expense';

/** Full-screen category management: add, edit, remove, and reorder (long-press then drag). */
export default function ManageCategories() {
  const t = useTheme(); const router = useRouter(); const p = useLocalSearchParams<{ kind?: Kind }>();
  const [kind, setKind] = useState<Kind>(p.kind === 'income' ? 'income' : 'expense'); const [lock, setLock] = useState(false);
  const removal = useCategoryRemoval();
  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Pressable onPress={() => goBack(router)} hitSlop={10} accessibilityLabel="Back" style={{ padding: 6, marginLeft: -6 }}><Icon name="chevron-left" size={24} /></Pressable>
      <Txt v="title" style={{ flex: 1 }}>Categories</Txt>
      <Pressable onPress={() => router.push({ pathname: '/category/new', params: { kind } })} hitSlop={8} accessibilityRole="button" accessibilityLabel="Add category"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingLeft: 11, paddingRight: 15, borderRadius: 999, backgroundColor: t.accent, opacity: pressed ? 0.85 : 1 })}>
        <Icon name="plus" size={16} color={t.onAccent} /><Txt style={{ fontFamily: t.font.bold, fontSize: 13.5, color: t.onAccent }}>Add</Txt>
      </Pressable>
    </View>
  );
  return (
    <Screen header={header} lock={lock}>
      <Segmented options={[{ key: 'income', label: 'Income' }, { key: 'expense', label: 'Expense' }]} value={kind} onChange={setKind} />
      <Txt v="caption" color="muted" style={{ paddingHorizontal: 2 }}>Hold a row, then drag to reorder. Subcategories stay inside their parent.</Txt>
      <CategoryManager kind={kind} onEdit={id => router.push({ pathname: '/category/edit', params: { id } })} onRemove={removal.ask} onDragging={setLock} />
      {removal.node}
    </Screen>
  );
}
