import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useStore } from '../store/useStore';
import { rootOf } from '../domain/categories';
import { useTheme } from '../theme/tokens';
import { fdateShort } from '../domain/dates';
import type { Txn } from '../domain/types';
import Svg, { Line } from 'react-native-svg';
import { Amt } from './Amt';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** One transaction line: category icon, title, meta, signed amount. */
export function TxnRow({ tx, last, from, meta: mode = 'category-date', receipt, hideTag }: { tx: Txn; last?: boolean; from?: string; receipt?: boolean; /** A tag not worth repeating, because the list is already about it. */ hideTag?: string; meta?: 'category-date' | 'account-date' | 'category-account' | 'category' }) {
  const t = useTheme(); const router = useRouter(); const { categories, accounts, people } = useStore();
  const transfer = tx.type === 'transfer', own = categories.find(x => x.id === tx.categoryId), c = own ? rootOf(categories, own) : undefined, label = tx.loanWith ? (people.find(x => x.id === tx.loanWith)?.name ?? 'Person') : own?.name;
  const neutral = !!tx.loanWith, color = neutral ? t.muted : transfer ? t.accent : (c?.color ?? t.muted);
  const acct = accounts.find(a => a.id === tx.accountId)?.name;
  const meta = transfer ? `${accounts.find(a => a.id === tx.accountId)?.name} → ${accounts.find(a => a.id === tx.toAccountId)?.name}` : mode === 'account-date' ? `${acct} · ${fdateShort(tx.date)}` : mode === 'category' ? `${label}` : mode === 'category-account' ? `${label} · ${acct}` : `${label} · ${fdateShort(tx.date)}`;
  const payer = tx.paidBy ? people.find(p => p.id === tx.paidBy)?.name : undefined;
  // 'category' mode (day lists): icon tile, the note, then category · subcategory (and split / who paid, tags), amount on the right.
  const byCat = mode === 'category', heading = tx.title;
  const split = tx.myShare !== undefined && tx.myShare < tx.amount;
  const meta1 = byCat ? [transfer ? meta : tx.loanWith ? `${label} · ${tx.settled ? 'Settled' : tx.type === 'expense' ? 'Lent' : 'Borrowed'}` : own && c && own.id !== c.id ? `${c.name} · ${own.name}` : own?.name ?? '', payer ? `Paid by ${payer}` : ''].filter(Boolean).join(' · ') : payer ? `${label} · Paid by ${payer}` : split ? `${meta} · Split` : meta;
  // Loans: a small badge on the corner of the icon. Tags: small chips at the end of the meta line.
  const status = tx.loanWith ? (tx.settled ? 'Settled' : tx.type === 'expense' ? 'Lent' : 'Borrowed') : null;
  const statusIcon = status === 'Lent' ? 'arrow-up-right' : status === 'Borrowed' ? 'arrow-down-left' : 'check';
  const corner = status ? <View accessibilityLabel={status} style={{ position: 'absolute', right: -4, bottom: -4, width: 18, height: 18, borderRadius: 9, backgroundColor: t.surface2, borderWidth: 2, borderColor: t.surface, alignItems: 'center', justifyContent: 'center' }}><Icon name={statusIcon as never} size={10} color={t.text} /></View> : null;
  const others = (tx.tags ?? []).filter(g => g !== hideTag), shown = others.slice(0, 2), more = others.length - shown.length;
  const metaText = meta1 ? <Txt v="caption" color="muted" numberOfLines={1} style={{ flexShrink: 1 }}>{meta1}</Txt> : null;
  const splitChip = byCat && split ? <View key="split" accessibilityLabel="Split" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 20, flexShrink: 0 }}><Icon name="mc:account-multiple" size={16} color={t.muted} /></View> : null;
  const metaLine = shown.length || splitChip ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 20 }} accessibilityLabel={`${meta1}${splitChip ? '. Split' : ''}${tx.tags?.length ? `. Tags: ${tx.tags.join(', ')}` : ''}`}>{metaText}{splitChip}{shown.map(g => <View key={g} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 8, paddingHorizontal: 6, height: 20, backgroundColor: t.accent + '1F', flexShrink: 0 }}><Txt numberOfLines={1} style={{ fontSize: 11, fontFamily: t.font.bold, color: t.accent }}>{g}</Txt></View>)}{more > 0 ? <Txt v="caption" color="muted" style={{ fontSize: 11 }}>+{more}</Txt> : null}</View> : metaText ? <View style={{ height: 20, justifyContent: 'center' }}>{metaText}</View> : null;
  const incoming = transfer && from ? tx.toAccountId === from : tx.type === 'income';
  const outgoing = tx.type === 'expense' || (transfer && from === tx.accountId);
  const amount = <Amt value={outgoing ? -tx.amount : tx.amount} sign={outgoing || incoming || tx.type === 'income'} v="h" color={neutral ? 'text' : outgoing ? 'expense' : incoming ? 'income' : 'text'} />;
  // Day lists: a calm amount, semi-bold, so it reads clearly.
  const amountCalm = <Amt value={split && mode !== 'account-date' ? (tx.myShare ?? tx.amount) : tx.amount} v="h" color={neutral ? 'text' : outgoing ? 'expense' : incoming ? 'income' : 'text'} style={{ fontFamily: t.font.semi }} />;
  const repeatMark = tx.repeatId ? <View accessibilityLabel="Repeats" style={{ marginLeft: 6 }}><Icon name="repeat" size={12} color={t.muted} /></View> : null;
  const badge = status ? <Txt v="caption" color="muted" style={{ fontSize: 11, fontFamily: t.font.semi }}>{status}</Txt> : null;
  if (receipt) {
    return (
      <Pressable onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: tx.id } })} accessibilityRole='button' accessibilityLabel={tx.title} style={({ pressed }) => ({ paddingVertical: 9, gap: 2, opacity: pressed ? 0.6 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt v="h" numberOfLines={1} style={{ flexShrink: 1 }}>{tx.title}</Txt>{badge}
          <View style={{ flex: 1, height: 10, justifyContent: 'center' }}><Svg width="100%" height={4}><Line x1={1} y1={2} x2="100%" y2={2} stroke={t.muted + '66'} strokeWidth={2} strokeDasharray="0.1 5" strokeLinecap="round" /></Svg></View>
          {amount}
        </View>
        {metaLine}
      </Pressable>
    );
  }
  return (
    <Pressable onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: tx.id } })} accessibilityRole='button' accessibilityLabel={tx.title}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
        <View><View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={(transfer ? 'repeat' : tx.loanWith ? 'users' : c?.icon ?? 'tag') as never} size={14} color={color} /></View>{corner}</View>
      <View style={{ flex: 1, gap: 2 }}><View style={{ flexDirection: 'row', alignItems: 'center' }}><Txt v="h" numberOfLines={1} style={{ flexShrink: 1 }}>{heading}</Txt>{repeatMark}</View>{metaLine}</View>
      <View style={{ alignItems: 'flex-end', gap: 1 }}>{amountCalm}{!transfer && acct ? <Txt v="caption" color="muted" numberOfLines={1} style={{ fontSize: 11 }}>{acct}</Txt> : null}</View>
    </Pressable>
  );
}
