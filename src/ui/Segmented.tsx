import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

export function Segmented<T extends string>({ options, value, onChange, compact }: { options: { key: T; label: string }[]; value: T; onChange: (k: T) => void; /** A slimmer bar. */ compact?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: t.surface2, borderRadius: compact ? 11 : 13, padding: compact ? 2 : 3, gap: 2 }}>
      {options.map(o => (
        <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="button" accessibilityState={{ selected: o.key === value }}
          style={{ flex: 1, height: compact ? 28 : 34, borderRadius: compact ? 9 : 10, alignItems: 'center', justifyContent: 'center', backgroundColor: o.key === value ? t.surface : 'transparent' }}>
          <Txt style={{ fontFamily: t.font.semi, fontSize: compact ? 12.5 : 13, color: o.key === value ? t.text : t.muted }}>{o.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
