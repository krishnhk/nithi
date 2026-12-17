import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { haptic } from '../lib/haptics';

/** On/off switch: accent track with a white knob when on, an outlined track when off. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (on: boolean) => void; label: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => { haptic.select(); onChange(!value); }} hitSlop={8} accessibilityRole="switch" accessibilityState={{ checked: value }} accessibilityLabel={label}
      style={{ width: 52, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: value ? t.accent : t.surface2, borderWidth: 1, borderColor: value ? t.accent : t.line }}>
      <View style={{ position: 'absolute', top: 3, left: value ? 24 : 3, width: 22, height: 22, borderRadius: 11, backgroundColor: value ? t.onAccent : t.muted }} />
    </Pressable>
  );
}
