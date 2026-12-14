import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { accountStyle } from '../../src/domain/accounts';
import { TopWash } from '../../src/ui/TopWash';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Icon } from '../../src/ui/Icon';
import { Button } from '../../src/ui/Button';
import { currencySymbol, inr } from '../../src/ui/format';

export default function AccountAdded() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, settings } = useStore(); const a = accounts.find(x => x.id === id);
  if (!a) return <Screen header={<Txt v="title">Account added</Txt>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;
  const st = accountStyle(a.type);
  const isDefault = settings.defaultAccountId === a.id;
  return (
    <Screen>
      <View pointerEvents="none" style={{ position: 'absolute', top: -16, left: -20, right: -20, height: 340 }}><TopWash height={340} color={st.color} /></View>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 30 }}>
        <View>
          <View style={{ width: 92, height: 92, borderRadius: 29, backgroundColor: st.color + '33', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={38} color={st.color} /></View>
          <View style={{ position: 'absolute', right: -9, top: -9, width: 30, height: 30, borderRadius: 15, backgroundColor: t.income, borderWidth: 3, borderColor: t.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={15} color="#fff" /></View>
        </View>
        <Txt v="title" style={{ fontSize: 30, letterSpacing: -0.8, marginTop: 22, textAlign: 'center' }} numberOfLines={2}>{a.name}</Txt>
        <Txt v="caption" color="muted" style={{ marginTop: 4, textAlign: 'center' }}>{a.type} added</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', maxWidth: '100%', marginTop: 24 }}>
          <Txt style={{ fontSize: 22, lineHeight: 50, color: t.muted, marginRight: 4 }}>{currencySymbol()}</Txt>
          <Txt v="display" style={{ fontSize: 44, lineHeight: 54, letterSpacing: -1.4, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>{inr(a.opening).replace(currencySymbol(), '').trim()}</Txt>
        </View>
        <Txt v="caption" color="muted">Opening balance</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 20 }}>
          <Icon name={isDefault ? 'check-circle' : 'info'} size={14} color={isDefault ? t.accent : t.muted} />
          <Txt v="caption" color="muted">{isDefault ? 'New transactions will use it by default' : 'Make it the default anytime in Settings'}</Txt>
        </View>
        <View style={{ alignSelf: 'stretch', marginTop: 30 }}><Button label="Done" onPress={() => router.replace('/accounts')} /></View>
      </View>
    </Screen>
  );
}
