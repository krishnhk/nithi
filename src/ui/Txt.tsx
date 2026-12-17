import { Text, TextProps } from 'react-native';
import { useTheme } from '../theme/tokens';

const V = { display: { f: 'display', s: 34, ls: -1.2 }, title: { f: 'title', s: 22, ls: -0.6 }, h: { f: 'title', s: 15, ls: -0.2 }, body: { f: 'medium', s: 15, ls: 0 }, semi: { f: 'semi', s: 15, ls: -0.1 },
  label: { f: 'medium', s: 13, ls: 0 }, caption: { f: 'body', s: 13, ls: 0 }, value: { f: 'title', s: 19, ls: -0.5 } } as const;
/** The text sizes the app uses. Pick from these; a one-off size makes a screen look slightly off from the rest. */
export const FONT_SIZES = { small: 12, label: 13, compact: 14, body: 15, large: 16, value: 20, title: 22, heading: 26 } as const;
export type Variant = keyof typeof V;
type Color = 'text' | 'muted' | 'income' | 'expense' | 'warn' | 'danger' | 'accent' | 'heroFg';

/** How far the phone's font-size setting may enlarge text: enough to help, not enough to break the layouts. Big amounts grow less. */
export const MAX_FONT_SCALE = 1.3, MAX_FONT_SCALE_BIG = 1.15;

export function Txt({ v = 'body', color = 'text', style, ...p }: TextProps & { v?: Variant; color?: Color }) {
  const t = useTheme(); const d = V[v];
  return <Text selectable={false} maxFontSizeMultiplier={v === 'display' || v === 'value' ? MAX_FONT_SCALE_BIG : MAX_FONT_SCALE} {...p} style={[{ fontFamily: t.font[d.f], fontSize: d.s, letterSpacing: d.ls, color: t[color] }, style]} />;
}
