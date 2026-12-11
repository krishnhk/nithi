import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { useTheme } from '../theme/tokens';
import { useStore } from '../store/useStore';
import { currencyOf } from '../domain/currency';
import { Txt } from './Txt';

/** A green coin that spins on its edge above the balance, with the chosen currency's symbol on its face and a soft shadow that narrows as it turns. It stays still when the phone's reduce-motion setting is on. */
export function HomeAnimation({ height = 132, onPoster }: { height?: number; /** Drawn on the green poster: a lighter coin so it stands out from the green behind it. */ onPoster?: boolean }) {
  const t = useTheme(), sym = currencyOf(useStore(s => s.settings.currency)).symbol.trim(), [still, setStill] = useState(false), [turn] = useState(() => new Animated.Value(0));
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {}); }, []);
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [still, turn]);
  const C = 68, k = t.dark ? 0.55 : 0.25, edge = [0, 0.25, 0.5, 0.75, 1];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ width: C, height: C, borderRadius: C / 2, backgroundColor: onPoster ? '#5ED3A8' : t.brand, borderWidth: 3, borderColor: onPoster ? '#D7FBEA' : t.accent, alignItems: 'center', justifyContent: 'center', transform: [{ perspective: 500 }, { rotateY: still ? '0deg' : turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
        <View style={{ width: C - 22, height: C - 22, borderRadius: (C - 22) / 2, borderWidth: 2.5, borderColor: onPoster ? 'rgba(11,59,46,0.35)' : 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          {/* the symbol is flipped back on the far half of the turn so it never reads mirrored */}
          <Animated.View style={{ transform: [{ scaleX: still ? 1 : turn.interpolate({ inputRange: [0, 0.2499, 0.25, 0.75, 0.7501, 1], outputRange: [1, 1, -1, -1, 1, 1] }) }] }}>
            <Txt v="display" style={{ fontSize: sym.length > 2 ? 15 : sym.length > 1 ? 21 : 28, lineHeight: 34, color: onPoster ? '#0B3B2E' : '#FFFFFF' }}>{sym}</Txt>
          </Animated.View>
        </View>
      </Animated.View>
      <Animated.View style={{ marginTop: 14, opacity: still ? 0.5 * k : turn.interpolate({ inputRange: edge, outputRange: [k, k / 2, k, k / 2, k] }), transform: [{ scaleX: still ? 1 : turn.interpolate({ inputRange: edge, outputRange: [1, 0.25, 1, 0.25, 1] }) }] }}>
        <Svg width={70} height={10}><Ellipse cx={35} cy={5} rx={35} ry={5} fill="#000" /></Svg>
      </Animated.View>
    </View>
  );
}
