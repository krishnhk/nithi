import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Popup } from './Popup';
import { Icon } from './Icon';
import { Txt } from './Txt';
import { picked } from './picked';

/** Form dropdown: tappable field that opens a bottom sheet of options. */
export function Select<T extends string>({ value, options, onChange, label, row }: { value: T; options: readonly T[]; onChange: (v: T) => void; label: string; row?: boolean }) {
  const t = useTheme(); const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={label}
        style={row ? { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }
          : { minHeight: 52, borderRadius: t.rSm, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface2, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {row ? <Txt v="semi">{label}</Txt> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt v="semi" color={row ? 'muted' : 'text'}>{value}</Txt><Icon name="chevron-down" size={18} color={t.muted} />
        </View>
      </Pressable>
      <Popup visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map((o, i) => (
          <Pressable key={o} onPress={() => { onChange(o); setOpen(false); }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15, borderBottomWidth: i < options.length - 1 ? 1 : 0, borderBottomColor: t.line, ...picked(t, o === value) }}>
            <Txt v="semi">{o}</Txt>
          </Pressable>
        ))}
      </Popup>
    </>
  );
}
