import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { balanceOf } from '../../src/domain/calc';
import type { Txn } from '../../src/domain/types';
import { Screen } from '../../src/ui/Screen';
import { inr, signedInr } from '../../src/ui/format';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';
import { Poster, PosterSheet, usePosterColors } from '../../src/ui/Poster';
import { Popup } from '../../src/ui/Popup';
import { Button } from '../../src/ui/Button';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function AccountDetail() {
  const t = useTheme(); const pc = usePosterColors(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, ledger, settings, setAccountArchived } = useStore(); const [ask, setAsk] = useState(false); const a = accounts.find(x => x.id === id);
  const before = useMemo(() => { // the balance at the end of the day 29 days ago, to show how much it moved
    if (!a) return 0;
    const d = new Date(TODAY + 'T00:00:00'); d.setDate(d.getDate() - 29); const day = iso(d);
    return balanceOf(a, txns.filter(x => x.date <= day), ledger.filter(x => x.date <= day));
  }, [a, txns, ledger]);
  if (!a) return <Screen header={<Txt v="title">Account</Txt>}><Txt v="caption" color="muted">This account could not be found.</Txt></Screen>;

  const bal = balanceOf(a, txns, ledger), change = bal - before;
  // Every movement of this account, loans and corrections included, so the figures add up to the balance.
  const own = txns.filter(x => x.accountId === a.id);
  const sumOf = (l: Txn[], type: Txn['type']) => l.filter(x => x.type === type).reduce((n, x) => n + x.amount, 0);
  const inAll = sumOf(own, 'income'), outAll = sumOf(own, 'expense');
  const transfers = txns.filter(x => x.toAccountId === a.id).reduce((n, x) => n + x.amount, 0) - sumOf(own, 'transfer');
  const other = bal - (a.opening + inAll - outAll + transfers); // settle-ups recorded before they became transactions

  // The top is a coloured poster in the account's own green; the content slides up over it as a rounded sheet.
  const ink = pc.ink, inkSoft = pc.soft;
  const chg = change > 0 ? '#CFF7E5' : change < 0 ? '#FFD9CC' : inkSoft;
  const steps: { k: string; v: number; dot: string; tone?: 'income' | 'expense'; strong?: boolean }[] = [
    { k: 'Opening balance', v: a.opening, dot: t.muted },
    { k: 'Money in', v: inAll, dot: t.income, tone: inAll ? 'income' : undefined },
    { k: 'Money out', v: -outAll, dot: t.expense, tone: outAll ? 'expense' : undefined },
    { k: 'Transfers', v: transfers, dot: t.brand, tone: transfers === 0 ? undefined : transfers > 0 ? 'income' : 'expense' },
    ...(other !== 0 ? [{ k: 'Earlier settle-ups', v: other, dot: t.muted, tone: (other > 0 ? 'income' : 'expense') as 'income' | 'expense' }] : []),
    { k: 'Balance', v: bal, dot: t.text, strong: true },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Poster header={
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/accounts'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back" style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: pc.chip, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chevron-left" size={20} color={pc.ink} />
        </Pressable>}>
        <View style={{ gap: 4 }}>
          <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8, color: ink }} numberOfLines={1}>{a.name}</Txt>
          <Txt v="label" style={{ color: inkSoft }}>{a.institution ? `${a.institution} · ` : ''}{a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <Txt v="display" style={{ fontSize: 44, letterSpacing: -1.6, color: ink, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>{inr(bal)}</Txt>
            <Pressable onPress={() => router.push({ pathname: '/account/edit', params: { id: a.id } })} hitSlop={14} accessibilityRole="button" accessibilityLabel="Edit account" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, opacity: pressed ? 0.5 : 1 })}>
              <Icon name="edit-2" size={14} color={ink} /><Txt v="label" style={{ fontFamily: t.font.semi, color: ink }}>Edit</Txt>
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Txt v="label" style={{ color: chg }}>{change !== 0 ? signedInr(change) : inr(0)}</Txt>
            <Txt v="caption" style={{ color: inkSoft }}>in the last 30 days</Txt>
          </View>
        </View>
      </Poster>
      <PosterSheet>
          <Card style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
            <Txt v="semi">How the balance adds up</Txt>
            <Txt v="caption" color="muted" style={{ fontSize: 12, marginBottom: 6 }}>Since the opening balance</Txt>
            {steps.map((r, i) => (
              <View key={r.k} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 46, paddingLeft: 24 }}>
                <View style={{ position: 'absolute', left: 5, width: 1.5, backgroundColor: t.line, top: i === 0 ? '50%' : 0, bottom: i === steps.length - 1 ? '50%' : 0 }} />
                <View style={{ position: 'absolute', left: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: r.dot }} />
                <Txt v={r.strong ? 'semi' : 'body'} color={r.strong ? 'text' : 'muted'} style={{ flex: 1 }}>{r.k}</Txt>
                <Amt value={r.v} sign={!!r.tone} v={r.strong ? 'h' : 'semi'} color={r.tone ?? 'text'} />
              </View>
            ))}
          </Card>
        <View style={{ marginTop: 'auto', alignItems: 'center' }}>
        {!a.archived && accounts.filter(x => !x.archived).length <= 1
          ? <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingVertical: 14, }}>Keep at least one active account.</Txt>
          : (
            <Pressable onPress={() => setAsk(true)} hitSlop={10} accessibilityRole="button" accessibilityLabel={a.archived ? 'Restore account' : 'Archive account'} style={{ alignSelf: 'center', paddingVertical: 14 }}>
              <Txt v="semi" color={a.archived ? 'accent' : 'muted'}>{a.archived ? 'Restore account' : 'Archive account'}</Txt>
            </Pressable>
          )}
        </View>
        <Popup visible={ask} onClose={() => setAsk(false)} title={a.archived ? `Restore ${a.name}?` : `Archive ${a.name}?`}>
          <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 16 }}>{a.archived ? 'It returns to your balance and the account pickers, with all its transactions.' : 'It leaves your balance and the account pickers. Its transactions stay, and you can restore it any time from the Archived list.'}</Txt>
          <View style={{ flexDirection: 'row', gap: 10, paddingBottom: 8 }}>
            <View style={{ flex: 1 }}><Button label="Cancel" variant="secondary" onPress={() => setAsk(false)} /></View>
            <View style={{ flex: 1 }}><Button label={a.archived ? 'Restore' : 'Archive'} onPress={() => { setAsk(false); setAccountArchived(a.id, !a.archived); if (!a.archived) router.back(); }} /></View>
          </View>
        </Popup>
      </PosterSheet>
    </View>
  );
}
