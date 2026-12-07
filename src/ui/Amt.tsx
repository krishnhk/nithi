import { inr, signedInr } from './format';
import { Txt, Variant } from './Txt';
import type { TextStyle } from 'react-native';

/** Money text. */
export function Amt({ value, sign, v = 'semi', color = 'text', style }: { value: number; sign?: boolean; v?: Variant; color?: React.ComponentProps<typeof Txt>['color']; style?: TextStyle }) {
  return <Txt v={v} color={color} style={style}>{sign ? signedInr(value) : inr(value)}</Txt>;
}
