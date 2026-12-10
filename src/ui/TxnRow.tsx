import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../store/useStore';
import { rootOf } from '../domain/categories';
import { useTheme } from '../theme/tokens';
import { fdateShort } from '../domain/dates';
import type { Txn } from '../domain/types';
import { Amt } from './Amt';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** One transaction line: category icon, title, meta, signed amount. */
export function TxnRow({ tx, last, from, meta: mode = 'category-date', card }: { tx: Txn; last?: boolean; from?: string; card?: boolean; meta?: 'category-date' | 'account-date' | 'category-account' }) {
  const t = useTheme(); const router = useRouter(); const { categories, accounts, people } = useStore();
  const transfer = tx.type === 'transfer', own = categories.find(x => x.id === tx.categoryId), c = own ? rootOf(categories, own) : undefined, label = tx.loanWith ? (people.find(x => x.id === tx.loanWith)?.name ?? 'Friend') : own?.name;
  const neutral = !!tx.loanWith, color = neutral ? t.muted : transfer ? t.accent : (c?.color ?? t.muted);
  const acct = accounts.find(a => a.id === tx.accountId)?.name;
  const meta = transfer ? `${accounts.find(a => a.id === tx.accountId)?.name} → ${accounts.find(a => a.id === tx.toAccountId)?.name}` : mode === 'account-date' ? `${acct} · ${fdateShort(tx.date)}` : mode === 'category-account' ? `${label} · ${acct}` : `${label} · ${fdateShort(tx.date)}`;
  const payer = tx.paidBy ? people.find(p => p.id === tx.paidBy)?.name : undefined;
  const meta2 = payer ? `${label} · Paid by ${payer}` : tx.myShare !== undefined && tx.myShare < tx.amount ? `${meta} · Split` : meta;
  const incoming = transfer && from ? tx.toAccountId === from : tx.type === 'income';
  const outgoing = tx.type === 'expense' || (transfer && from === tx.accountId);
  return (
    <Pressable onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: tx.id } })} accessibilityRole='button' accessibilityLabel={tx.title}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: card ? 12 : 14, borderBottomWidth: last || card ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1, ...(card ? { paddingLeft: 14, paddingRight: 16, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderLeftWidth: 4, borderLeftColor: outgoing ? t.expense : incoming ? t.income : t.muted, borderRadius: 14 } : null) })}>
      {card ? null : <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={(transfer ? 'repeat' : tx.loanWith ? 'users' : c?.icon ?? 'tag') as never} size={18} color={color} /></View>}
      <View style={{ flex: 1, gap: 2 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Txt v="h" numberOfLines={1} style={{ flexShrink: 1 }}>{tx.title}</Txt>{neutral ? <View style={{ backgroundColor: t.surface2, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 }}><Txt v="caption" color="muted" style={{ fontSize: 10.5, fontFamily: t.font.semi }}>{tx.settled ? 'Settled' : tx.type === 'expense' ? 'Lent' : 'Borrowed'}</Txt></View> : null}</View><Txt v="caption" color="muted" numberOfLines={1}>{meta2}</Txt></View>
      <Amt value={outgoing ? -tx.amount : tx.amount} sign={outgoing || incoming || tx.type === 'income'} v="h" color={neutral ? 'text' : outgoing ? 'expense' : incoming ? 'income' : 'text'} />
    </Pressable>
  );
}
