import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { ms } from '../lib/motion';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

const GREEN = '#0E5A4B', MINT = '#5CC8B0', CREAM = '#F6F5F1';
const U = 3.4, BARS = [{ x: 0, h: 24, c: CREAM }, { x: 17, h: 36, c: CREAM }, { x: 34, h: 52, c: MINT }]; // the logo's three bars, in units of U pixels
const W = 48 * U, H = 52 * U, HEAD = 30; // HEAD: room above the tallest bar so its hop is never cut off

function Bar({ v, i }: { v: Animated.Value; i: number }) {
  const b = BARS[i];
  return <Animated.View style={{ position: 'absolute', bottom: 0, left: b.x * U, width: 14 * U, height: b.h * U, borderRadius: 7 * U, backgroundColor: b.c, opacity: v.interpolate({ inputRange: [0, 0.25], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [b.h * U, 0] }) }] }} />;
}

/** Intro shown after the native splash: the three bars rise one after another, the wordmark settles, then the whole thing fades away. */
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const [back] = useState(() => new Animated.Value(0)), [b0] = useState(() => new Animated.Value(0)), [b1] = useState(() => new Animated.Value(0)), [b2] = useState(() => new Animated.Value(0)), [word] = useState(() => new Animated.Value(0)), [out] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    Animated.sequence([
      Animated.timing(back, { toValue: 1, duration: ms(450), easing: ease, useNativeDriver: true }),
      Animated.stagger(ms(260), [b0, b1, b2].map(b => Animated.timing(b, { toValue: 1, duration: ms(800), easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }))),
      Animated.timing(word, { toValue: 1, duration: ms(600), easing: ease, useNativeDriver: true }),
      Animated.delay(ms(900)),
      Animated.timing(out, { toValue: 0, duration: ms(500), useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) onDone(); });
  }, [back, b0, b1, b2, word, out, onDone]);

  return (
    <Animated.View pointerEvents="auto" style={[StyleSheet.absoluteFill, { backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center', zIndex: 1000, opacity: out }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: back }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern id="hatch" width="16" height="16" patternUnits="userSpaceOnUse"><Path d="M0 16L16 0M0 0L16 16" stroke={MINT} strokeOpacity={0.1} strokeWidth="1" /></Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#hatch)" />
        </Svg>
      </Animated.View>
      <View style={{ alignItems: 'center', gap: 26 }}>
        <View style={{ width: W, height: H + HEAD, marginTop: -HEAD, overflow: 'hidden' }}>{/* clips each bar at the baseline while it rises; the extra height above lets it overshoot */}
          <Bar v={b0} i={0} />
          <Bar v={b1} i={1} />
          <Bar v={b2} i={2} />
        </View>
        <Animated.Text style={{ fontFamily: 'Fredoka_600SemiBold', fontSize: 46, lineHeight: 54, color: CREAM, opacity: word, transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>nithi</Animated.Text>
      </View>
    </Animated.View>
  );
}
