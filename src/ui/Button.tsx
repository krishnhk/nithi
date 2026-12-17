import { Pressable } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { haptic } from '../lib/haptics';

export function Button({ label, onPress, variant = 'primary', disabled, small }: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'accent'; disabled?: boolean; small?: boolean }) {
  const t = useTheme(); const primary = variant === 'primary', danger = variant === 'danger', accent = variant === 'accent';
  return (
    <Pressable onPress={() => { if (danger) haptic.warn(); onPress(); }} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      style={{ height: small ? 48 : 54, borderRadius: small ? 15 : 16, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? t.danger : accent || primary ? t.accent : t.surface, borderWidth: primary || danger || accent ? 0 : 1, borderColor: t.line, opacity: disabled ? 0.35 : 1 }}>
      <Txt style={{ fontSize: small ? 15 : undefined, fontFamily: t.font.bold, color: danger ? '#FFFFFF' : accent || primary ? t.onAccent : t.text }}>{label}</Txt>
    </Pressable>
  );
}
