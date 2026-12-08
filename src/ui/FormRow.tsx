import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Settings-style row: label on the left, current value (optionally with a small icon) and chevron on the right. */
export function FormRow({ label, value, placeholder, icon, color, onPress, active }: { label: string; value?: string; placeholder?: string; icon?: string; color?: string; onPress: () => void; active?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, opacity: pressed ? 0.6 : 1 })}>
      <Txt v="body" color="muted" style={{ fontSize: 15 }}>{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 }}>
        <Txt v="semi" color={value ? (active ? 'accent' : 'text') : 'muted'} numberOfLines={1} style={{ flexShrink: 1 }}>{value || placeholder}</Txt>
        <Icon name="chevron-right" size={16} color={active ? t.accent : t.muted} />
      </View>
    </Pressable>
  );
}
