import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { Screen } from '../src/ui/Screen';
import { Card } from '../src/ui/Card';
import { Txt } from '../src/ui/Txt';
import { ScreenTitle } from '../src/ui/ScreenTitle';
import { Icon } from '../src/ui/Icon';
import { NavIcon, type NavIconName } from '../src/ui/NavIcon';
import { SwipeRow } from '../src/ui/SwipeRow';
import { inr } from '../src/ui/format';
import { owedItems, personBalance } from '../src/domain/people';
import { nextAlertAt } from '../src/lib/oweAlerts';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Just now", "12 min ago", "3 h ago", "Yesterday", then the date. */
function full(iso: string) {
  const at = new Date(iso), m = Math.floor((Date.now() - at.getTime()) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} h ago`;
  return m < 2880 ? 'Yesterday' : `${at.getDate()} ${MON[at.getMonth()]}`;
}
const when = (d: Date) => `${d.getDate()} ${MON[d.getMonth()]}`;

function Label({ children, actions }: { children: string; actions?: { text: string; onPress: () => void }[] }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, marginBottom: 8 }}>
      <Txt v="caption" style={{ fontFamily: t.font.semi, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: t.muted }}>{children}</Txt>
      <View style={{ flexDirection: 'row', gap: 16 }}>{actions?.map(a => <Pressable key={a.text} onPress={a.onPress} hitSlop={10} accessibilityRole="button"><Txt v="semi" color="accent" style={{ fontSize: 13 }}>{a.text}</Txt></Pressable>)}</View>
    </View>
  );
}

export default function Notifications() {
  const t = useTheme(), router = useRouter();
  const { notices: all, people, ledger, markNoticesRead, toggleNotice, removeNotice } = useStore();

  const notices = all.filter(n => n.kind !== 'daily'); // older builds kept the daily reminders too
  const [menu, setMenu] = useState<string | null>(null);

  const owed = people.map(p => ({ p, bal: personBalance(ledger, p.id), oldest: owedItems(ledger, p.id).map(e => e.date).sort()[0] })).filter(x => x.bal > 0 && x.oldest);
  const open = (personId?: string) => { if (personId) router.push({ pathname: '/remind/[id]', params: { id: personId } }); };
  const tile = (icon: NavIconName, tint = t.accent) => <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: tint + '1F', alignItems: 'center', justifyContent: 'center' }}><NavIcon name={icon} size={19} duo color={tint} /></View>;

  return (
    <Screen header={<ScreenTitle title="Notifications" />}>
      {owed.length > 0 && <Label>Reminders</Label>}
      {owed.length > 0 && <Card style={{ paddingVertical: 4, paddingHorizontal: 14 }}>
        {owed.map(({ p, bal, oldest }, i) => (
          <Pressable key={p.id} onPress={() => open(p.id)} accessibilityRole="button" accessibilityLabel={`${p.name} owes you ${inr(bal)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
            {tile('inb', t.income)}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt v="semi" numberOfLines={1}>{p.name} owes you {inr(bal)}</Txt>
              <Txt v="caption" color="muted" style={{ fontSize: 13 }}>Reminder on {when(nextAlertAt(oldest))}</Txt>
            </View>
            <Icon name="chevron-right" size={18} color={t.muted} />
          </Pressable>
        ))}
      </Card>}

      <Label actions={notices.some(n => !n.read) ? [{ text: 'Mark all read', onPress: markNoticesRead }] : undefined}>Recent</Label>
      {notices.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 6, paddingVertical: 36 }}>
          <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="bell-off" size={24} color={t.muted} /></View>
          <Txt v="semi">No notifications yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 13 }}>Alerts from nithi show up here and clear after 15 days.</Txt>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          {notices.map(n => (
            <SwipeRow key={n.id} onDelete={() => removeNotice(n.id)}>
            <View style={{ backgroundColor: t.surface, borderColor: t.line, ...t.lift, borderWidth: 1, borderRadius: 20, overflow: 'hidden' }}>
              {!n.read && <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: t.accent }} />}
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingLeft: 14, paddingTop: 12, paddingBottom: menu === n.id ? 8 : 12 }}>
                <Pressable onPress={() => { if (!n.read) toggleNotice(n.id); if (n.kind === 'budget') router.push('/budgets'); else open(n.personId); }} accessibilityRole="button" accessibilityLabel={n.title} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                  {n.kind === 'budget' ? tile('alert', n.level === 'over' ? t.danger : t.warn) : tile(n.kind === 'owed' ? 'inb' : 'bell', n.kind === 'owed' ? t.income : t.accent)}
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Txt v="semi">{n.title}</Txt>
                    {!!n.body && <Txt v="caption" color="muted" style={{ fontSize: 13, lineHeight: 18 }}>{n.body}</Txt>}
                    <Txt v="caption" color="muted" style={{ fontSize: 12, marginTop: 3 }}>{full(n.at)}</Txt>
                  </View>
                </Pressable>
                <Pressable onPress={() => setMenu(menu === n.id ? null : n.id)} hitSlop={6} accessibilityRole="button" accessibilityLabel="More options" style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="more-horizontal" size={18} color={t.muted} />
                </Pressable>
              </View>
              {menu === n.id && (
                <View style={{ flexDirection: 'row', gap: 8, paddingLeft: 62, paddingRight: 14, paddingBottom: 12 }}>
                  <Pressable onPress={() => { toggleNotice(n.id); setMenu(null); }} hitSlop={8} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.surface2, paddingHorizontal: 12, minHeight: 32, borderRadius: 16 }}>
                    <Icon name={n.read ? 'circle' : 'check'} size={14} color={t.text} /><Txt v="semi" style={{ fontSize: 13 }}>{n.read ? 'Mark as unread' : 'Mark as read'}</Txt>
                  </Pressable>
                </View>
              )}
            </View>
            </SwipeRow>
          ))}
        </View>
      )}
    </Screen>
  );
}
