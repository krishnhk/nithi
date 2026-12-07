import { Text, TextProps } from 'react-native';
import { useTheme } from '../theme/tokens';

const V = { display: { f: 'display', s: 34, ls: -1.2 }, title: { f: 'title', s: 22, ls: -0.6 }, h: { f: 'title', s: 15, ls: -0.2 }, body: { f: 'medium', s: 15, ls: 0 }, semi: { f: 'semi', s: 15, ls: -0.1 },
  label: { f: 'medium', s: 12.5, ls: 0 }, caption: { f: 'body', s: 12.5, ls: 0 }, value: { f: 'title', s: 19, ls: -0.5 } } as const;
export type Variant = keyof typeof V;
type Color = 'text' | 'muted' | 'income' | 'expense' | 'warn' | 'danger' | 'accent' | 'heroFg';

export function Txt({ v = 'body', color = 'text', style, ...p }: TextProps & { v?: Variant; color?: Color }) {
  const t = useTheme(); const d = V[v];
  return <Text selectable={false} {...p} style={[{ fontFamily: t.font[d.f], fontSize: d.s, letterSpacing: d.ls, color: t[color] }, style]} />;
}
