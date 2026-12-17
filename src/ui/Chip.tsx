import { Pressable } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

/** A small selectable pill. */
export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const t = useTheme();
  return <Pressable onPress={onPress} hitSlop={5} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ minHeight: 34, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: on ? t.accent : t.line, backgroundColor: on ? t.accentSoft : t.surface, justifyContent: 'center' }}><Txt v="label" color={on ? 'accent' : 'text'} style={{ fontFamily: t.font.semi }}>{label}</Txt></Pressable>;
}
