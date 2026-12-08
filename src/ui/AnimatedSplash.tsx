import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Mask, Path, Pattern, Rect, Stop } from 'react-native-svg';

const GREEN = '#0E5A4B', MINT = '#5CC8B0', CREAM = '#F6F5F1';
const SIZE = 260, K = SIZE / 1024; // the artwork was drawn on a 1024 canvas; positions below are in those units

/** Intro shown after the native splash: the N rises in, the dot pops, the wordmark settles, then the whole thing fades away. */
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const mark = useRef(new Animated.Value(0)).current, dot = useRef(new Animated.Value(0)).current, word = useRef(new Animated.Value(0)).current, out = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    Animated.sequence([
      Animated.timing(mark, { toValue: 1, duration: 520, easing: ease, useNativeDriver: true }),
      Animated.spring(dot, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
      Animated.timing(word, { toValue: 1, duration: 380, easing: ease, useNativeDriver: true }),
      Animated.delay(550),
      Animated.timing(out, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) onDone(); });
  }, [mark, dot, word, out, onDone]);

  return (
    <Animated.View pointerEvents="auto" style={[StyleSheet.absoluteFill, { backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center', zIndex: 1000, opacity: out }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: mark }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern id="hatch" width="16" height="16" patternUnits="userSpaceOnUse"><Path d="M0 16L16 0M0 0L16 16" stroke={MINT} strokeOpacity={0.12} strokeWidth="1" /></Pattern>
            <LinearGradient id="fade" x1="0" y1="1" x2="1" y2="0"><Stop offset="0" stopColor="#fff" /><Stop offset="1" stopColor="#000" /></LinearGradient>
            <Mask id="m"><Rect width="100%" height="100%" fill="url(#fade)" /></Mask>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#hatch)" mask="url(#m)" />
        </Svg>
      </Animated.View>
      <View style={{ width: SIZE, height: SIZE }}>
        <Animated.Image source={require('../../assets/splash-mark.png')} style={{ width: SIZE, height: SIZE, opacity: mark, transform: [{ translateY: mark.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }, { scale: mark.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }] }} />
        <Animated.View style={{ position: 'absolute', left: 594 * K - 41 * K, top: 328 * K - 41 * K, width: 82 * K, height: 82 * K, borderRadius: 41 * K, backgroundColor: MINT, opacity: dot, transform: [{ scale: dot }] }} />
        <Animated.Text style={{ position: 'absolute', left: 0, right: 0, top: 628 * K, textAlign: 'center', fontFamily: 'Fredoka_600SemiBold', fontSize: 175 * K, lineHeight: 190 * K, color: CREAM, opacity: word, transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }}>nithi</Animated.Text>
      </View>
    </Animated.View>
  );
}
