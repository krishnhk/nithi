import { Pressable } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { Icon } from './Icon';

/** The small "+ Add" button in a screen's top-right corner: a neutral chip with an accent plus. */
export function AddChip({ onPress, label = 'Add', accessibilityLabel }: { onPress: () => void; label?: string; accessibilityLabel: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 14, borderRadius: 12, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.6 : 1 })}>
      <Icon name="plus" size={16} color={t.accent} />
      <Txt v="semi" style={{ fontSize: 14 }}>{label}</Txt>
    </Pressable>
  );
}
