import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '../../src/ui/Icon';
import { useTheme } from '../../src/theme/tokens';
import { Popup } from '../../src/ui/Popup';
import { Button } from '../../src/ui/Button';
import { Txt } from '../../src/ui/Txt';
import { useFab } from '../../src/store/fab';

const TABS: [string, string, IconName][] = [['index', 'Home', 'home'], ['transactions', 'Transactions', 'list'], ['insights', 'Insights', 'bar-chart-2'], ['accounts', 'Accounts', 'credit-card'], ['settings', 'Settings', 'settings']];

const BAR_GAP = 12, BAR_H = 52;

export default function TabsLayout() {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets(); const hasAccount = useStore(s => s.accounts.some(a => !a.archived));
  const [need, setNeed] = useState(false);
  // Logging a transaction belongs where you review money (Home, Transactions). Insights is read-only; Accounts has its own add action.
  const path = usePathname(), showAdd = path === '/transactions';
  const hidden = useFab(s => s.hidden), setHidden = useFab(s => s.setHidden), [slide] = useState(() => new Animated.Value(0));
  useEffect(() => { setHidden(false); }, [path, setHidden]);
  useEffect(() => { Animated.timing(slide, { toValue: hidden ? 1 : 0, duration: 180, useNativeDriver: true }).start(); }, [hidden, slide]);
  return (
    <View style={{ flex: 1 }}>
      <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: t.accent, tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.dark ? t.surface2 : t.surface, borderWidth: 1, borderColor: t.line, borderTopColor: t.line, borderRadius: 24, height: BAR_H, marginHorizontal: 10, marginBottom: BAR_GAP + insets.bottom, paddingTop: 0, paddingBottom: 0, elevation: 10, shadowColor: '#000', shadowOpacity: t.dark ? 0.4 : 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
        tabBarButton: ({ children, style, onPress, onLongPress, accessibilityState, accessibilityLabel, testID }) => (
          <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole="button" accessibilityState={accessibilityState} accessibilityLabel={accessibilityLabel} testID={testID} android_ripple={{ color: 'transparent' }} style={[style, { justifyContent: 'center', alignItems: 'center' }]}>{children}</Pressable>
        ),
        tabBarLabelStyle: { fontFamily: t.font.semi, fontSize: 9.5, marginTop: 2 }, tabBarItemStyle: { gap: 0, paddingHorizontal: 0, paddingVertical: 0, justifyContent: 'center', alignItems: 'center' } }}>
        {TABS.map(([name, title, icon]) => (
          <Tabs.Screen key={name} name={name} options={{ title, tabBarLabel: ({ color }) => <Text style={{ fontFamily: t.font.semi, fontSize: 9.5, marginTop: 2, color }}>{title}</Text>, tabBarIcon: ({ focused }) => <View style={{ width: 48, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? t.accentSoft : 'transparent' }}><Icon name={icon} size={19} color={focused ? t.accent : t.muted} /></View> }} />
        ))}
      </Tabs>
      {showAdd && (
        <Animated.View pointerEvents={hidden ? 'none' : 'auto'} style={{ position: 'absolute', right: 18, bottom: BAR_H + BAR_GAP + insets.bottom + 18, opacity: slide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [0, 24] }) }] }}>
        <Pressable onPress={() => hasAccount ? router.push('/transaction/new') : setNeed(true)} accessibilityRole="button" accessibilityLabel="Add transaction"
          style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center',
            transform: [{ scale: pressed ? 0.94 : 1 }], elevation: 6, shadowColor: t.accent, shadowOpacity: t.dark ? 0.35 : 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } })}>
          <Icon name="plus" size={26} color={t.onAccent} />
        </Pressable>
        </Animated.View>
      )}
      <Popup visible={need} onClose={() => setNeed(false)} title="Add an account first">
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>Transactions belong to an account. Add a bank account, cash or wallet before logging one.</Txt>
        <View style={{ paddingBottom: 8 }}><Button label="OK" onPress={() => setNeed(false)} /></View>
      </Popup>
    </View>
  );
}
