import { Pressable, View } from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '../../src/ui/Icon';
import { useTheme } from '../../src/theme/tokens';

const TABS: [string, string, IconName][] = [['index', 'Home', 'home'], ['transactions', 'Transaction', 'list'], ['insights', 'Insights', 'bar-chart-2'], ['accounts', 'Accounts', 'credit-card'], ['settings', 'Settings', 'settings']];

export default function TabsLayout() {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets(); const hasAccount = useStore(s => s.accounts.some(a => !a.archived));
  // Logging a transaction belongs where you review money (Home, Transactions). Insights is read-only; Accounts has its own add action.
  const showAdd = ['/', '/transactions'].includes(usePathname());
  return (
    <View style={{ flex: 1 }}>
      <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: t.text, tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.dark ? t.surface2 : t.surface, borderTopColor: t.line, height: 70 + insets.bottom, paddingTop: 8, paddingBottom: 8 + insets.bottom, elevation: 0 },
        tabBarLabelStyle: { fontFamily: t.font.semi, fontSize: 10.5, marginTop: 2 }, tabBarItemStyle: { gap: 0, paddingHorizontal: 0 } }}>
        {TABS.map(([name, title, icon]) => (
          <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ focused }) => <View style={{ width: 54, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? t.accentSoft : 'transparent' }}><Icon name={icon} size={20} color={focused ? t.accent : t.muted} /></View> }} />
        ))}
      </Tabs>
      {showAdd && (
        <Pressable onPress={() => router.push(hasAccount ? '/transaction/new' : '/account/new')} accessibilityRole="button" accessibilityLabel={hasAccount ? 'Add transaction' : 'Add account'}
          style={({ pressed }) => ({ position: 'absolute', right: 18, bottom: 70 + insets.bottom + 14, width: 56, height: 56, borderRadius: 18, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center',
            transform: [{ scale: pressed ? 0.94 : 1 }], elevation: 6, shadowColor: t.accent, shadowOpacity: t.dark ? 0.35 : 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } })}>
          <Icon name="plus" size={26} color={t.onAccent} />
        </Pressable>
      )}
    </View>
  );
}
