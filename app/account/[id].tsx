import { goBack } from '../../src/lib/nav';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { TODAY } from '../../src/domain/clock';
import { accountIsEmpty, balanceOf } from '../../src/domain/calc';
import type { Txn } from '../../src/domain/types';
import { Screen } from '../../src/ui/Screen';
import { currencySymbol, inr, signedInr } from '../../src/ui/format';
import { Txt } from '../../src/ui/Txt';
import { ScreenTitle } from '../../src/ui/ScreenTitle';
import { TxnRow } from '../../src/ui/TxnRow';
import { dayLabel } from '../../src/domain/dates';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';
import { Popup } from '../../src/ui/Popup';
import { Button } from '../../src/ui/Button';
import { ConfirmPopup } from '../../src/ui/ConfirmPopup';
import { Paged } from '../../src/ui/Paged';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function AccountDetail() {
  const t = useTheme(); const router = useRouter(); const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts, txns, ledger, settings, setAccountArchived, deleteAccount } = useStore(); const [ask, setAsk] = useState(false); const [del, setDel] = useState(false); const [tab, setTab] = useState<'overview' | 'txns'>('overview'); const a = accounts.find(x => x.id === id);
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

  const list = txns.filter(x => x.accountId === a.id || x.toAccountId === a.id).sort((p, r) => (r.date + r.time).localeCompare(p.date + p.time));
  const groups = (() => { const m = new Map<string, Txn[]>(); list.forEach(x => m.set(x.date, [...(m.get(x.date) ?? []), x])); return [...m.entries()]; })();
  const steps: { k: string; v: number; dot: string; tone?: 'income' | 'expense'; strong?: boolean }[] = [
    { k: 'Opening balance', v: a.opening, dot: t.muted },
    { k: 'Money in', v: inAll, dot: t.income, tone: inAll ? 'income' : undefined },
    { k: 'Money out', v: -outAll, dot: t.expense, tone: outAll ? 'expense' : undefined },
    { k: 'Transfers', v: transfers, dot: t.brand, tone: transfers === 0 ? undefined : transfers > 0 ? 'income' : 'expense' },
    ...(other !== 0 ? [{ k: 'Earlier settle-ups', v: other, dot: t.muted, tone: (other > 0 ? 'income' : 'expense') as 'income' | 'expense' }] : []),
    { k: 'Balance', v: bal, dot: t.text, strong: true },
  ];
  return (
    <Screen tabbar="more" header={
      <View>
        <ScreenTitle title={a.name} />
        <View style={{ alignItems: 'center', gap: 4, marginTop: 6 }}>
          <Txt v="label" color="muted">{a.institution ? `${a.institution} · ` : ''}{a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', maxWidth: '100%' }}>
            <Txt style={{ fontSize: 20, lineHeight: 54, color: t.text, marginRight: 4 }}>{currencySymbol()}</Txt>
            <Txt v="display" style={{ fontSize: 44, lineHeight: 54, letterSpacing: -1.4, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>{inr(bal).replace(currencySymbol(), '').trim()}</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Txt v="label" color={change > 0 ? 'income' : change < 0 ? 'expense' : 'muted'}>{change !== 0 ? signedInr(change) : inr(0)}</Txt>
            <Txt v="caption" color="muted">in the last 30 days</Txt>
          </View>
          <Pressable onPress={() => router.push({ pathname: '/account/edit', params: { id: a.id } })} hitSlop={8} accessibilityRole="button" accessibilityLabel="Edit account" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, borderWidth: 1, borderColor: t.accent, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 7, opacity: pressed ? 0.6 : 1 })}>
            <Icon name="edit-2" size={14} color={t.accent} /><Txt v="label" color="accent" style={{ fontFamily: t.font.semi }}>Edit account</Txt>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 14, borderBottomWidth: 1, borderBottomColor: t.line }}>
          {([['overview', 'Overview'], ['txns', 'Transactions']] as const).map(([k, label]) => (
            <Pressable key={k} onPress={() => setTab(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: tab === k ? t.accent : 'transparent', marginBottom: -1 }}>
              <Txt v="semi" color={tab === k ? 'accent' : 'muted'}>{label}</Txt>
            </Pressable>
          ))}
        </View>
      </View>}>
          {tab === 'overview' ? (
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
          ) : !list.length ? (
            <Txt v="caption" color="muted" style={{ textAlign: 'center', paddingTop: 24 }}>No transactions in this account yet.</Txt>
          ) : (
            <View style={{ gap: 4 }}>
              <Paged items={groups}>{shown => shown.map(([date, items], gi) => (
                <View key={date} style={{ marginTop: gi === 0 ? 4 : 18, gap: 8 }}>
                  <Txt v="body" style={{ fontFamily: t.font.bold, fontSize: 15, paddingHorizontal: 2 }}>{dayLabel(date, TODAY)}</Txt>
                  <Card style={{ paddingVertical: 0, paddingHorizontal: 14 }}>
                    {items.map((x, i) => <TxnRow key={x.id} tx={x} meta="category" last={i === items.length - 1} />)}
                  </Card>
                </View>
              ))}</Paged>
            </View>
          )}
        {(() => {
          const onlyActive = !a.archived && accounts.filter(x => !x.archived).length <= 1;
          const canDelete = accountIsEmpty(a.id, txns, ledger) && !onlyActive;
          const tone = a.archived ? t.accent : t.muted;
          const btn = (color: string, fill: string) => ({ pressed }: { pressed: boolean }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 14, backgroundColor: fill, borderWidth: 1, borderColor: color + '66', opacity: pressed ? 0.6 : 1 } as const);
          return (
            <View style={{ marginTop: 14, gap: 10 }}>
              {onlyActive ? <Txt v="caption" color="muted" style={{ textAlign: 'center' }}>Keep at least one active account.</Txt> : (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable onPress={() => setAsk(true)} accessibilityRole="button" accessibilityLabel={a.archived ? 'Restore account' : 'Archive account'} style={btn(tone, a.archived ? t.accent + '14' : 'transparent')}>
                    <Icon name={(a.archived ? 'rotate-ccw' : 'archive') as never} size={16} color={tone} />
                    <Txt v="label" style={{ fontFamily: t.font.semi, color: tone }}>{a.archived ? 'Restore' : 'Archive'}</Txt>
                  </Pressable>
                  {canDelete && (
                    <Pressable onPress={() => setDel(true)} accessibilityRole="button" accessibilityLabel="Delete account" style={btn(t.danger, t.danger + '12')}>
                      <Icon name="trash-2" size={16} color={t.danger} />
                      <Txt v="label" style={{ fontFamily: t.font.semi, color: t.danger }}>Delete</Txt>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          );
        })()}
        <ConfirmPopup visible={del} title={`Delete ${a.name}?`} detail="It has no transactions, so nothing else changes. This can't be undone." onCancel={() => setDel(false)} onConfirm={() => { setDel(false); goBack(router); deleteAccount(a.id); }} />
        <Popup visible={ask} onClose={() => setAsk(false)} title={a.archived ? `Restore ${a.name}?` : `Archive ${a.name}?`}>
          <Txt v="caption" color="muted" style={{ fontSize: 14, lineHeight: 20, marginTop: 4, marginBottom: 16 }}>{a.archived ? 'It returns to your balance and the account pickers, with all its transactions.' : 'It leaves your balance and the account pickers. Its transactions stay, and you can restore it any time from the Archived list.'}</Txt>
          <View style={{ flexDirection: 'row', gap: 10, paddingBottom: 8 }}>
            <View style={{ flex: 1 }}><Button label="Cancel" variant="secondary" onPress={() => setAsk(false)} /></View>
            <View style={{ flex: 1 }}><Button label={a.archived ? 'Restore' : 'Archive'} onPress={() => { setAsk(false); setAccountArchived(a.id, !a.archived); if (!a.archived) goBack(router); }} /></View>
          </View>
        </Popup>
    </Screen>
  );
}
