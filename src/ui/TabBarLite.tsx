import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/tokens';
import { NavIcon, type NavIconName } from './NavIcon';

export const TABS: [string, string, NavIconName, string][] = [['index', 'Home', 'home', '/'], ['transactions', 'Transactions', 'list', '/transactions'], ['insights', 'Insights', 'chart', '/insights'], ['budgets', 'Budgets', 'pie', '/budgets'], ['more', 'More', 'grid', '/more']];
/** One size for the tab bar everywhere: the real bar and the copy on opened screens both use these. */
export const BAR_H = 52, BAR_GAP = 12;
/** A tab's icon on a soft pill when it is the current tab, so the selected tab shows from arm's length. */
export function TabIcon({ icon, on }: { icon: NavIconName; on: boolean }) {
  const t = useTheme();
  return (
    <View style={{ width: 52, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (t.dark ? t.accentSoft : t.segOn) : 'transparent' }}>
      <NavIcon name={icon} size={23} bold={on} color={on ? t.accent : t.muted + 'AA'} />
    </View>
  );
}

export type TabKey = 'index' | 'transactions' | 'insights' | 'budgets' | 'more';

/** The bottom bar for screens opened from a tab (Accounts, People, Settings and so on), so you can jump to any tab without backing out. Looks like the real tab bar. */
export function TabBarLite({ active }: { active?: TabKey }) {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingHorizontal: 10, paddingBottom: BAR_GAP + insets.bottom }}>
      <View style={{ height: BAR_H, flexDirection: 'row', borderRadius: 16, backgroundColor: t.dark ? t.surface2 : t.surface, elevation: 10, shadowColor: '#000', shadowOpacity: t.dark ? 0.4 : 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } }}>
        {TABS.map(([key, title, icon, href]) => {
          const on = key === active;
          return (
            <Pressable key={key} onPress={() => router.navigate(href as never)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={title} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <TabIcon icon={icon} on={on} />
              <Text maxFontSizeMultiplier={1} style={{ fontFamily: t.font.semi, fontSize: 11, marginTop: 1, color: on ? t.accent : t.muted }}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
