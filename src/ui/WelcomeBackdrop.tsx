import { View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { Backdrop } from './Backdrop';

/** The app's crosshatch backdrop plus a soft brand-coloured glow, for the first-run slides. */
export function WelcomeBackdrop({ step }: { step: number }) {
  const t = useTheme(), cx = ['100%', '0%', '100%', '0%'][step % 4];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      <Backdrop />
      <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id="glow" cx={cx} cy="0%" rx="95%" ry="48%" fx={cx} fy="0%">
            <Stop offset="0" stopColor={t.accent} stopOpacity={t.dark ? 0.26 : 0.16} />
            <Stop offset="1" stopColor={t.accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#glow)" />
      </Svg>
    </View>
  );
}
