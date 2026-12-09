import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { accountStyle } from '../../src/domain/accounts';
import { balanceOf } from '../../src/domain/calc';
import { monthBounds, monthOf, mShort } from '../../src/domain/dates';
import type { Txn } from '../../src/domain/types';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Balance at the end of each of the last 30 days, drawn as a soft area line. */
function Trend({ values, color }: { values: number[]; color: string }) {
  const [w, setW] = useState(0), H = 46;
  const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${H - 5 - ((v - lo) / span) * (H - 12)}`);
  const line = 'M' + pts.join(' L'), area = `${line} L${w},${H} L0,${H} Z`;
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
      {w > 0 && (
        <Svg width={w} height={H}>
          <Defs><LinearGradient id="trend" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity={0.35} /><Stop offset="1" stopColor={color} stopOpacity={0} /></LinearGradient></Defs>
          <Path d={area} fill="url(#trend)" /><Path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        </Svg>
      )}
    </View>
  );
}

export default function AccountDetail() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, ledger, settings } = useStore(); const a = accounts.find(x => x.id === id);
  const trend = useMemo(() => {
    if (!a) return [0, 0];
    return Array.from({ length: 30 }, (_, i) => { const d = new Date(TODAY + 'T00:00:00'); d.setDate(d.getDate() - (29 - i)); const day = iso(d); return balanceOf(a, txns.filter(x => x.date <= day), ledger.filter(x => x.date <= day)); });
  }, [a, txns, ledger]);
  if (!a) return <Screen header={<Txt v="title">Account</Txt>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;

  const st = accountStyle(a.type), bal = balanceOf(a, txns, ledger), change = bal - trend[0];
  // Every movement of this account, loans and corrections included, so the figures add up to the balance.
  const own = txns.filter(x => x.accountId === a.id);
  const sumOf = (l: Txn[], type: Txn['type']) => l.filter(x => x.type === type).reduce((n, x) => n + x.amount, 0);
  const inAll = sumOf(own, 'income'), outAll = sumOf(own, 'expense');
  const transfers = txns.filter(x => x.toAccountId === a.id).reduce((n, x) => n + x.amount, 0) - sumOf(own, 'transfer');
  const other = bal - (a.opening + inAll - outAll + transfers); // settle-ups recorded before they became transactions

  const [m0, m1] = monthBounds(monthOf(TODAY));
  const thisMonth = own.filter(x => x.date >= m0 && x.date <= m1);
  const pick = (f: (x: Txn) => boolean, type: Txn['type']) => sumOf(thisMonth.filter(f), type);
  const moves = [
    { k: 'Income', v: pick(x => !x.loanWith, 'income'), col: t.income },
    { k: 'Spent', v: -pick(x => !x.loanWith, 'expense'), col: t.expense },
    { k: 'To friends', v: -pick(x => !!x.loanWith, 'expense'), col: t.muted },
    { k: 'From friends', v: pick(x => !!x.loanWith, 'income'), col: t.muted },
    { k: 'Transfers', v: txns.filter(x => x.date >= m0 && x.date <= m1 && x.toAccountId === a.id).reduce((n, x) => n + x.amount, 0) - sumOf(thisMonth, 'transfer'), col: t.accent },
  ].filter(r => r.v !== 0);
  const total = moves.reduce((n, r) => n + Math.abs(r.v), 0), netMonth = moves.reduce((n, r) => n + r.v, 0);

  const sumRow = (k: string, v: number, last?: boolean, strong?: boolean, tone?: 'income' | 'expense') => (
    <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line }}>
      <Txt v={strong ? 'semi' : 'body'} color={strong ? 'text' : 'muted'}>{k}</Txt><Amt value={v} sign={!!tone} v={strong ? 'h' : 'semi'} color={tone ?? 'text'} />
    </View>
  );

  return (
    <Screen header={
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Txt v="title" style={{ flex: 1, fontSize: 26, letterSpacing: -0.8 }} numberOfLines={1}>{a.name}</Txt>
        <Pressable onPress={() => router.push({ pathname: '/account/edit', params: { id: a.id } })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Edit account" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="edit-2" size={14} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Edit</Txt>
        </Pressable>
      </View>}>
      <View style={{ gap: 4, paddingTop: 6 }}>
        <Txt v="label" color="muted">{a.institution ? `${a.institution} · ` : ''}{a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
        <Amt value={bal} v="display" style={{ fontSize: 42, letterSpacing: -1.6 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Amt value={change} sign={change !== 0} v="label" color={change > 0 ? 'income' : change < 0 ? 'expense' : 'muted'} />
          <Txt v="caption" color="muted">in the last 30 days</Txt>
        </View>
      </View>
      <Trend values={trend} color={st.color} />

      <>
        <Card style={{ gap: 6, paddingVertical: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Txt v="semi">Where it went this month</Txt><Txt v="caption" color="muted">{mShort(monthOf(TODAY))}</Txt></View>
          {moves.length ? <>
            <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', backgroundColor: t.surface2, marginVertical: 8, gap: 2 }}>
              {moves.map(r => <View key={r.k} style={{ flex: Math.abs(r.v) / total, backgroundColor: r.col }} />)}
            </View>
            {moves.map((r, i) => (
              <View key={r.k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: r.col, marginRight: 10 }} /><Txt style={{ flex: 1 }}>{r.k}</Txt><Amt value={r.v} sign v="semi" color={r.v > 0 ? 'income' : 'expense'} />
              </View>
            ))}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: t.line, paddingTop: 10 }}><Txt v="semi">Net</Txt><Amt value={netMonth} sign v="h" color={netMonth >= 0 ? 'income' : 'expense'} /></View>
          </> : <Txt v="caption" color="muted" style={{ paddingVertical: 8 }}>Nothing has moved in this account this month.</Txt>}
        </Card>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
          <Txt v="semi" style={{ paddingTop: 12 }}>How the balance adds up</Txt>
          {sumRow('Opening balance', a.opening)}
          {sumRow('Money in', inAll, false, false, 'income')}
          {sumRow('Money out', -outAll, false, false, 'expense')}
          {sumRow('Transfers', transfers, !other, false, transfers === 0 ? undefined : transfers > 0 ? 'income' : 'expense')}
          {other !== 0 && sumRow('Earlier settle-ups', other, true, false, other > 0 ? 'income' : 'expense')}
          <View style={{ height: 1, backgroundColor: t.line }} />
          {sumRow('Balance', bal, true, true)}
        </Card>
      </>
    </Screen>
  );
}
