import { createContext, useContext, useEffect, useState, type ComponentRef } from 'react';
import { BlurView } from 'expo-blur';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { ms } from '../lib/motion';

const native = Platform.OS !== 'web';
/** The app's root view, which Android blurs behind an open popup. */
export const BlurTargetContext = createContext<React.RefObject<ComponentRef<typeof View> | null> | null>(null);

/** Centered modal popup: the backdrop fades while the card fades and scales in. Content scrolls if it is tall. */
export function Popup({ visible, onClose, title, children, action, lock }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode; action?: React.ReactNode; lock?: boolean }) {
  const t = useTheme(); const { height } = useWindowDimensions(); const blurTarget = useContext(BlurTargetContext);
  const [p] = useState(() => new Animated.Value(0)); const [mounted, setMounted] = useState(false);
  if (visible && !mounted) setMounted(true); // mount before the fade-in starts
  useEffect(() => {
    if (visible) { Animated.timing(p, { toValue: 1, duration: ms(190), easing: Easing.out(Easing.cubic), useNativeDriver: native }).start(); }
    else Animated.timing(p, { toValue: 0, duration: ms(140), easing: Easing.in(Easing.cubic), useNativeDriver: native }).start(({ finished }) => { if (finished) setMounted(false); });
  }, [visible, p]);
  return (
    <Modal transparent animationType="none" visible={mounted} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }}>
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)', opacity: p }}>
          <BlurView intensity={40} tint={t.dark ? 'dark' : 'light'} blurTarget={blurTarget ?? undefined} blurMethod="dimezisBlurViewSdk31Plus" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
          <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close popup" />
        </Animated.View>
        <Animated.View style={{ width: '100%', maxWidth: 380, backgroundColor: t.surface, borderRadius: 24, borderWidth: 1, borderColor: t.line, paddingTop: 20, paddingHorizontal: 20, paddingBottom: 12,
          opacity: p, transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}><Txt v="title">{title}</Txt>{action}</View>
          <ScrollView scrollEnabled={!lock} keyboardShouldPersistTaps="handled" style={{ maxHeight: height * 0.6, marginHorizontal: -10 }} contentContainerStyle={{ paddingHorizontal: 10 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
