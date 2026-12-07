import { useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../store/useStore';
import { blockedReason, categoryUsage } from '../domain/categories';
import { Button } from './Button';
import { Popup } from './Popup';
import { Txt } from './Txt';

/** Remove-category flow: a confirmation for unused categories, an explanation for ones that are in use. */
export function useCategoryRemoval() {
  const { categories, txns, deleteCategory } = useStore();
  const [target, setTarget] = useState<string | null>(null); const [mode, setMode] = useState<'confirm' | 'blocked' | null>(null);
  const ask = (id: string) => { setTarget(id); setMode(categoryUsage(id, categories, txns).blocked ? 'blocked' : 'confirm'); };
  const cat = categories.find(c => c.id === target);
  const close = () => setMode(null);
  const body = { fontSize: 14, lineHeight: 20, marginBottom: 16 } as const;
  const node = cat ? (
    <>
      <Popup visible={mode === 'blocked'} onClose={close} title="Can&apos;t remove category">
        <Txt v="caption" color="muted" style={body}>{blockedReason(cat.name, categoryUsage(cat.id, categories, txns))}</Txt>
        <View style={{ paddingBottom: 8 }}><Button label="OK" onPress={close} /></View>
      </Popup>
      <Popup visible={mode === 'confirm'} onClose={close} title={`Remove ${cat.name}?`}>
        <Txt v="caption" color="muted" style={body}>It will be removed from your category list. This can&apos;t be undone.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Remove" variant="danger" onPress={() => { deleteCategory(cat.id); close(); setTarget(null); }} />
          <Button label="Cancel" variant="secondary" onPress={close} />
        </View>
      </Popup>
    </>
  ) : null;
  return { ask, node };
}
