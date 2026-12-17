import { useState } from 'react';
import { Platform, TextInput, TextInputProps, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';

export const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {};

type Props = TextInputProps & { label: string; error?: string; hint?: string; prefix?: string; big?: boolean };

/** Labelled field card with a soft focus border (no browser outline). */
export function TextField({ label, error, hint, prefix, big, onFocus, onBlur, ...p }: Props) {
  const t = useTheme(); const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ backgroundColor: t.surface, borderRadius: t.r, borderWidth: 1.5, borderColor: error ? t.danger : focus ? t.accent : t.line, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
        <Txt v="label" color="muted">{label}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {prefix ? <Txt style={{ fontFamily: t.font.title, fontSize: big ? 24 : 16, color: t.muted }}>{prefix}</Txt> : null}
          <TextInput maxFontSizeMultiplier={1.3} {...p} accessibilityLabel={label} placeholderTextColor={t.muted}
            onFocus={e => { setFocus(true); onFocus?.(e); }} onBlur={e => { setFocus(false); onBlur?.(e); }}
            style={[{ flex: 1, fontFamily: big ? t.font.title : t.font.medium, fontSize: big ? 28 : 16, letterSpacing: big ? -0.6 : 0, color: t.text, paddingVertical: 6, paddingHorizontal: 0 }, noOutline]} />
        </View>
      </View>
      {error ? <Txt v="caption" color="danger">{error}</Txt> : hint ? <Txt v="caption" color="muted">{hint}</Txt> : null}
    </View>
  );
}
