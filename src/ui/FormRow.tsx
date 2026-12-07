import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Settings-style row: label on the left, current value (optionally with a small icon) and chevron on the right. */
export function FormRow({ label, value, placeholder, icon, color, onPress }: { label: string; value?: string; placeholder?: string; icon?: string; color?: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, opacity: pressed ? 0.6 : 1 })}>
      <Txt v="semi">{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
        {icon ? <View style={{ width: 26, height: 26, borderRadius: 9, backgroundColor: (color ?? t.muted) + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon as never} size={14} color={color ?? t.muted} /></View> : null}
        <Txt v="semi" color={value ? 'text' : 'muted'} numberOfLines={1} style={{ flexShrink: 1 }}>{value || placeholder}</Txt>
        <Icon name="chevron-down" size={18} color={t.muted} />
      </View>
    </Pressable>
  );
}
