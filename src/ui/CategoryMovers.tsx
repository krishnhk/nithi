import { View } from 'react-native';
import { Card } from './Card';
import { useStore } from '../store/useStore';
import { useTheme } from '../theme/tokens';
import { TODAY } from '../domain/clock';
import { MONTHS, monthBounds, monthOf, shiftMonth } from '../domain/dates';
import { byCategory, txnsIn } from '../domain/calc';
import { Txt } from './Txt';
import { Amt } from './Amt';
import { Icon } from './Icon';

/** The three spending categories that moved most against the month before. For the current month, last month is cut at the same day, so a part-finished month isn't compared with a whole one. */
export function CategoryMovers({ month }: { month: string }) {
  const t = useTheme(), { txns, categories } = useStore();
  const [a, z] = monthBounds(month), prevM = shiftMonth(month, -1), [pa, pz] = monthBounds(prevM);
  const pEnd = month === monthOf(TODAY) ? pz.slice(0, 8) + String(Math.min(+TODAY.slice(8), +pz.slice(8))).padStart(2, '0') : pz;
  const now = byCategory(txnsIn(txns, a, z), categories, 'expense');
  const was = new Map(byCategory(txnsIn(txns, pa, pEnd), categories, 'expense').map(c => [c.id, c.value]));
  const movers = now.map(c => ({ id: c.id, name: c.name, color: c.color, icon: categories.find(x => x.id === c.id)?.icon ?? 'tag', now: c.value, was: was.get(c.id) ?? 0, d: c.value - (was.get(c.id) ?? 0), pct: was.get(c.id) ? Math.round((Math.abs(c.value - (was.get(c.id) ?? 0)) / (was.get(c.id) ?? 1)) * 100) : null }))
    .concat([...was].filter(([id]) => !now.some(c => c.id === id)).map(([id, v]) => { const c = categories.find(x => x.id === id); return { id, name: c?.name ?? 'Removed category', color: c?.color ?? t.muted, icon: c?.icon ?? 'tag', now: 0, was: v, d: -v, pct: 100 }; }))
    .filter(m => m.d !== 0).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 3);
  if (!movers.length) return null;
  const prevName = MONTHS[+prevM.slice(5) - 1];
  return (
    <>
      <View style={{ paddingHorizontal: 2, marginTop: 8 }}><Txt v="h" style={{ fontSize: 16 }}>Changes since {prevName}</Txt></View>
      <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
        {movers.map((m, i) => {
          const fresh = m.was === 0, tone = fresh ? t.muted : m.d > 0 ? t.expense : t.income;
          return (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
              <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: m.color }} />
              <Txt v="body" style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>{m.name}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2, width: 64 }}>
                {!fresh && <Icon name={m.d > 0 ? 'arrow-up-right' : 'arrow-down-right'} size={12} color={tone} />}
                <Txt v="semi" style={{ fontSize: 13, color: tone }}>{fresh ? 'New' : `${m.pct}%`}</Txt>
              </View>
              <Amt value={m.now} v="semi" style={{ fontSize: 15, minWidth: 74, textAlign: 'right' }} />
            </View>
          );
        })}
      </Card>
    </>
  );
}
