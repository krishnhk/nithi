import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { ScreenTitle } from '../../src/ui/ScreenTitle';
import { Segmented } from '../../src/ui/Segmented';
import { AddChip } from '../../src/ui/AddChip';
import { CategoryManager } from '../../src/ui/CategoryManager';
import { useCategoryRemoval } from '../../src/ui/CategoryRemoval';

type Kind = 'income' | 'expense';

/** Full-screen category management: add, edit, remove, and reorder (long-press then drag). */
export default function ManageCategories() {
  const router = useRouter(); const p = useLocalSearchParams<{ kind?: Kind }>();
  const [kind, setKind] = useState<Kind>(p.kind === 'income' ? 'income' : 'expense'); const [lock, setLock] = useState(false);
  const removal = useCategoryRemoval();
  const header = (
    <ScreenTitle title="Categories" />
  );
  return (
    <>
      <Screen tabbar="more" rule ruleGap={14} header={header} lock={lock}>
        <Segmented pill options={[{ key: 'income', label: 'Income' }, { key: 'expense', label: 'Expense' }]} value={kind} onChange={setKind} />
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
