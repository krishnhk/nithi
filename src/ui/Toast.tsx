import { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';
import { create } from 'zustand';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { ms } from '../lib/motion';
import { haptic } from '../lib/haptics';

const useToast = create<{ msg: string; id: number }>(() => ({ msg: '', id: 0 }));
/** Brief message at the bottom of the screen. */
export const toast = (msg: string) => { haptic.success(); useToast.setState({ msg, id: Date.now() }); };

export function ToastHost() {
  const t = useTheme(); const insets = useSafeAreaInsets(); const { msg, id } = useToast(); const [o] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!id) return;
    o.setValue(0);
    Animated.sequence([Animated.timing(o, { toValue: 1, duration: ms(160), useNativeDriver: true }), Animated.delay(2600), Animated.timing(o, { toValue: 0, duration: ms(220), useNativeDriver: true })]).start();
  }, [id, o]);
  if (!id) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, bottom: insets.bottom + 90, alignItems: 'center', zIndex: 900 }}>
      <Animated.View style={{ opacity: o, backgroundColor: t.ink, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12 }}>
        <Txt v="semi" style={{ color: t.inkText, fontSize: 14 }}>{msg}</Txt>
      </Animated.View>
    </View>
  );
}
