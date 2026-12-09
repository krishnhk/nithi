import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { balanceOf } from '../../src/domain/calc';
import type { Txn } from '../../src/domain/types';
import { accountStyle } from '../../src/domain/accounts';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';
import { PeriodStepper } from '../../src/ui/PeriodStepper';
import { inr } from '../../src/ui/format';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Balance at the end of each of the last 30 days: a stepped line (the balance holds until something changes), with faint guides and the dates at each end. */
function Trend({ values, color }: { values: number[]; color: string }) {
  const t = useTheme(), [w, setW] = useState(0), H = 96, PAD = 8, n = values.length;
  const lo = Math.min(...values), hi = Math.max(...values), pad = (hi - lo) * 0.18 || Math.max(1, Math.abs(hi) * 0.1), top = hi + pad, bot = lo - pad;
  const x = (i: number) => PAD + (i / (n - 1)) * Math.max(0, w - PAD * 2), y = (v: number) => 6 + (1 - (v - bot) / (top - bot)) * (H - 12);
  let line = `M${x(0)},${y(values[0])}`;
  for (let i = 1; i < n; i++) line += ` L${x(i)},${y(values[i - 1])} L${x(i)},${y(values[i])}`; // hold the old balance, then step to the new one
  const area = `${line} L${x(n - 1)},${H} L${x(0)},${H} Z`;
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
        {w > 0 && (
          <Svg width={w} height={H}>
            <Defs><LinearGradient id="trend" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity={0.3} /><Stop offset="1" stopColor={color} stopOpacity={0} /></LinearGradient></Defs>
            {[0.25, 0.5, 0.75].map(f => <Line key={f} x1={0} x2={w} y1={H * f} y2={H * f} stroke={t.line} strokeWidth={1} strokeDasharray="3 5" />)}
            <Path d={area} fill="url(#trend)" /><Path d={line} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
            <Circle cx={x(n - 1)} cy={y(values[n - 1])} r={4.5} fill={color} stroke={t.surface} strokeWidth={2} />
          </Svg>
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Txt v="caption" color="muted" style={{ fontSize: 11 }}>30 days ago</Txt><Txt v="caption" color="muted" style={{ fontSize: 11 }}>Today</Txt></View>
    </View>
  );
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (n: number) => (n >= 1e7 ? `${+(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `${+(n / 1e5).toFixed(1)}L` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : String(Math.round(n)));

/** Money in and money out for each month of one year, as two smooth lines. Tap a month to read it. */
function YearChart({ income, expense, last, sel, onSel }: { income: number[]; expense: number[]; last: number; sel: number; onSel: (m: number) => void }) {
  const t = useTheme(), [w, setW] = useState(0), H = 150, L = 34, R = 10, T = 10, B = 8;
  const max = Math.max(1, ...income.slice(0, last + 1), ...expense.slice(0, last + 1)) * 1.12;
  const x = (m: number) => L + (m + 0.5) * ((w - L - R) / 12), y = (v: number) => T + (1 - v / max) * (H - T - B);
  const curve = (v: number[]) => { let d = `M${x(0)},${y(v[0])}`; for (let m = 1; m <= last; m++) { const mx = (x(m - 1) + x(m)) / 2; d += ` C${mx},${y(v[m - 1])} ${mx},${y(v[m])} ${x(m)},${y(v[m])}`; } return d; };
  const lines = [{ k: 'Income', v: income, c: t.income }, { k: 'Spent', v: expense, c: t.expense }];
  return (
    <View style={{ gap: 6 }}>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
        {w > 0 && (
          <Svg width={w} height={H}>
            {[0, 0.5, 1].map(f => <Line key={f} x1={L} x2={w - R} y1={T + (1 - f) * (H - T - B)} y2={T + (1 - f) * (H - T - B)} stroke={t.line} strokeWidth={1} strokeDasharray={f ? '3 5' : undefined} />)}
            {[0.5, 1].map(f => <SvgText key={f} x={0} y={T + (1 - f) * (H - T - B) + 4} fontSize={10} fontFamily={t.font.body} fill={t.muted}>{short(max * f)}</SvgText>)}
            <Line x1={x(sel)} x2={x(sel)} y1={T} y2={H - B} stroke={t.muted} strokeOpacity={0.45} strokeWidth={1} />
            {lines.map(l => <Path key={l.k} d={curve(l.v)} fill="none" stroke={l.c} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />)}
            {lines.map(l => sel <= last && <Circle key={l.k} cx={x(sel)} cy={y(l.v[sel])} r={4.5} fill={l.c} stroke={t.surface} strokeWidth={2} />)}
          </Svg>
        )}
        {w > 0 && <View style={{ position: 'absolute', left: L, right: R, top: 0, bottom: 0, flexDirection: 'row' }}>{MON.map((m, i) => <Pressable key={m} onPress={() => onSel(i)} accessibilityLabel={m} style={{ flex: 1 }} />)}</View>}
      </View>
      <View style={{ flexDirection: 'row', paddingLeft: L, paddingRight: R }}>
        {MON.map((m, i) => <View key={m} style={{ flex: 1, alignItems: 'center' }}><Txt v="caption" color={i === sel ? 'text' : 'muted'} style={{ fontSize: 9.5, width: 28, textAlign: 'center' }}>{m}</Txt></View>)}
      </View>
    </View>
  );
}

export default function AccountDetail() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, ledger, settings } = useStore(); const a = accounts.find(x => x.id === id);
  const [year, setYear] = useState(+TODAY.slice(0, 4)), [picked, setPicked] = useState<number | null>(null);
  const trend = useMemo(() => {
    if (!a) return [0, 0];
    return Array.from({ length: 30 }, (_, i) => { const d = new Date(TODAY + 'T00:00:00'); d.setDate(d.getDate() - (29 - i)); const day = iso(d); return balanceOf(a, txns.filter(x => x.date <= day), ledger.filter(x => x.date <= day)); });
  }, [a, txns, ledger]);
  if (!a) return <Screen header={<Txt v="title">Account</Txt>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;

  const bal = balanceOf(a, txns, ledger), change = bal - trend[0];
  // Every movement of this account, loans and corrections included, so the figures add up to the balance.
  const own = txns.filter(x => x.accountId === a.id);
  const thisYear = +TODAY.slice(0, 4), lastM = year === thisYear ? +TODAY.slice(5, 7) - 1 : year > thisYear ? -1 : 11;
  const byMonth = (type: Txn['type']) => Array.from({ length: 12 }, (_, m) => own.filter(x => x.type === type && x.date.startsWith(`${year}-${String(m + 1).padStart(2, '0')}`)).reduce((n, x) => n + x.amount, 0));
  const mIn = byMonth('income'), mOut = byMonth('expense'), sel = Math.min(picked ?? lastM, lastM);
  const sumOf = (l: Txn[], type: Txn['type']) => l.filter(x => x.type === type).reduce((n, x) => n + x.amount, 0);
  const inAll = sumOf(own, 'income'), outAll = sumOf(own, 'expense');
  const transfers = txns.filter(x => x.toAccountId === a.id).reduce((n, x) => n + x.amount, 0) - sumOf(own, 'transfer');
  const other = bal - (a.opening + inAll - outAll + transfers); // settle-ups recorded before they became transactions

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
      <Card style={{ paddingVertical: 14, paddingHorizontal: 14, gap: 10 }}><Txt v="semi">Balance, last 30 days</Txt><Trend values={trend} color={accountStyle(a.type).color} /></Card>

      <Card style={{ paddingVertical: 14, paddingHorizontal: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt v="semi">Income and spending</Txt>
          <PeriodStepper minWidth={44} label={String(year)} onPrev={() => { setYear(year - 1); setPicked(null); }} onNext={() => { setYear(year + 1); setPicked(null); }} nextDisabled={year >= +TODAY.slice(0, 4)} />
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {([['Income', t.income, mIn[sel]], ['Spent', t.expense, mOut[sel]]] as const).map(([k, c, v]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c }} /><Txt v="caption" color="muted">{k}</Txt><Txt v="semi" style={{ fontSize: 14 }}>{inr(v)}</Txt></View>
          ))}
          <Txt v="caption" color="muted" style={{ marginLeft: 'auto' }}>{MON[sel]}</Txt>
        </View>
        <YearChart income={mIn} expense={mOut} last={lastM} sel={sel} onSel={setPicked} />
      </Card>

      <>
        <Card style={{ paddingVertical: 4, paddingHorizontal: 16 }}>
          <Txt v="semi" style={{ paddingTop: 12 }}>How the balance adds up</Txt>
          {sumRow('Opening balance', a.opening)}
          {sumRow('Money in', inAll, false, false, inAll ? 'income' : undefined)}
          {sumRow('Money out', -outAll, false, false, outAll ? 'expense' : undefined)}
          {sumRow('Transfers', transfers, !other, false, transfers === 0 ? undefined : transfers > 0 ? 'income' : 'expense')}
          {other !== 0 && sumRow('Earlier settle-ups', other, true, false, other > 0 ? 'income' : 'expense')}
          <View style={{ height: 1, backgroundColor: t.line }} />
          {sumRow('Balance', bal, true, true)}
        </Card>
      </>
    </Screen>
  );
}
