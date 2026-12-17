import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/tokens';
import { Txt } from './Txt';
import { Icon } from './Icon';
import { Popup } from './Popup';
import { haptic } from '../lib/haptics';

export function Segmented<T extends string>({ options, value, onChange: change, compact, pill, outlined, tiles, menu, colors, heading, badge, inline, textTabs, overflow, iconTabs }: { options: { key: T; label: string; icon?: string }[]; value: T; onChange: (k: T) => void; /** A slimmer bar. */ compact?: boolean; /** A grey track with a raised pill under the active choice. */ pill?: boolean; /** Thin outline with dividers; the active segment is shaded with accent text. */ outlined?: boolean; /** Square icon tiles with a small label underneath (options need an `icon`). */ tiles?: boolean; /** One row showing the current choice; tap it to pick from a list (options need an `icon`). */ menu?: boolean; /** Per-option accent colour for the `menu` icon. */ colors?: Record<string, string>; /** With `menu`: show the choice as a title ("New expense ⌄") using these texts instead of a pill. */ heading?: Record<string, string>; /** With `menu`: just a round icon badge (put it beside the amount); tap for the list. */ badge?: boolean; /** With `menu`: a bare left-aligned "icon Type ⌄" link in the type colour, for use inside a card. */ inline?: boolean; /** Plain text tabs; the active one takes its colour. Options listed in `overflow` sit behind a "⋯" that opens a list. */ textTabs?: boolean; overflow?: string[]; /** A row of small icon-over-label tabs with a short bar above; the active bar fills green (options need an `icon`). */ iconTabs?: boolean }) {
  const t = useTheme(), [open, setOpen] = useState(false);
  const onChange = (k: T) => { if (k !== value) haptic.select(); change(k); };
  if (iconTabs) {
    return (
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {options.map(o => {
          const on = o.key === value;
          return (
            <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="tab" accessibilityLabel={o.label} accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <View style={{ alignSelf: 'stretch', height: 3, borderRadius: 2, backgroundColor: on ? t.accent : t.line, marginBottom: 6 }} />
              <Icon name={(o.icon ?? 'circle') as never} size={16} color={on ? t.accent : t.muted} />
              <Txt numberOfLines={1} style={{ fontFamily: t.font.semi, fontSize: 12, color: on ? t.accent : t.muted }}>{o.label}</Txt>
            </Pressable>
          );
        })}
      </View>
    );
  }
  if (textTabs) {
    const hidden = overflow ?? [], main = options.filter(o => !hidden.includes(o.key)), extra = options.filter(o => hidden.includes(o.key));
    const shown = main.length ? main : options, more = main.length ? extra : [], moreOn = more.find(o => o.key === value);
    const tint = (k: string) => colors?.[k] ?? t.accent;
    return (
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
          {shown.map(o => (
            <Pressable key={o.key} onPress={() => onChange(o.key)} hitSlop={8} accessibilityRole="tab" accessibilityState={{ selected: o.key === value }} style={{ paddingVertical: 8 }}>
              <Txt v="semi" style={{ fontSize: 16, color: o.key === value ? tint(o.key) : t.muted }}>{o.label}</Txt>
            </Pressable>
          ))}
          {more.length ? (
            <Pressable onPress={() => setOpen(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel={moreOn ? `${moreOn.label}. More types` : 'More types'} style={{ paddingVertical: 8, paddingHorizontal: 6 }}>
              <Txt v="semi" style={{ fontSize: moreOn ? 16 : 20, lineHeight: 22, color: moreOn ? tint(moreOn.key) : t.muted }}>{moreOn ? moreOn.label : '⋯'}</Txt>
            </Pressable>
          ) : null}
        </View>
        <Popup visible={open} onClose={() => setOpen(false)} title="More types">
          {more.map(o => (
            <Pressable key={o.key} onPress={() => { onChange(o.key); setOpen(false); }} accessibilityRole="button" accessibilityState={{ selected: o.key === value }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 10, borderRadius: 12, backgroundColor: o.key === value ? t.surface2 : 'transparent', opacity: pressed ? 0.6 : 1 })}>
              <Icon name={(o.icon ?? 'circle') as never} size={20} color={o.key === value ? tint(o.key) : t.muted} />
              <Txt v="h" style={{ flex: 1, fontSize: 16, color: o.key === value ? t.text : t.muted }}>{o.label}</Txt>
              {o.key === value ? <Icon name="check" size={18} color={tint(o.key)} /> : null}
            </Pressable>
          ))}
        </Popup>
      </>
    );
  }
  if (menu) {
    const cur = options.find(o => o.key === value) ?? options[0];
    return (
      <>
        {inline ? (
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Transaction type: ${cur.label}. Change`} hitSlop={8} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}>
            <Icon name={(cur.icon ?? 'circle') as never} size={18} color={colors?.[cur.key] ?? t.accent} />
            <Txt v="semi" style={{ fontSize: 15, color: colors?.[cur.key] ?? t.accent }}>{cur.label}</Txt>
            <Icon name="chevron-down" size={16} color={t.muted} />
          </Pressable>
        ) : badge ? (
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Transaction type: ${cur.label}. Change`} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: colors?.[cur.key] ?? t.accent, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
            <Icon name={(cur.icon ?? 'circle') as never} size={20} color={colors?.[cur.key] ?? t.accent} />
            <View style={{ position: 'absolute', right: -5, bottom: -5, width: 18, height: 18, borderRadius: 9, backgroundColor: t.surface2, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="chevron-down" size={11} color={t.muted} /></View>
          </Pressable>
        ) : heading ? (
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${heading[cur.key] ?? cur.label}. Change type`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}>
            <Txt v="title">{heading[cur.key] ?? cur.label}</Txt>
            <Icon name="chevron-down" size={22} color={t.muted} />
          </Pressable>
        ) : (
        <View style={{ alignItems: 'center' }}>
          <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Transaction type: ${cur.label}. Change`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 200, justifyContent: 'center', backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 26, paddingVertical: 13, paddingHorizontal: 22, opacity: pressed ? 0.6 : 1 })}>
            <Icon name={(cur.icon ?? 'circle') as never} size={20} color={colors?.[cur.key] ?? t.accent} />
            <Txt v="semi" style={{ fontSize: 16 }}>{cur.label}</Txt>
            <Icon name="chevron-down" size={18} color={t.muted} />
          </Pressable>
        </View>
        )}
        <Popup visible={open} onClose={() => setOpen(false)} title="Transaction type">
          {options.map(o => (
            <Pressable key={o.key} onPress={() => { onChange(o.key); setOpen(false); }} accessibilityRole="button" accessibilityState={{ selected: o.key === value }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 10, borderRadius: 12, backgroundColor: o.key === value ? t.surface2 : 'transparent', opacity: pressed ? 0.6 : 1 })}>
              <Icon name={(o.icon ?? 'circle') as never} size={20} color={o.key === value ? colors?.[o.key] ?? t.accent : t.muted} />
              <Txt v="h" style={{ flex: 1, fontSize: 16, color: o.key === value ? t.text : t.muted }}>{o.label}</Txt>
              {o.key === value ? <Icon name="check" size={18} color={t.accent} /> : null}
            </Pressable>
          ))}
        </Popup>
      </>
    );
  }
  if (tiles) {
    return (
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6 }}>
        {options.map(o => {
          const on = o.key === value;
          return (
            <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="tab" accessibilityLabel={o.label} accessibilityState={{ selected: on }} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <View style={{ width: '100%', maxWidth: 62, aspectRatio: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.surface2 : t.surface, borderWidth: 1, borderColor: on ? t.accent : t.line }}>
                <Icon name={(o.icon ?? 'circle') as never} size={22} color={on ? t.accent : t.muted} />
              </View>
              <Txt numberOfLines={1} style={{ fontFamily: t.font.semi, fontSize: 12, color: on ? t.accent : t.muted }}>{o.label}</Txt>
            </Pressable>
          );
        })}
      </View>
    );
  }
  if (pill) {
    return (
      <View style={{ flexDirection: 'row', backgroundColor: t.surface2, borderRadius: 14, padding: 4, gap: 2 }}>
        {options.map(o => {
          const on = o.key === value;
          return (
            <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
              style={{ flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (t.dark ? '#3A4540' : t.surface) : 'transparent', ...(on ? { elevation: 1, shadowColor: '#000', shadowOpacity: t.dark ? 0.3 : 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } } : null) }}>
              <Txt style={{ fontFamily: t.font.semi, fontSize: 14, color: on ? t.text : t.muted }}>{o.label}</Txt>
            </Pressable>
          );
        })}
      </View>
    );
  }
  if (outlined) {
    return (
      <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: t.segLine, backgroundColor: t.surface, borderRadius: 14, overflow: 'hidden' }}>
        {options.map((o, i) => (
          <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="tab" accessibilityState={{ selected: o.key === value }}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderLeftWidth: i ? 1 : 0, borderLeftColor: t.segLine, backgroundColor: o.key === value ? t.segOn : 'transparent' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {o.icon ? <Icon name={o.icon as never} size={15} color={o.key === value ? t.accent : t.muted} /> : null}
              <Txt style={{ fontFamily: t.font.semi, fontSize: 14, color: o.key === value ? t.accent : t.muted }}>{o.label}</Txt>
            </View>
          </Pressable>
        ))}
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', backgroundColor: t.surface2, borderRadius: compact ? 11 : 13, padding: compact ? 2 : 3, gap: 2 }}>
      {options.map(o => (
        <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="button" accessibilityState={{ selected: o.key === value }}
          style={{ flex: 1, height: compact ? 28 : 34, borderRadius: compact ? 9 : 10, alignItems: 'center', justifyContent: 'center', backgroundColor: o.key === value ? t.surface : 'transparent' }}>
          <Txt style={{ fontFamily: t.font.semi, fontSize: 13, color: o.key === value ? t.text : t.muted }}>{o.label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}
