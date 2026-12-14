import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** A quiet line on Insights: the yearly income and spending graph is a turn of the phone away. The small phone tips onto its side now and then. */
export function RotateHint({ color }: { color?: string } = {}) {
  const t = useTheme(), [still, setStill] = useState(false), [tip] = useState(() => new Animated.Value(0));
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {}); }, []);
  useEffect(() => {
    if (still) return;
    const native = Platform.OS !== 'web', ease = Easing.inOut(Easing.cubic);
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(1400),
      Animated.timing(tip, { toValue: 1, duration: 650, easing: ease, useNativeDriver: native }),
      Animated.delay(1500),
      Animated.timing(tip, { toValue: 0, duration: 650, easing: ease, useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [still, tip]);
  return (
    <View accessible accessibilityLabel="Turn your phone sideways to see a graph of income and spending by month for the year" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 36 }}>
      <Animated.View style={{ transform: [{ rotate: still ? '0deg' : tip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-90deg'] }) }] }}>
        <Icon name="smartphone" size={15} color={color ?? t.muted} />
      </Animated.View>
      <Txt v="caption" color="muted" style={[{ fontSize: 12.5 }, color ? { color } : null]}>Rotate for the income and spending graph</Txt>
    </View>
  );
}
