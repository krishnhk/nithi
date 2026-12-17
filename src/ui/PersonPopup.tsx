import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Popup } from './Popup';
import { noOutline } from './TextField';
import { Txt } from './Txt';
import { picked as pickedRow } from './picked';

/** Choose who a loan is with, or add a new person on the spot. `onPick` receives the person's id; the caller closes the popup. */
export function PersonPopup({ visible, onClose, title, selected, onPick }: { visible: boolean; onClose: () => void; title: string; selected?: string; onPick: (id: string) => void }) {
  const t = useTheme(); const { people, addPerson } = useStore();
  const [newName, setNewName] = useState(''), [adding, setAdding] = useState(false);
  const close = () => { onClose(); setAdding(false); };
  const create = () => { if (newName.trim()) { onPick(addPerson(newName)); setNewName(''); setAdding(false); } };
  return (
    <Popup visible={visible} onClose={close} title={title}
      action={adding ? undefined : <Pressable onPress={() => setAdding(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add person" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="plus" size={15} color={t.accent} /><Txt v="semi" color="accent" style={{ fontSize: 14 }}>Add person</Txt></Pressable>}>
      {people.map((p, i) => (
        <Pressable key={p.id} onPress={() => onPick(p.id)} accessibilityRole="button" accessibilityLabel={p.name}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1, ...pickedRow(t, selected === p.id) })}>
          <Avatar name={p.name} size={34} /><Txt v="semi" style={{ flex: 1 }} numberOfLines={1}>{p.name}</Txt>
        </Pressable>
      ))}
      {adding ? (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: people.length ? 8 : 4 }}>
          <TextInput maxFontSizeMultiplier={1.3} value={newName} onChangeText={setNewName} placeholder="Name" placeholderTextColor={t.muted} accessibilityLabel="New person name" autoFocus returnKeyType="done" onSubmitEditing={create}
            style={{ flex: 1, minWidth: 0, fontFamily: t.font.medium, fontSize: 16, color: t.text, backgroundColor: t.surface2, borderRadius: 12, paddingHorizontal: 14, minHeight: 46, ...noOutline }} />
          <Pressable onPress={create} disabled={!newName.trim()} accessibilityRole="button" accessibilityLabel="Save person"
            style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: newName.trim() ? t.accent : t.surface2 }}><Icon name="check" size={20} color={newName.trim() ? t.onAccent : t.muted} /></Pressable>
        </View>
      ) : null}
    </Popup>
  );
}
