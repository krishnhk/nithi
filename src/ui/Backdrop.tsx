import { View } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { useTheme } from '../theme/tokens';

/** Soft decorative background: tinted circles in the corners and a faint dot grid. Sits behind a screen's content. */
export function Backdrop() {
  const t = useTheme(); const tint = t.dark ? 0.07 : 0.055;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><Circle cx="2" cy="2" r="1.5" fill={t.accent} fillOpacity={t.dark ? 0.18 : 0.16} /></Pattern>
        </Defs>
        <Circle cx="100%" cy="9%" r="120" fill={t.accent} fillOpacity={tint} />
        <Circle cx="100%" cy="9%" r="70" fill={t.accent} fillOpacity={tint} />
        <Circle cx="-4%" cy="86%" r="140" fill={t.accent} fillOpacity={tint * 0.9} />
        <Circle cx="-4%" cy="86%" r="86" fill={t.accent} fillOpacity={tint * 0.9} />
        <Rect x="52%" y="62%" width="48%" height="190" fill="url(#dots)" />
      </Svg>
    </View>
  );
}
