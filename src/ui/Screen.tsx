import { useRef, useState } from 'react';
import { PanResponder, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/tokens';
import { Backdrop } from './Backdrop';
import { TopWash } from './TopWash';
import { useFab } from '../store/fab';
import { dismissTips } from '../lib/tipDismiss';
import { TabBarLite, type TabKey } from './TabBarLite';

/** Scrolling screen. Bottom padding that keeps the last row clear of the + button is added only when the content
 *  is taller than the screen, so a short screen never scrolls (or bounces) for no reason. */
/** `rule` and `ruleGap` are kept so existing screens compile, but no screen draws a divider under its title any more. */
export function Screen({ header, children, lock, backdrop, wash, tabbar, onSwipePrev, onSwipeNext }: { /** Shows the bottom tab bar on a screen opened from a tab. `true` shows it with no tab marked; a tab name marks that tab. */ tabbar?: boolean | TabKey; header?: React.ReactNode; children: React.ReactNode; lock?: boolean; rule?: boolean; ruleGap?: number; backdrop?: boolean; /** A soft mint wash from the top edge (Home). */ wash?: boolean; /** On a screen with a period stepper: swiping right goes to the previous period, swiping left to the next. Leave one out when there is nothing that way. */ onSwipePrev?: () => void; onSwipeNext?: () => void }) {
  const t = useTheme();
  const pan = PanResponder.create({ // a horizontal drag that is clearly sideways; vertical scrolling and taps are left alone
    onMoveShouldSetPanResponderCapture: (_, g) => (!!onSwipePrev || !!onSwipeNext) && Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) >= 50) (g.dx > 0 ? onSwipePrev : onSwipeNext)?.(); },
  });
  const [viewH, setViewH] = useState(0), [innerH, setInnerH] = useState(0);
  const overflows = innerH > viewH && viewH > 0, last = useRef(0), setHidden = useFab(s => s.setHidden);
  // The add button slips away while scrolling down, but is back at the very end of the list.
  const onScroll = (e: { nativeEvent: { contentOffset: { y: number }; contentSize: { height: number }; layoutMeasurement: { height: number } } }) => { const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent, y = contentOffset.y, dy = y - last.current, atEnd = y + layoutMeasurement.height >= contentSize.height - 24; if (y < 24 || dy < -6 || atEnd) setHidden(false); else if (dy > 6) setHidden(true); last.current = y; };
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }} {...pan.panHandlers} onStartShouldSetResponderCapture={e => { setTimeout(dismissTips, 250); return pan.panHandlers.onStartShouldSetResponderCapture?.(e) ?? false; }}>
      {backdrop && <Backdrop />}
      {wash && <TopWash />}
      {header && <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 }}>{header}</View>}
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" scrollEnabled={!lock && overflows} alwaysBounceVertical={false} overScrollMode="never" onLayout={e => setViewH(e.nativeEvent.layout.height)} onScroll={onScroll} scrollEventThrottle={32}
        contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: header ? 0 : 16, paddingBottom: overflows ? (tabbar ? 16 : 88) : 0 }} showsVerticalScrollIndicator={false}>
        <View onLayout={e => setInnerH(e.nativeEvent.layout.height + (header ? 0 : 16))} style={{ gap: 12, flexGrow: 1 }}>{children}</View>
      </ScrollView>
      {tabbar ? <TabBarLite active={typeof tabbar === 'string' ? tabbar : undefined} /> : null}
    </SafeAreaView>
  );
}
