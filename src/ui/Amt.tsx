import { inr, signedInr } from './format';
import { Txt, Variant } from './Txt';
import type { TextStyle } from 'react-native';

/** Money text. */
export function Amt({ value, sign, v = 'semi', color = 'text', style, prefix }: { value: number; sign?: boolean; prefix?: string; v?: Variant; color?: React.ComponentProps<typeof Txt>['color']; style?: TextStyle }) {
  return <Txt v={v} color={color} style={style}>{prefix}{sign ? signedInr(value) : inr(value)}</Txt>;
}
