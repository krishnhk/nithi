import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/tokens';
import { NavIcon, type NavIconName } from './NavIcon';

export const TABS: [string, string, NavIconName, string][] = [['index', 'Home', 'home', '/'], ['transactions', 'Transactions', 'list', '/transactions'], ['insights', 'Insights', 'chart', '/insights'], ['budgets', 'Budgets', 'pie', '/budgets'], ['more', 'More', 'grid', '/more']];
/** One size for the tab bar everywhere: the real bar and the copy on opened screens both use these. */
export const BAR_H = 62, BAR_GAP = 0;
/** A tab's icon: filled and in the accent colour when it is the current tab. */
export function TabIcon({ icon, on }: { icon: NavIconName; on: boolean }) {
  const t = useTheme();
  return (
    <View style={{ width: 52, height: 30, alignItems: 'center', justifyContent: 'center' }}>
      <NavIcon name={icon} size={24} bold={on} color={on ? t.accent : t.muted + 'AA'} />
    </View>
  );
}

/** The short accent line along the top edge of the current tab. */
export function TabMark({ on }: { on: boolean }) {
  const t = useTheme();
  return on ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: '50%', marginLeft: -15, width: 30, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: t.accent }} /> : null;
}

export type TabKey = 'index' | 'transactions' | 'insights' | 'budgets' | 'more';

/** The bottom bar for screens opened from a tab (Accounts, People, Settings and so on), so you can jump to any tab without backing out. Looks like the real tab bar. */
export function TabBarLite({ active }: { active?: TabKey }) {
  const t = useTheme(); const router = useRouter(); const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingBottom: insets.bottom, backgroundColor: t.dark ? t.surface2 : t.surface, borderTopWidth: 1, borderTopColor: t.line }}>
      <View style={{ height: BAR_H, flexDirection: 'row' }}>
        {TABS.map(([key, title, icon, href]) => {
          const on = key === active;
          return (
            <Pressable key={key} onPress={() => router.navigate(href as never)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={title} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <TabMark on={on} />
              <TabIcon icon={icon} on={on} />
              <Text maxFontSizeMultiplier={1} style={{ fontFamily: t.font.semi, fontSize: 11, marginTop: 1, color: on ? t.accent : t.muted }}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
