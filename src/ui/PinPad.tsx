import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { Icon } from './Icon';

/** Four dots and a number pad. The parent keeps the digits typed so far and decides what a full PIN means. */
export function PinPad({ value, onChange, error, disabled }: { value: string; onChange: (v: string) => void; error?: string; disabled?: boolean }) {
  const t = useTheme();
  const press = (d: string) => { if (!disabled && value.length < 4) onChange(value + d); };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
  return (
    <View style={{ alignItems: 'center', gap: 22 }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 16 }} accessibilityLabel={`${value.length} of 4 digits entered`}>
          {[0, 1, 2, 3].map(i => <View key={i} style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: error ? t.danger : value.length > i ? t.accent : t.muted, backgroundColor: value.length > i ? (error ? t.danger : t.accent) : 'transparent' }} />)}
        </View>
        <View style={{ minHeight: 18 }}>{error ? <Txt v="caption" color="danger">{error}</Txt> : null}</View>
      </View>
      <View style={{ width: 252, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {keys.map((k, i) => k === '' ? <View key={i} style={{ width: 72, height: 56 }} /> : (
          <Pressable key={i} onPress={() => (k === '⌫' ? onChange(value.slice(0, -1)) : press(k))} disabled={disabled} accessibilityRole="button" accessibilityLabel={k === '⌫' ? 'Delete' : k}
            style={({ pressed }) => ({ width: 72, height: 56, borderRadius: 18, backgroundColor: k === '⌫' ? 'transparent' : t.surface2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
            {k === '⌫' ? <Icon name="delete" size={22} color={t.muted} /> : <Txt v="title" style={{ fontSize: 24 }}>{k}</Txt>}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
