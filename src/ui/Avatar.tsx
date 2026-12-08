import { View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

/** Round initial for a person. */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Txt v="semi" color="accent" style={{ fontSize: size * 0.4 }}>{name.trim().slice(0, 1).toUpperCase()}</Txt>
    </View>
  );
}
