import type { ComponentRef, Ref } from 'react';
import { Text, View } from 'react-native';
import { remindParts, Tone, RemindItem } from '../lib/remind';

const GREEN = '#0E5A4B', INK = '#111412', MUTED = '#6B6E69', LINE = '#E3E1DA';

/** The reminder as a picture to share: always light so it reads well in any chat. Captured with captureRef. */
export type CardRef = ComponentRef<typeof View>;
export function RemindCard({ cardRef, ...p }: { cardRef: Ref<CardRef>; name: string; balance: number; items: RemindItem[]; tone: Tone; upi?: string; days?: number }) {
  const { head, lines, closing, amount } = remindParts(p), upi = p.upi?.trim();
  return (
    <View ref={cardRef} collapsable={false} style={{ width: '100%', maxWidth: 340, backgroundColor: '#F6F5F1', borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: LINE }}>
      <View style={{ backgroundColor: GREEN, paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: '#F6F5F1', fontSize: 22, fontWeight: '700', letterSpacing: -0.5 }}>nithi</Text>
        <Text style={{ color: '#CFE7DF', fontSize: 12, fontWeight: '600' }}>Payment reminder</Text>
      </View>
      <View style={{ padding: 20, gap: 14 }}>
        <Text style={{ color: INK, fontSize: 15, lineHeight: 22 }}>{head}</Text>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: LINE, padding: 16, gap: 4 }}>
          <Text style={{ color: MUTED, fontSize: 12, fontWeight: '600' }}>Amount pending</Text>
          <Text style={{ color: GREEN, fontSize: 34, fontWeight: '800', letterSpacing: -1 }}>{amount}</Text>
          {lines.length > 0 && <View style={{ gap: 4, marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: LINE }}>
            {lines.map((l, i) => <Text key={i} style={{ color: MUTED, fontSize: 13, lineHeight: 18 }}>{l}</Text>)}
          </View>}
        </View>
        {upi ? (
          <View style={{ backgroundColor: '#E4EFEB', borderRadius: 16, padding: 16, gap: 4 }}>
            <Text style={{ color: GREEN, fontSize: 12, fontWeight: '700' }}>PAY TO UPI ID</Text>
            <Text selectable style={{ color: INK, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 }}>{upi}</Text>
            <Text style={{ color: MUTED, fontSize: 12 }}>Open any UPI app, pay {amount} to this ID.</Text>
          </View>
        ) : null}
        <Text style={{ color: INK, fontSize: 14, fontWeight: '600' }}>{closing}</Text>
      </View>
    </View>
  );
}
