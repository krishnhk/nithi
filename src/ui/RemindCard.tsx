import type { ComponentRef, Ref } from 'react';
import { Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { fdate } from '../domain/dates';
import { RemindItem, Tone, upiLink } from '../lib/remind';
import { inr } from './format';

const INK = '#111412', MUTED = '#6B6E69', LINE = '#E3E1DA', W = 360;
export const REMIND_CARD_WIDTH = W;

/** The reminder as a phone-screen sized picture to share: curved green hero, a small QR on the seam, then the items. Captured with captureRef. */
export type CardRef = ComponentRef<typeof View>;
export function RemindCard({ cardRef, name, balance, items, upi }: { cardRef: Ref<CardRef>; name: string; balance: number; items: RemindItem[]; tone: Tone; upi?: string; days?: number }) {
  const id = upi?.trim(), shown = items.slice(0, 5), more = items.length - shown.length, listed = items.reduce((s, i) => s + i.amount, 0), adj = listed - balance;
  const row = { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: LINE } as const;
  return (
    <View ref={cardRef} collapsable={false} style={{ width: W, backgroundColor: '#FFFFFF', overflow: 'hidden', paddingHorizontal: 26, paddingTop: 30, paddingBottom: 84 }}>
      <Svg width={W} height={330} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs><LinearGradient id="hero" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#0E5A4B" /><Stop offset="1" stopColor="#2F9C7F" /></LinearGradient></Defs>
        <Path d="M0 0H360V250Q180 330 0 250Z" fill="url(#hero)" />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '700', letterSpacing: -0.5 }}>nithi</Text>
        <Text style={{ color: '#FFFFFFD9', fontSize: 13 }}>Payment reminder</Text>
      </View>
      <View style={{ alignItems: 'center', marginTop: 22 }}>
        <Text style={{ color: '#FFFFFFD9', fontSize: 14 }}>Please pay</Text>
        <Text style={{ color: '#FFFFFF', fontSize: 50, fontWeight: '800', letterSpacing: -2, lineHeight: 58 }}>{inr(balance)}</Text>
        <Text style={{ color: '#FFFFFFCC', fontSize: 13 }}>{items.length} item{items.length === 1 ? '' : 's'}</Text>
      </View>
      {id ? (
        <View style={{ alignItems: 'center', marginTop: 22 }}>
          <View style={{ backgroundColor: '#FFFFFF', padding: 9, borderRadius: 14, elevation: 6, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }}><QRCode value={upiLink(id, balance)} size={118} backgroundColor="#FFFFFF" color={INK} /></View>
          <Text style={{ color: INK, fontSize: 17, fontWeight: '700', marginTop: 12 }} numberOfLines={1}>{id}</Text>
          <Text style={{ color: MUTED, fontSize: 12.5 }}>Scan to pay {inr(balance)}</Text>
        </View>
      ) : null}
      <View style={{ marginTop: 26 }}>
        {shown.map((i, k) => (
          <View key={k} style={{ ...row, borderTopWidth: 1 }}>
            <View style={{ flex: 1 }}><Text style={{ color: INK, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>{i.label}</Text><Text style={{ color: MUTED, fontSize: 12 }}>{fdate(i.date).slice(0, 6)}{i.of ? ` · ${inr(i.of - i.amount)} of ${inr(i.of)} received` : ''}</Text></View>
            <Text style={{ color: INK, fontSize: 15, fontWeight: '700' }}>{inr(i.amount)}</Text>
          </View>
        ))}
        {more > 0 && <View style={row}><Text style={{ color: MUTED, fontSize: 13 }}>and {more} more</Text></View>}
        {items.length > 0 && adj !== 0 && <View style={row}><Text style={{ color: MUTED, fontSize: 13 }}>Already adjusted</Text><Text style={{ color: MUTED, fontSize: 13 }}>{adj > 0 ? '−' : '+'}{inr(Math.abs(adj))}</Text></View>}
      </View>
    </View>
  );
}
