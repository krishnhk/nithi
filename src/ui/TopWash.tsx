import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/tokens';

/** A soft mint wash pouring down from the top edge and fading out. The only decoration behind Home. */
export function TopWash({ height = 400, color }: { height?: number; color?: string }) {
  const gid = 'wash' + useId().replace(/[^a-zA-Z0-9]/g, ''), t = useTheme(), a = t.dark ? 0.22 : 0.16, c = color ?? t.accent;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height }}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c} stopOpacity={a} />
            <Stop offset="0.4" stopColor={c} stopOpacity={a * 0.32} />
            <Stop offset="0.8" stopColor={c} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gid})`} />
      </Svg>
    </View>
  );
}
