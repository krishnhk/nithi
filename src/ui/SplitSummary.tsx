import { View } from 'react-native';
import { useTheme } from '../theme/tokens';
import type { LedgerEntry, Person, Txn } from '../domain/types';
import { Avatar } from './Avatar';
import { Card } from './Card';
import { Icon } from './Icon';
import { Txt } from './Txt';
import { inr } from './format';

/** Read-only breakdown of a split expense, shown when editing one: your share and what each person owes. */
export function SplitSummary({ shared, people, ledger }: { shared: Pick<Txn, 'id' | 'myShare' | 'paidBy'>; people: Person[]; ledger: LedgerEntry[] }) {
  const t = useTheme();
  const nameOf = (id?: string) => people.find(p => p.id === id)?.name ?? 'Person', mine = shared.myShare ?? 0, payer = shared.paidBy;
  const rows = [{ k: 'You', v: mine, note: payer ? `you owe ${nameOf(payer)}` : 'your share' }, ...(payer ? [] : ledger.filter(e => e.txId === shared.id).map(e => ({ k: nameOf(e.personId), v: e.amount, note: 'owes you' })))];
  return (
    <>
    <Card style={{ paddingVertical: 12, paddingHorizontal: 16, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="users" size={18} color={t.muted} /><Txt v="h">Split with people</Txt></View>
        <Txt v="caption" color="muted">Paid by {payer ? nameOf(payer) : 'you'}</Txt>
      </View>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 50 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Avatar name={r.k} size={30} /><View><Txt v="semi">{r.k}</Txt><Txt v="caption" color="muted" style={{ fontSize: 12 }}>{r.note}</Txt></View></View>
          <Txt v="semi">{inr(r.v)}</Txt>
        </View>
      ))}
    </Card>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, marginTop: -4 }}>
      <Icon name="mc:information" size={16} color={t.muted} />
      <Txt v="caption" color="muted" style={{ flex: 1, fontSize: 12 }}>Delete and add again to change it.</Txt>
    </View>
    </>
  );
}
