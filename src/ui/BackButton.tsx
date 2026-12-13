import { Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useTheme } from '../theme/tokens';
import { goBack } from '../lib/nav';

/** A bold rounded chevron on its own, for the top left of screens opened from another screen. */
export function BackButton({ size = 20 }: { size?: number }) {
  const t = useTheme(); const router = useRouter();
  return (
    <Pressable onPress={() => goBack(router)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Back" style={({ pressed }) => ({ width: size + 12, height: size + 12, marginLeft: -6, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" fill="none" stroke={t.text} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </Pressable>
  );
}
