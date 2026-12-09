import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/tokens';
import { Backdrop } from './Backdrop';
import { useFab } from '../store/fab';

/** Scrolling screen. Bottom padding that keeps the last row clear of the + button is added only when the content
 *  is taller than the screen, so a short screen never scrolls (or bounces) for no reason. */
export function Screen({ header, children, lock, rule, ruleGap = 14, backdrop }: { header?: React.ReactNode; children: React.ReactNode; lock?: boolean; rule?: boolean; ruleGap?: number; backdrop?: boolean }) {
  const t = useTheme();
  const [viewH, setViewH] = useState(0), [innerH, setInnerH] = useState(0);
  const overflows = innerH > viewH && viewH > 0, last = useRef(0), setHidden = useFab(s => s.setHidden);
  const onScroll = (e: { nativeEvent: { contentOffset: { y: number } } }) => { const y = e.nativeEvent.contentOffset.y, dy = y - last.current; if (y < 24 || dy < -6) setHidden(false); else if (dy > 6) setHidden(true); last.current = y; };
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      {backdrop && <Backdrop />}
      {header && <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: rule ? 12 : 8, marginBottom: rule ? ruleGap : 0, borderBottomWidth: rule ? 1 : 0, borderBottomColor: t.line }}>{header}</View>}
      <ScrollView scrollEnabled={!lock && overflows} alwaysBounceVertical={false} overScrollMode="never" onLayout={e => setViewH(e.nativeEvent.layout.height)} onScroll={onScroll} scrollEventThrottle={32}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: header ? 0 : 16, paddingBottom: overflows ? 88 : 0 }} showsVerticalScrollIndicator={false}>
        <View onLayout={e => setInnerH(e.nativeEvent.layout.height + (header ? 0 : 16))} style={{ gap: 12, flexGrow: 1 }}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
