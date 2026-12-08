import type { ComponentRef, Ref } from 'react';
import { Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { fdate } from '../domain/dates';
import { RemindItem, Tone, upiLink } from '../lib/remind';
import { inr } from './format';

const INK = '#111412', MUTED = '#6B6E69', LINE = '#E3E1DA', GREEN = '#0E5A4B', RED = '#B3402A';

/** The reminder as an invoice-style picture to share: always light so it reads well in any chat. Captured with captureRef. */
export type CardRef = ComponentRef<typeof View>;
export function RemindCard({ cardRef, name, balance, items, upi, days }: { cardRef: Ref<CardRef>; name: string; balance: number; items: RemindItem[]; tone: Tone; upi?: string; days?: number }) {
  const id = upi?.trim(), shown = items.slice(0, 6), more = items.length - shown.length, listed = items.reduce((s, i) => s + i.amount, 0), adj = listed - balance;
  const cell = { paddingVertical: 8, borderTopWidth: 1, borderTopColor: LINE } as const;
  return (
    <View ref={cardRef} collapsable={false} style={{ width: 340, backgroundColor: '#FFFFFF', borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: LINE }}>
      <View style={{ backgroundColor: INK, paddingHorizontal: 22, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '700', letterSpacing: -0.5 }}>nithi</Text>
        <Text style={{ color: '#FFFFFFB3', fontSize: 12, fontWeight: '600' }}>Payment reminder</Text>
      </View>
      <View style={{ padding: 22, gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View><Text style={{ color: MUTED, fontSize: 11, fontWeight: '600' }}>TO</Text><Text style={{ color: INK, fontSize: 16, fontWeight: '700' }}>{name}</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={{ color: MUTED, fontSize: 11, fontWeight: '600' }}>STATUS</Text><Text style={{ color: days && days > 0 ? RED : INK, fontSize: 14, fontWeight: '700' }}>{days && days > 0 ? `Pending ${days} day${days === 1 ? '' : 's'}` : 'Pending'}</Text></View>
        </View>
        <View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 6 }}><Text style={{ color: MUTED, fontSize: 12 }}>Item</Text><Text style={{ color: MUTED, fontSize: 12 }}>Amount</Text></View>
          {shown.map((i, k) => (
            <View key={k} style={[cell, { flexDirection: 'row', justifyContent: 'space-between', gap: 10 }]}>
              <Text style={{ color: INK, fontSize: 13, flex: 1 }} numberOfLines={1}>{i.label} <Text style={{ color: MUTED }}>({fdate(i.date).slice(0, 6)})</Text></Text>
              <Text style={{ color: INK, fontSize: 13, fontWeight: '600' }}>{inr(i.amount)}</Text>
            </View>
          ))}
          {more > 0 && <View style={cell}><Text style={{ color: MUTED, fontSize: 13 }}>and {more} more</Text></View>}
          {items.length > 0 && adj !== 0 && <View style={[cell, { flexDirection: 'row', justifyContent: 'space-between' }]}><Text style={{ color: MUTED, fontSize: 13 }}>Already adjusted</Text><Text style={{ color: MUTED, fontSize: 13 }}>{adj > 0 ? '−' : '+'}{inr(Math.abs(adj))}</Text></View>}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: 2, borderTopColor: INK, paddingTop: 10 }}>
          <Text style={{ color: INK, fontSize: 15, fontWeight: '700' }}>Total due</Text>
          <Text style={{ color: INK, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>{inr(balance)}</Text>
        </View>
        {id ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#E4EFEB', borderRadius: 16, padding: 14 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: GREEN, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>PAY TO UPI ID</Text>
              <Text style={{ color: INK, fontSize: 17, fontWeight: '800' }}>{id}</Text>
              <Text style={{ color: MUTED, fontSize: 12, lineHeight: 16 }}>Scan with any UPI app to pay {inr(balance)}.</Text>
            </View>
            <View style={{ backgroundColor: '#FFFFFF', padding: 8, borderRadius: 12 }}><QRCode value={upiLink(id, balance)} size={96} backgroundColor="#FFFFFF" color={INK} /></View>
          </View>
        ) : null}
        <Text style={{ color: MUTED, fontSize: 12, textAlign: 'center' }}>Thank you 🙏</Text>
      </View>
    </View>
  );
}
