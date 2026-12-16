import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { useTheme } from '../../src/theme/tokens';
import { useStore } from '../../src/store/useStore';
import { todayNow } from '../../src/domain/clock';
import { dueOccurrences } from '../../src/domain/repeat';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Icon, type IconName } from '../../src/ui/Icon';
import { usePosterColors } from '../../src/ui/Poster';
import { LogoMark } from '../../src/ui/LogoMark';

/** Everything that is not a main tab. Add new entries here. */
export default function More() {
  const t = useTheme(), pc = usePosterColors(), router = useRouter(), repeats = useStore(s => s.repeats), today = todayNow();
  const dueCount = repeats.reduce((n, r) => n + (r.active && !r.auto ? dueOccurrences(r, today).length : 0), 0); // repeats waiting to be added
  const groups: { title: string; rows: { icon: IconName; label: string; hint?: string; to: string }[] }[] = [
    { title: 'Money', rows: [
      { icon: 'credit-card', label: 'Accounts', hint: 'Banks, cash and wallets', to: '/accounts' },
      { icon: 'users', label: 'People', hint: 'Loans and shared expenses', to: '/people' },
      { icon: 'repeat', label: 'Repeats', hint: 'Rent, salary, subscriptions', to: '/repeats' },
      { icon: 'tag', label: 'Categories', hint: 'Group your spending', to: '/category/manage' },
      { icon: 'hash', label: 'Tags', hint: 'Label your transactions', to: '/tags' },
    ] },
    { title: 'App', rows: [
      { icon: 'sliders', label: 'Configuration', hint: 'Currency, UPI ID, default account', to: '/configuration' },
      { icon: 'settings', label: 'Settings', hint: 'Theme, reminders, backup', to: '/settings' },
    ] },
  ];
  return (
    <Screen header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>More</Txt>}>
      <View style={{ backgroundColor: pc.bg, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <LogoMark height={40} bars={pc.ink} accent="#8FE3CF" />
        <View style={{ flex: 1 }}>
          <Txt style={{ fontFamily: t.font.brand, fontSize: 32, lineHeight: 38, color: pc.ink }}>nithi</Txt>
          <Txt v="caption" style={{ fontSize: 13, color: pc.soft }}>Your money, your control</Txt>
        </View>
        <View style={{ position: 'absolute', top: 14, right: 14, backgroundColor: pc.chip, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 2 }}><Txt v="semi" style={{ fontSize: 11, color: pc.ink }}>v{Constants.expoConfig?.version ?? '1.0.0'}</Txt></View>
      </View>
      {groups.map(g => (
        <View key={g.title} style={{ gap: 8 }}>
          <Txt v="caption" style={{ fontFamily: t.font.semi, fontSize: 11.5, letterSpacing: 0.8, textTransform: 'uppercase', color: t.muted }}>{g.title}</Txt>
          <Card style={{ paddingVertical: 2, paddingHorizontal: 14 }}>
            {g.rows.map((r, i) => (
              <Pressable key={r.label} onPress={() => router.push(r.to === '/category/manage' ? { pathname: '/category/manage', params: { kind: 'expense' } } : (r.to as never))} accessibilityRole="button" accessibilityLabel={r.label}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, borderTopWidth: i ? 1 : 0, borderTopColor: t.line, opacity: pressed ? 0.6 : 1 })}>
                <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={r.icon} size={15} color={t.muted} /></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt v="semi">{r.label}</Txt>
                  {r.hint && <Txt v="caption" color="muted" style={{ fontSize: 12.5 }}>{r.hint}</Txt>}
                </View>
                {r.to === '/repeats' && dueCount > 0 ? <View accessibilityLabel={`${dueCount} due`} style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}><Txt v="semi" style={{ fontSize: 12, color: t.onAccent }}>{dueCount}</Txt></View> : null}
                <Icon name="chevron-right" size={18} color={t.muted} />
              </Pressable>
            ))}
          </Card>
        </View>
      ))}
    </Screen>
  );
}
