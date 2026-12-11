import { View, ViewProps } from 'react-native';
import { useTheme } from '../theme/tokens';

export function Card({ style, hero, ...p }: ViewProps & { hero?: boolean }) {
  const t = useTheme();
  return <View {...p} style={[{ backgroundColor: hero ? t.hero : t.surface, borderColor: hero ? t.heroBorder : t.line, borderWidth: 1, borderRadius: hero ? 24 : t.r, padding: 18, ...(hero ? null : t.lift) }, style]} />;
}
