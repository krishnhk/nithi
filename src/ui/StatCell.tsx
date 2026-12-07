import { View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

/** One cell of a hairline stat grid. Use inside a row; set `border` on every cell after the first. */
export function StatCell({ label, children, border }: { label: string; children: React.ReactNode; border?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, paddingVertical: 14, paddingLeft: border ? 18 : 0, gap: 6, borderLeftWidth: border ? 1 : 0, borderLeftColor: t.line }}>
      <Txt v="label" color="muted">{label}</Txt>{children}
    </View>
  );
}
