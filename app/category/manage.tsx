import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../src/theme/tokens';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { ScreenTitle } from '../../src/ui/ScreenTitle';
import { AddChip } from '../../src/ui/AddChip';
import { CategoryManager } from '../../src/ui/CategoryManager';
import { useCategoryRemoval } from '../../src/ui/CategoryRemoval';

type Kind = 'income' | 'expense';

/** Full-screen category management: add, edit, remove, and reorder (long-press then drag). */
export default function ManageCategories() {
  const t = useTheme(); const router = useRouter(); const p = useLocalSearchParams<{ kind?: Kind }>();
  const [kind, setKind] = useState<Kind>(p.kind === 'income' ? 'income' : 'expense'); const [lock, setLock] = useState(false);
  const removal = useCategoryRemoval();
  const header = (
    <ScreenTitle title="Categories" />
  );
  return (
    <>
      <Screen tabbar="more" rule ruleGap={14} header={header} lock={lock}>
        <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: t.dark ? t.line : '#B3C6BC', backgroundColor: t.surface, borderRadius: 14, overflow: 'hidden' }}>
          {([['income', 'Income'], ['expense', 'Expense']] as const).map(([k, label], i) => (
            <Pressable key={k} onPress={() => setKind(k)} accessibilityRole="tab" accessibilityState={{ selected: kind === k }} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.dark ? t.line : '#B3C6BC', backgroundColor: kind === k ? (t.dark ? t.surface2 : '#CFE4DB') : 'transparent' }}>
              <Txt v="semi" style={{ fontSize: 14, color: kind === k ? t.accent : t.muted }}>{label}</Txt>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
          <Txt v="h">{kind === 'income' ? 'Income categories' : 'Expense categories'}</Txt>
          <AddChip onPress={() => router.push({ pathname: '/category/new', params: { kind } })} label="Add" accessibilityLabel="Add category" />
        </View>
        <CategoryManager kind={kind} onEdit={id => router.push({ pathname: '/category/edit', params: { id } })} onRemove={removal.ask} onDragging={setLock} />
        {removal.node}
      </Screen>
    </>
  );
}
