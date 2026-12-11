import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { Icon } from './Icon';

/** One row: icon tile, title, value on the right, chevron. */
export function Row({ icon, title, value, onPress, last, danger, disabled, toggle }: { icon: string; title: string; value?: string; onPress: () => void; last?: boolean; danger?: boolean; disabled?: boolean; toggle?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole={toggle === undefined ? 'button' : 'switch'} accessibilityLabel={title} accessibilityState={toggle === undefined ? { disabled: !!disabled } : { disabled: !!disabled, checked: toggle }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, opacity: disabled ? 0.45 : pressed ? 0.6 : 1 })}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: danger ? t.danger + '22' : t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={18} color={danger ? t.danger : t.muted} /></View>
      <Txt v="semi" style={{ flex: 1, color: danger ? t.danger : t.text }}>{title}</Txt>
      {value ? <Txt v="caption" color="muted" numberOfLines={1} style={{ maxWidth: 140 }}>{value}</Txt> : null}
      {toggle === undefined ? <Icon name="chevron-right" size={18} color={t.muted} /> : (
        <View style={{ width: 46, height: 28, borderRadius: 14, backgroundColor: toggle ? t.accent : t.surface2, borderWidth: 1, borderColor: toggle ? t.accent : t.line, justifyContent: 'center', paddingHorizontal: 3, alignItems: toggle ? 'flex-end' : 'flex-start' }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: toggle ? t.onAccent : t.muted }} />
        </View>
      )}
    </Pressable>
  );
}

/** Small uppercase section label. */
export const Label = ({ children, danger, first }: { children: string; danger?: boolean; first?: boolean }) => {
  const t = useTheme();
  return <Txt v="caption" style={{ fontFamily: t.font.semi, fontSize: 11.5, letterSpacing: 0.8, textTransform: 'uppercase', color: danger ? t.danger : t.muted, marginTop: first ? 0 : 6, marginBottom: -4 }}>{children}</Txt>;
};
