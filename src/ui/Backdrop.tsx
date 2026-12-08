import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Mask, Path, Pattern, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/tokens';

/** Soft decorative background: a fine crosshatch that fades out toward one corner. Sits behind a screen's content. */
export function Backdrop() {
  const t = useTheme();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="hatch" width="16" height="16" patternUnits="userSpaceOnUse">
            <Path d="M0 16L16 0M0 0L16 16" stroke={t.accent} strokeOpacity={t.dark ? 0.1 : 0.09} strokeWidth="1" />
          </Pattern>
          <LinearGradient id="fade" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor="#fff" /><Stop offset="1" stopColor="#000" />
          </LinearGradient>
          <Mask id="m"><Rect width="100%" height="100%" fill="url(#fade)" /></Mask>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#hatch)" mask="url(#m)" />
      </Svg>
    </View>
  );
}
