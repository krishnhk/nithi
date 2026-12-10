import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Icon, type IconName } from '../../src/ui/Icon';

/** Everything that is not a main tab. Add new entries here. */
export default function More() {
  const t = useTheme(), router = useRouter(), unread = useStore(s => s.notices.reduce((n, x) => n + (x.read || x.kind === 'daily' ? 0 : 1), 0));
  const groups: { title: string; rows: { icon: IconName; label: string; hint?: string; to: string }[] }[] = [
    { title: 'Money', rows: [
      { icon: 'credit-card', label: 'Accounts', hint: 'Banks, cash and wallets', to: '/accounts' },
      { icon: 'users', label: 'Friends', hint: 'Who owes whom', to: '/people' },
      { icon: 'tag', label: 'Categories', to: '/category/manage' },
    ] },
    { title: 'App', rows: [
      { icon: 'bell', label: 'Notifications', hint: unread ? `${unread} unread` : undefined, to: '/notifications' },
      { icon: 'settings', label: 'Settings', to: '/settings' },
    ] },
  ];
  return (
    <Screen header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>More</Txt>}>
      {groups.map(g => (
        <View key={g.title} style={{ gap: 8 }}>
          <Txt v="caption" style={{ fontFamily: t.font.semi, fontSize: 11.5, letterSpacing: 0.8, textTransform: 'uppercase', color: t.muted }}>{g.title}</Txt>
          <Card style={{ paddingVertical: 2, paddingHorizontal: 14 }}>
            {g.rows.map((r, i) => (
              <Pressable key={r.label} onPress={() => router.push(r.to === '/category/manage' ? { pathname: '/category/manage', params: { kind: 'expense' } } : (r.to as never))} accessibilityRole="button" accessibilityLabel={r.label}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={r.icon} size={18} color={t.muted} /></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt v="semi">{r.label}</Txt>
                  {r.hint && <Txt v="caption" color="muted" style={{ fontSize: 12.5 }}>{r.hint}</Txt>}
                </View>
                <Icon name="chevron-right" size={18} color={t.muted} />
              </Pressable>
            ))}
          </Card>
        </View>
      ))}
    </Screen>
  );
}
