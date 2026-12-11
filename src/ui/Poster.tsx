import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

/** Colours for text and chips drawn on a poster: green normally, warm amber when the screen is about money you owe. */
export function usePosterColors(tone: 'green' | 'amber' = 'green') {
  // The same deep colour in light and dark mode, so the poster never looks washed out; text on it is always white.
  const amber = tone === 'amber';
  return {
    bg: amber ? '#8A5A2B' : '#17705E',
    ink: '#FFFFFF',
    soft: 'rgba(255,255,255,0.8)',
    chip: 'rgba(255,255,255,0.16)',
  };
}

/** The coloured top block shared by Home, Accounts, People and the account and person screens, so they all have the same height, sheen and title position. */
export function Poster({ title, header, tone = 'green', height = 300, children }: { title?: string; header?: React.ReactNode; tone?: 'green' | 'amber'; /** Height below the status bar. Every poster uses the same 300 unless its content needs more (Home, with the coin). */ height?: number; children: React.ReactNode }) {
  const insets = useSafeAreaInsets(), c = usePosterColors(tone);
  return (
    <View style={{ backgroundColor: c.bg, height: insets.top + height, paddingTop: insets.top + 10, paddingHorizontal: 20, paddingBottom: 66, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', right: -50, top: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      {header}
      {title ? <Txt v="title" style={{ fontSize: 26, letterSpacing: -0.8, color: c.ink }}>{title}</Txt> : null}
      <View style={{ marginTop: 'auto', paddingTop: 10 }}>{children}</View>
    </View>
  );
}

/** The rounded sheet that slides up over a Poster and scrolls. */
export function PosterSheet({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  const t = useTheme();
  return (
    <ScrollView scrollEnabled={scroll} style={{ flex: 1, marginTop: -26 }} alwaysBounceVertical={false} overScrollMode="never" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ flexGrow: 1, backgroundColor: t.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 28, gap: 12 }}>{children}</View>
    </ScrollView>
  );
}
