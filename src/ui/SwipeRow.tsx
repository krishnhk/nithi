import { useState } from 'react';
import { Animated, PanResponder, Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

const W = 88;

/** A card that slides left to reveal a Delete button behind it. */
export function SwipeRow({ children, onDelete, radius = 18 }: { children: React.ReactNode; onDelete: () => void; radius?: number }) {
  const t = useTheme();
  const [{ x, pan, close }] = useState(() => {
    const x = new Animated.Value(0); let at = 0, base = 0;
    x.addListener(({ value }) => { at = value; });
    const go = (to: number) => Animated.spring(x, { toValue: to, useNativeDriver: true, bounciness: 0, speed: 20 }).start();
    const pan = PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderGrant: () => { base = at; x.stopAnimation(); },
      onPanResponderMove: (_, g) => x.setValue(Math.max(-W, Math.min(0, base + g.dx))),
      onPanResponderRelease: (_, g) => go(at < -W / 2 || g.vx < -0.5 ? -W : 0),
      onPanResponderTerminate: () => go(0),
    });
    return { x, pan, close: () => go(0) };
  });
  return (
    <View style={{ borderRadius: radius, overflow: 'hidden' }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: t.danger, opacity: x.interpolate({ inputRange: [-12, 0], outputRange: [1, 0], extrapolate: 'clamp' }) }} />
      <Pressable onPress={() => { close(); onDelete(); }} accessibilityRole="button" accessibilityLabel="Delete" style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: W, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
        <Icon name="trash-2" size={18} color="#FFFFFF" /><Txt v="semi" style={{ fontSize: 12, color: '#FFFFFF' }}>Delete</Txt>
      </Pressable>
      <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>
    </View>
  );
}
