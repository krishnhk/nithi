import type { ComponentRef, Ref } from 'react';
import { Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { fdate } from '../domain/dates';
import { RemindItem, Tone, upiLink } from '../lib/remind';
import { inr } from './format';

const BG = '#0F1A17', MINT = '#8FD4B4', PANEL = '#1B2825', WHITE = '#FFFFFF', DIM = '#FFFFFF8C';

/** The reminder as a dark timeline picture to share: items on a fading rail, total, UPI ID and a QR. Captured with captureRef. */
export type CardRef = ComponentRef<typeof View>;
export function RemindCard({ cardRef, name, balance, items, upi, days }: { cardRef: Ref<CardRef>; name: string; balance: number; items: RemindItem[]; tone: Tone; upi?: string; days?: number }) {
  const id = upi?.trim(), shown = items.slice(0, 6), more = items.length - shown.length, listed = items.reduce((s, i) => s + i.amount, 0), adj = listed - balance;
  return (
    <View ref={cardRef} collapsable={false} style={{ width: 340, backgroundColor: BG, borderRadius: 24, overflow: 'hidden', padding: 22 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: MINT, fontSize: 20, fontWeight: '700', letterSpacing: -0.5 }}>nithi</Text>
        <Text style={{ color: DIM, fontSize: 12 }}>{name}{days && days > 0 ? ` · ${days} day${days === 1 ? '' : 's'}` : ''}</Text>
      </View>
      <Text style={{ color: MINT, fontSize: 44, fontWeight: '800', letterSpacing: -1.4, marginTop: 14, marginBottom: 16 }}>{inr(balance)}</Text>
      <View style={{ marginLeft: 6, paddingLeft: 20 }}>
        <Svg width={2} height="100%" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Defs><LinearGradient id="rail" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={MINT} /><Stop offset="1" stopColor="#2A3A34" /></LinearGradient></Defs>
          <Rect x={0} y={0} width={2} height="100%" fill="url(#rail)" />
        </Svg>
        {shown.map((i, k) => (
          <View key={k} style={{ paddingBottom: 14, opacity: 1 - k * 0.12 }}>
            <View style={{ position: 'absolute', left: -27, top: 3, width: 12, height: 12, borderRadius: 6, backgroundColor: MINT }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <View style={{ flex: 1 }}><Text style={{ color: WHITE, fontSize: 15, fontWeight: '700' }} numberOfLines={1}>{i.label}</Text><Text style={{ color: DIM, fontSize: 12 }}>{fdate(i.date).slice(0, 6)}</Text></View>
              <Text style={{ color: WHITE, fontSize: 15, fontWeight: '700' }}>{inr(i.amount)}</Text>
            </View>
          </View>
        ))}
        {more > 0 && <Text style={{ color: DIM, fontSize: 12, paddingBottom: 12 }}>and {more} more</Text>}
      </View>
      {id ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14, backgroundColor: PANEL, borderRadius: 16, padding: 14, marginTop: 6 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: MINT, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>UPI</Text>
            <Text style={{ color: WHITE, fontSize: 16, fontWeight: '700' }}>{id}</Text>
            <Text style={{ color: DIM, fontSize: 12, lineHeight: 16 }}>Scan to pay {inr(balance)}{items.length && adj !== 0 ? `. Adjusted ${adj > 0 ? '−' : '+'}${inr(Math.abs(adj))}` : ''}</Text>
          </View>
          <View style={{ backgroundColor: WHITE, padding: 7, borderRadius: 12 }}><QRCode value={upiLink(id, balance)} size={88} backgroundColor={WHITE} color="#111412" /></View>
        </View>
      ) : items.length && adj !== 0 ? <Text style={{ color: DIM, fontSize: 12 }}>Already adjusted {adj > 0 ? '−' : '+'}{inr(Math.abs(adj))}</Text> : null}
    </View>
  );
}
