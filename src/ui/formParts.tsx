import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** One half of the date/time row. */
export function PickCell({ label, value, icon, active, onPress, big }: { label: string; value: string; icon: string; active: boolean; onPress: () => void; /** Full-width cell: a larger badge. */ big?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: active }}
      style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: t.surface, borderWidth: 1, borderColor: active ? t.accent : t.line, borderRadius: t.r, ...t.lift, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 24, height: 24, borderRadius: big ? 12 : 10, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={big ? 18 : 16} color={active ? t.accent : t.muted} /></View>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="caption" color="muted" style={{ fontSize: 12 }}>{label}</Txt>
        <Txt v="semi" color={active ? 'accent' : 'text'} numberOfLines={1}>{value}</Txt>
      </View>
    </Pressable>
  );
}

/** A row of the details card: icon badge, small label above the value, chevron. */
export function DetailRow({ label, value, placeholder, icon, color, onPress, last }: { label: string; value?: string; placeholder?: string; icon?: string; color?: string; /** Leave out for a row that only shows a value. */ onPress?: () => void; last?: boolean }) {
  const t = useTheme(), c = color ?? t.muted;
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'text'} accessibilityLabel={label}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 28, height: 28, borderRadius: 12, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' }}><Icon name={(icon ?? 'tag') as never} size={18} color={c} /></View>
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="caption" color="muted" style={{ fontSize: 12 }}>{label}</Txt>
        <Txt v="semi" color={value ? 'text' : 'muted'} numberOfLines={1}>{value || placeholder}</Txt>
      </View>
      {onPress ? <Icon name="chevron-right" size={16} color={t.muted} /> : null}
    </Pressable>
  );
}
