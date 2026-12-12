import { useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../store/useStore';
import { blockedReason, categoryUsage } from '../domain/categories';
import { Button } from './Button';
import { Popup } from './Popup';
import { ConfirmPopup } from './ConfirmPopup';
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
      <ConfirmPopup visible={mode === 'confirm'} title={`Remove ${cat.name}?`} detail="It will be removed from your category list. This can't be undone." confirmLabel="Yes, remove" onCancel={close} onConfirm={() => { deleteCategory(cat.id); close(); setTarget(null); }} />
    </>
  ) : null;
  return { ask, node };
}
