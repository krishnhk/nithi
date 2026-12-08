import { useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../src/store/useStore';
import { useTheme } from '../src/theme/tokens';
import { owedByFriend } from '../src/domain/calc';
import { Screen } from '../src/ui/Screen';
import { Card } from '../src/ui/Card';
import { Txt } from '../src/ui/Txt';
import { Amt } from '../src/ui/Amt';
import { Icon } from '../src/ui/Icon';
import { Button } from '../src/ui/Button';
import { Popup } from '../src/ui/Popup';
import { inr } from '../src/ui/format';

/** Who owes you from shared expenses, with a one-tap settle. */
export default function Friends() {
  const t = useTheme(); const { txns, settleFriend } = useStore();
  const list = owedByFriend(txns), total = list.reduce((s, x) => s + x.owed, 0);
  const [who, setWho] = useState<string | null>(null);
  const target = list.find(x => x.name === who);
  return (
    <Screen rule header={<Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Friends & splits</Txt>}>
      {!list.length ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name="users" size={28} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>No shared expenses</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>When you add an expense, choose “Split with friends” to track who owes you.</Txt>
        </View>
      ) : (
        <>
          <Card hero style={{ gap: 8, paddingVertical: 20 }}>
            <Txt v="label" color="heroFg" style={{ opacity: 0.65 }}>Friends owe you</Txt>
            <Amt value={total} v="display" color="heroFg" style={{ fontSize: 38, letterSpacing: -1.2 }} />
          </Card>
          <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
            {list.map((x, i) => (
              <View key={x.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: i === list.length - 1 ? 0 : 1, borderBottomColor: t.line }}>
                <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Txt v="semi" color="accent">{x.name.slice(0, 1).toUpperCase()}</Txt></View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt v="h" numberOfLines={1}>{x.name}</Txt>
                  <Txt v="caption" color="muted">{x.owed ? `${x.count} shared expense${x.count === 1 ? '' : 's'}` : 'All settled'}</Txt>
                </View>
                {x.owed > 0 ? (
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Amt value={x.owed} v="h" color="income" />
                    <Txt v="label" color="accent" onPress={() => setWho(x.name)} accessibilityRole="button" accessibilityLabel={`Settle ${x.name}`} style={{ fontFamily: t.font.semi }}>Settle</Txt>
                  </View>
                ) : <Icon name="check" size={18} color={t.muted} />}
              </View>
            ))}
          </Card>
        </>
      )}
      <Popup visible={!!target} onClose={() => setWho(null)} title={`Settle with ${who ?? ''}?`}>
        <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginBottom: 16 }}>{target ? `${inr(target.owed)} paid back by ${target.name}. It is added to the account you paid from.` : ''}</Txt>
        <View style={{ gap: 10, paddingBottom: 8 }}>
          <Button label="Mark as paid" onPress={() => { if (who) settleFriend(who); setWho(null); }} />
          <Button label="Cancel" variant="secondary" onPress={() => setWho(null)} />
        </View>
      </Popup>
    </Screen>
  );
}
