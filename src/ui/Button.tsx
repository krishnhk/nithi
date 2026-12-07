import { Pressable } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

export function Button({ label, onPress, variant = 'primary', disabled }: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger'; disabled?: boolean }) {
  const t = useTheme(); const primary = variant === 'primary', danger = variant === 'danger';
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      style={{ height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? t.danger : primary ? t.ink : t.surface, borderWidth: primary || danger ? 0 : 1, borderColor: t.line, opacity: disabled ? 0.35 : 1 }}>
      <Txt style={{ fontFamily: t.font.bold, color: danger ? '#FFFFFF' : primary ? t.inkText : t.text }}>{label}</Txt>
    </Pressable>
  );
}
