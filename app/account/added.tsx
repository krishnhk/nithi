import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { balanceOf } from '../../src/domain/calc';
import { accountStyle } from '../../src/domain/accounts';
import { Screen } from '../../src/ui/Screen';
import { Card } from '../../src/ui/Card';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Button } from '../../src/ui/Button';

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => {
  const t = useTheme();
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: t.line }}><Txt v="body" color="muted">{label}</Txt>{children}</View>;
};

export default function AccountAdded() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, ledger, settings } = useStore(); const a = accounts.find(x => x.id === id);
  if (!a) return <Screen header={<Txt v="title">Account added</Txt>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;
  const st = accountStyle(a.type);
  const isDefault = settings.defaultAccountId === a.id;
  return (
    <Screen header={<Txt v="title">Account added</Txt>}>
      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
        <View>
          <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: st.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={28} color={st.color} /></View>
          <View style={{ position: 'absolute', right: -6, top: -6, width: 24, height: 24, borderRadius: 12, backgroundColor: t.income, borderWidth: 3, borderColor: t.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={13} color="#fff" /></View>
        </View>
        <Txt v="title" style={{ marginTop: 8 }}>{a.name}</Txt>
        <Txt v="caption" color="muted">{a.type}</Txt>
        <Amt value={a.opening} v="display" style={{ marginTop: 10 }} />
        <Txt v="caption" color="muted">Opening balance</Txt>
      </Card>
      <Txt v="h" style={{ marginTop: 10 }}>Account details</Txt>
      <Card style={{ paddingVertical: 2 }}>
        <Row label="Name"><Txt v="semi">{a.name}</Txt></Row>
        <Row label="Type"><Txt v="semi">{a.type}</Txt></Row>
        <Row label="Current balance"><Amt value={balanceOf(a, txns, ledger)} /></Row>
        <Row label="Default for new transactions"><Txt v="semi">{isDefault ? 'Yes' : 'No'}</Txt></Row>
      </Card>
      <Txt v="caption" color="muted" style={{ marginTop: 4 }}>{isDefault ? 'New transactions will start with this account selected. You can change this in Settings.' : 'You can make this the default account later in Settings.'}</Txt>
      <View style={{ marginTop: 10 }}><Button label="Done" onPress={() => router.replace('/accounts')} /></View>
    </Screen>
  );
}
