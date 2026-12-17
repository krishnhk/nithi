import { TextInput, Pressable, View } from 'react-native';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { allTags, normTag } from '../domain/tags';
import { Button } from './Button';
import { Icon } from './Icon';
import { Popup } from './Popup';
import { noOutline } from './TextField';
import { Txt } from './Txt';

/** The tag popup shows at most this many search matches. */
const TAG_LIMIT = 12;

/** Pick, search and create tags for a transaction. The tag list itself lives in the form; this only draws and reports. */
export function TagsPopup({ visible, onClose, picked, toggleTag, addTag, tagDraft, setTagDraft }: { visible: boolean; onClose: () => void; picked: string[]; toggleTag: (g: string) => void; addTag: () => void; tagDraft: string; setTagDraft: (v: string) => void }) {
  const t = useTheme();
  return (
    <Popup visible={visible} onClose={onClose} title="Tags">
      {(() => {
        const q = normTag(tagDraft), pool = allTags(useStore.getState().txns).filter(g => !picked.includes(g));
        const sectionLabel = (x: string) => <Txt v="label" color="muted" style={{ fontFamily: t.font.semi, fontSize: 12, letterSpacing: 0.9, paddingBottom: 8 }}>{x}</Txt>;
        const found = q ? pool.filter(g => g.includes(q)) : [], matches = found.slice(0, TAG_LIMIT), hidden = found.length - matches.length, canCreate = !!q && !picked.includes(q) && !pool.includes(q);
        return (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, borderRadius: 14, backgroundColor: t.surface2, paddingHorizontal: 14 }}>
              <Icon name="search" size={16} color={t.muted} />
              <TextInput maxFontSizeMultiplier={1.3} value={tagDraft} onChangeText={setTagDraft} placeholder="Search or add a tag" placeholderTextColor={t.muted} accessibilityLabel="Search or add a tag" maxLength={24} returnKeyType="done" onSubmitEditing={addTag} autoCapitalize="none" autoCorrect={false}
                style={[{ flex: 1, minHeight: 46, color: t.text, fontFamily: t.font.medium, fontSize: 15 }, noOutline]} />
              {tagDraft ? <Pressable onPress={() => setTagDraft('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear"><Icon name="x" size={16} color={t.muted} /></Pressable> : null}
            </View>
            {picked.length ? (
              <View style={{ paddingTop: 20 }}>
                {sectionLabel(`SELECTED · ${picked.length}`)}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {picked.map(g => (
                  <Pressable key={g} onPress={() => toggleTag(g)} accessibilityRole="button" accessibilityLabel={`Remove tag ${g}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8, paddingLeft: 10, paddingRight: 7, paddingVertical: 5, backgroundColor: t.accent + '26' }}>
                    <Txt v="semi" color="accent" style={{ fontSize: 13 }}>{g}</Txt><Icon name="x" size={13} color={t.accent} />
                  </Pressable>
                ))}
                </View>
              </View>
            ) : null}
            {matches.length ? (
              <View style={{ paddingTop: 20 }}>
                {sectionLabel('SUGGESTIONS')}
                {matches.map((g, i) => (
                  <Pressable key={g} onPress={() => { toggleTag(g); setTagDraft(''); }} accessibilityRole="button" accessibilityLabel={`Add tag ${g}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                    <Icon name="tag" size={16} color={t.muted} /><Txt v="body" numberOfLines={1} style={{ flex: 1 }}>{g}</Txt>
                  </Pressable>
                ))}
                {hidden > 0 ? <Txt v="caption" color="muted" style={{ paddingTop: 6 }}>{`${hidden} more matches. Keep typing to narrow down.`}</Txt> : null}
              </View>
            ) : null}
            <View style={{ paddingTop: 16, paddingBottom: 8 }}><Button variant={canCreate ? 'accent' : 'primary'} label={canCreate ? `Create “${q}”` : 'Done'} onPress={() => { addTag(); if (!canCreate) onClose(); }} /></View>
          </>
        );
      })()}
    </Popup>
  );
}
