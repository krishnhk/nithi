import { Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useStore } from '../../src/store/useStore';
import { useTheme } from '../../src/theme/tokens';
import { ACC_TYPES, accountStyle } from '../../src/domain/accounts';
import { balanceOf, totalBalance } from '../../src/domain/calc';
import { ledgerTotals } from '../../src/domain/people';
import type { Account } from '../../src/domain/types';
import { Screen } from '../../src/ui/Screen';
import { Txt } from '../../src/ui/Txt';
import { Amt } from '../../src/ui/Amt';
import { Icon } from '../../src/ui/Icon';
import { Card } from '../../src/ui/Card';
import { Button } from '../../src/ui/Button';
import { inr } from '../../src/ui/format';

function AccountRow({ a, last }: { a: Account; last: boolean }) {
  const t = useTheme(); const router = useRouter(); const { txns, ledger, settings } = useStore(); const st = accountStyle(a.type);
  return (
    <Pressable onPress={() => router.push({ pathname: '/account/[id]', params: { id: a.id } })} accessibilityRole='button' accessibilityLabel={a.name} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: st.color + '26', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={19} color={st.color} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="h" numberOfLines={1}>{a.name}</Txt>
        <Txt v="caption" color="muted" numberOfLines={1}>{a.institution || a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
      </View>
      <Amt value={balanceOf(a, txns, ledger)} v="h" />
    </Pressable>
  );
}

/** A solid colour mixed towards a target (black to darken, white to lighten), so cards stay opaque. */
const mix = (hex: string, to: number, k: number) => `#${[1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('')}`;
/** One colour for every account: the brand green in four steps, deepest at the top of the stack, so neighbouring cards still read as separate. */
const GREENS = ['#0E5A4B', '#17705E', '#238571', '#329A85'];
/** The light theme flips it: pale green tints with dark green text. */
const GREENS_LIGHT = ['#9CCBBE', '#B3D8CD', '#C8E3DA', '#DCEEE8'];

/** One account as a coloured card. Cards overlap in a stack, so each shows its top strip and the last one shows in full. */
function AccountCard({ a, i }: { a: Account; i: number }) {
  const router = useRouter(); const { txns, ledger, settings } = useStore(); const t = useTheme(), st = accountStyle(a.type), gid = `ac-${a.id}`, light = !t.dark, base = (light ? GREENS_LIGHT : GREENS)[i % GREENS.length], ink = light ? '#0B2F27' : '#FFFFFF', inkSoft = light ? 'rgba(11,47,39,0.7)' : 'rgba(255,255,255,0.78)';
  return (
    <Pressable onPress={() => router.push({ pathname: '/account/[id]', params: { id: a.id } })} accessibilityRole="button" accessibilityLabel={a.name}
      style={({ pressed }) => ({ height: 84, marginTop: i ? -24 : 0, zIndex: i, borderRadius: 22, backgroundColor: base, opacity: pressed ? 0.85 : 1, shadowColor: '#000', shadowOffset: { width: 0, height: -3 }, shadowOpacity: i ? (light ? 0.14 : 0.35) : 0, shadowRadius: 6, elevation: i ? 3 : 0 })}>
      <View style={{ flex: 1, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: light ? 'rgba(14,90,75,0.12)' : 'rgba(255,255,255,0.14)', borderTopColor: light ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.5)' }}>
      <Svg style={{ position: 'absolute' }} width="100%" height="100%">
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="0.6" y2="1"><Stop offset="0" stopColor={mix(base, 255, 0.1)} /><Stop offset="1" stopColor={base} /></LinearGradient>
          <LinearGradient id={`${gid}-s`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={light ? 0.35 : 0.22} /><Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0} /></LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${gid})`} />
        <Rect width="100%" height="100%" fill={`url(#${gid}-s)`} />
      </Svg>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: light ? 'rgba(14,90,75,0.14)' : 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}><Icon name={st.icon as never} size={18} color={light ? '#0E5A4B' : '#FFFFFF'} /></View>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt v="h" numberOfLines={1} style={{ color: ink }}>{a.name}</Txt>
          <Txt v="caption" numberOfLines={1} style={{ color: inkSoft }}>{a.institution || a.type}{settings.defaultAccountId === a.id ? ' · Default' : ''}</Txt>
        </View>
        <Amt value={balanceOf(a, txns, ledger)} v="h" style={{ color: ink }} />
      </View>
      </View>
    </Pressable>
  );
}

export default function Accounts() {
  const t = useTheme(); const router = useRouter(); const { accounts, txns, ledger, people } = useStore(); const tot = ledgerTotals(ledger, people);
  const active = accounts.filter(a => !a.archived), archived = accounts.filter(a => a.archived);
  const header = <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8 }}>Accounts</Txt>;
  if (!active.length) {
    return (
      <Screen rule header={header}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10, paddingBottom: 60, paddingHorizontal: 20 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: t.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={'mc:bank' as never} size={30} color={t.muted} /></View>
          <Txt v="title" style={{ fontSize: 19 }}>No accounts yet</Txt>
          <Txt v="caption" color="muted" style={{ textAlign: 'center', fontSize: 14 }}>Add the bank accounts, cash and wallets you use. Balances start from the opening amount you enter.</Txt>
          <View style={{ alignSelf: 'stretch', marginTop: 10 }}><Button label="Add account" onPress={() => router.push('/account/new')} /></View>
        </View>
      </Screen>
    );
  }
  const ordered = ACC_TYPES.flatMap(type => active.filter(a => a.type === type));
  return (
    <Screen rule header={header}>
      <View style={{ gap: 2, paddingTop: 4 }}>
        <Txt v="label" color="muted">Combined balance</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Amt value={totalBalance(accounts, txns, ledger)} v="display" style={{ fontSize: 38, lineHeight: 44, letterSpacing: -1.4 }} />
          <Pressable onPress={() => router.push('/account/new')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Add account" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.6 : 1 })}>
            <Icon name="plus" size={15} color={t.accent} /><Txt v="semi" color="accent" style={{ fontSize: 14 }}>Add account</Txt>
          </Pressable>
        </View>
        <Txt v="caption" color="muted">Across {active.length} account{active.length === 1 ? '' : 's'}</Txt>
      </View>

      <View style={{ marginTop: 4 }}>{ordered.map((a, i) => <AccountCard key={a.id} a={a} i={i} />)}</View>

      <Pressable onPress={() => router.push('/people')} accessibilityRole="button" accessibilityLabel="Shared with friends"
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.surface, borderColor: t.line, borderWidth: 1, borderRadius: t.r, paddingVertical: 12, paddingHorizontal: 14, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="users" size={19} color={t.accent} /></View>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt v="semi">Shared with friends</Txt>
          {tot.owed || tot.owe ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {tot.owed > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.accent }} /><Txt v="caption" color="muted">Owed <Txt v="caption" color="accent" style={{ fontFamily: t.font.semi }}>{inr(tot.owed)}</Txt></Txt></View>}
              {tot.owe > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.warn }} /><Txt v="caption" color="muted">You owe <Txt v="caption" color="warn" style={{ fontFamily: t.font.semi }}>{inr(tot.owe)}</Txt></Txt></View>}
            </View>
          ) : <Txt v="caption" color="muted">All square. Split an expense to start.</Txt>}
        </View>
        <Icon name="chevron-right" size={18} color={t.muted} />
      </Pressable>

      {archived.length > 0 && (
        <>
          <Txt v="h" style={{ marginTop: 6 }}>Archived</Txt>
          <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
            {archived.map((a, i) => <AccountRow key={a.id} a={a} last={i === archived.length - 1} />)}
          </Card>
        </>
      )}
    </Screen>
  );
}
