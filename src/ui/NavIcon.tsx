import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/tokens';

export type NavIconName = 'home' | 'list' | 'chart' | 'pie' | 'grid' | 'bell' | 'alert' | 'inb' | 'outb';
type Part = { k: 'body' | 'line' | 'ext' | 'solid'; d: string; w?: number };

// `body` shapes take the soft tint when the icon is duotone, `line` details and `ext` strokes are always outlines.
const SHAPES: Record<NavIconName, Part[]> = {
  home: [{ k: 'body', w: 1.5, d: 'M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z' }, { k: 'line', w: 1.5, d: 'M9.5 20v-5h5v5' }],
  list: [{ k: 'line', w: 1.5, d: 'M4 8h14l-3.5-3.5M20 16H6l3.5 3.5' }],
  chart: [{ k: 'line', w: 2.3, d: 'M5 20v-8M12 20V5M19 20v-9' }],
  pie: [{ k: 'body', w: 1.5, d: 'M4 7.5V17a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1H6.5A2.5 2.5 0 0 1 4 7.5z' }, { k: 'line', w: 1.5, d: 'M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M15.2 13.5h1.6' }],
  grid: [{ k: 'line', d: 'M4 7h16M4 12h16M4 17h10' }],
  bell: [{ k: 'body', d: 'M12 3.5c-3.3 0-5.5 2.5-5.5 5.7v3c0 1.2-.6 2.2-1.4 3.1-.5.6-.1 1.5.7 1.5h12.4c.8 0 1.2-.9.7-1.5-.8-.9-1.4-1.9-1.4-3.1v-3c0-3.2-2.2-5.7-5.5-5.7z' }, { k: 'ext', d: 'M9.8 19.5a2.4 2.4 0 0 0 4.4 0' }],
  alert: [{ k: 'body', d: 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' }, { k: 'line', d: 'M12 9.5v4M12 17h.01' }],
  inb: [{ k: 'ext', d: 'M17 7L7 17M17 17H7V7' }],
  outb: [{ k: 'ext', d: 'M7 17L17 7M7 7h10v10' }],
};

/** The navigation and notification icons. `duo` fills the main shape with a soft tint of the colour (the active look); otherwise it is a plain outline. */
export function NavIcon({ name, size = 22, color, duo, bold }: { name: NavIconName; size?: number; color?: string; duo?: boolean; bold?: boolean }) {
  const t = useTheme(), c = color ?? t.text;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {SHAPES[name].map((p, i) => p.k === 'body'
        ? <Path key={i} d={p.d} fill={duo ? c : 'none'} fillOpacity={duo ? 0.25 : 1} stroke={c} strokeWidth={(p.w ?? 1.8) + (bold ? 0.7 : 0)} strokeLinejoin="round" />
        : p.k === 'solid'
          ? <Path key={i} d={p.d} fill={c} stroke={c} strokeWidth={1} strokeLinejoin="round" />
          : <Path key={i} d={p.d} fill="none" stroke={c} strokeWidth={(p.w ?? 1.8) + (bold ? 0.7 : 0)} strokeLinecap="round" strokeLinejoin="round" />)}
    </Svg>
  );
}
