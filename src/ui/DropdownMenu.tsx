import { ComponentRef, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Icon } from './Icon';
import { Txt } from './Txt';

const native = Platform.OS !== 'web';

/** Minimal dropdown: an accent text trigger that opens a small menu anchored right under it. */
export function DropdownMenu<T extends string>({ value, options, onChange, label }: { value: T; options: readonly T[]; onChange: (v: T) => void; label: string }) {
  const t = useTheme(); const { width } = useWindowDimensions();
  const ref = useRef<ComponentRef<typeof View>>(null); const p = useRef(new Animated.Value(0)).current;
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null);
  const open = () => ref.current?.measureInWindow((x, y, w, h) => {
    setPos(x + w / 2 < width / 2 ? { top: y + h + 6, left: Math.max(12, x) } : { top: y + h + 6, right: Math.max(12, width - (x + w)) }); // open toward the screen's centre
    Animated.timing(p, { toValue: 1, duration: 150, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  });
  const close = () => Animated.timing(p, { toValue: 0, duration: 110, useNativeDriver: native }).start(({ finished }) => { if (finished) setPos(null); });
  return (
    <>
      <Pressable ref={ref} onPress={open} hitSlop={10} accessibilityRole="button" accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        <Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>{value}</Txt><Icon name="chevron-down" size={15} color={t.accent} />
      </Pressable>
      <Modal transparent animationType="none" visible={!!pos} onRequestClose={close} statusBarTranslucent>
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="Close menu">
          {pos && <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)', opacity: p }} />}
          {pos && (
            <Animated.View style={{ position: 'absolute', top: pos.top, left: pos.left, right: pos.right, minWidth: 156, backgroundColor: t.dark ? t.surface2 : t.surface, borderRadius: 14, borderWidth: 1, borderColor: t.dark ? '#4A5550' : t.line, paddingVertical: 6, elevation: 8, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 },
              opacity: p, transform: [{ translateY: p.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }] }}>
              {options.map(o => (
                <Pressable key={o} onPress={() => { onChange(o); close(); }} accessibilityRole="menuitem" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingVertical: 12, paddingHorizontal: 16, backgroundColor: pressed ? t.surface2 : 'transparent' })}>
                  <Txt v="semi">{o}</Txt>{o === value ? <Icon name="check" size={16} color={t.accent} /> : <View style={{ width: 16 }} />}
                </Pressable>
              ))}
            </Animated.View>
          )}
        </Pressable>
      </Modal>
    </>
  );
}
