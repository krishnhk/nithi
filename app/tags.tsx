import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { allTags, normTag } from '../src/domain/tags';
import { Screen } from '../src/ui/Screen';
import { Txt } from '../src/ui/Txt';
import { Icon } from '../src/ui/Icon';
import { Card } from '../src/ui/Card';
import { Popup } from '../src/ui/Popup';
import { Button } from '../src/ui/Button';
import { noOutline } from '../src/ui/TextField';

/** Rename, merge or remove tags. Tags themselves are created inline on a transaction. */
export default function Tags() {
  const t = useTheme(); const { txns, renameTag } = useStore();
  const tags = useMemo(() => allTags(txns), [txns]);
  const count = (g: string) => txns.filter(x => x.tags?.includes(g)).length;
  const [edit, setEdit] = useState<string | null>(null), [del, setDel] = useState<string | null>(null), [name, setName] = useState('');
  const next = normTag(name), merging = !!edit && next !== edit && tags.includes(next);
  const close = () => { setEdit(null); setDel(null); setName(''); };

  return (
    <Screen rule ruleGap={14} header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Tags</Txt>}>
      {tags.length ? (
        <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
          {tags.map((g, i) => (
            <View key={g} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
              <View style={{ flex: 1 }}>
                <Txt v="h" numberOfLines={1}>{g}</Txt>
                <Txt v="caption" color="muted">{count(g)} {count(g) === 1 ? 'transaction' : 'transactions'}</Txt>
              </View>
              <Pressable onPress={() => { setEdit(g); setName(g); }} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Rename ${g}`} style={{ padding: 8 }}><Icon name="edit-2" size={18} color={t.muted} /></Pressable>
              <Pressable onPress={() => setDel(g)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${g}`} style={{ padding: 8 }}><Icon name="trash-2" size={18} color={t.danger} /></Pressable>
            </View>
          ))}
        </Card>
      ) : (
        <View style={{ alignItems: 'center', gap: 8, paddingTop: 60, paddingHorizontal: 20 }}>
          <Icon name="tag" size={28} color={t.muted} />
          <Txt v="h">No tags yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>Add tags while recording a transaction. They will show up here.</Txt>
        </View>
      )}

      <Popup visible={!!edit} onClose={close} title="Rename tag">
        <TextInput value={name} onChangeText={setName} autoFocus maxLength={24} accessibilityLabel="Tag name" placeholder="Tag name" placeholderTextColor={t.muted}
          style={[{ height: 48, borderRadius: 14, backgroundColor: t.surface2, paddingHorizontal: 14, color: t.text, fontFamily: t.font.body, fontSize: 16 }, noOutline]} />
        {merging ? <Txt v="caption" color="muted" style={{ paddingTop: 8 }}>“{next}” already exists. They will be merged.</Txt> : null}
        <View style={{ paddingTop: 14, paddingBottom: 8 }}>
          <Button label={merging ? 'Merge' : 'Save'} disabled={!next || next === edit} onPress={() => { if (edit) renameTag(edit, next); close(); }} />
        </View>
      </Popup>
      <Popup visible={!!del} onClose={close} title={`Remove “${del ?? ''}”?`}>
        <Txt v="body" color="muted" style={{ paddingBottom: 14 }}>It is taken off {del ? count(del) : 0} transactions. The transactions themselves stay.</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Remove" variant="danger" onPress={() => { if (del) renameTag(del, ''); close(); }} />
          <Button label="Cancel" variant="secondary" onPress={close} />
        </View>
      </Popup>
    </Screen>
  );
}
