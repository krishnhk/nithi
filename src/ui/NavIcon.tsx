import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme/tokens';

export type NavIconName = 'home' | 'list' | 'chart' | 'pie' | 'grid' | 'bell' | 'alert' | 'inb' | 'outb';
type Part = { k: 'body' | 'line' | 'ext'; d: string };

// `body` shapes take the soft tint when the icon is duotone, `line` details and `ext` strokes are always outlines.
const SHAPES: Record<NavIconName, Part[]> = {
  home: [{ k: 'body', d: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z' }, { k: 'line', d: 'M10 20.5v-5.5h4v5.5' }],
  list: [{ k: 'body', d: 'M6 3h12a1 1 0 0 1 1 1v17l-3-2-2 2-2-2-2 2-2-2-3 2V4a1 1 0 0 1 1-1z' }, { k: 'line', d: 'M9 8.5h6M9 12.5h6' }],
  chart: [{ k: 'body', d: 'M4 12h4v8H4z' }, { k: 'body', d: 'M10 4h4v16h-4z' }, { k: 'body', d: 'M16 9h4v11h-4z' }],
  pie: [{ k: 'body', d: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z' }, { k: 'line', d: 'M12 3v9h9' }],
  grid: [{ k: 'body', d: 'M4 4h6v6H4z' }, { k: 'body', d: 'M14 4h6v6h-6z' }, { k: 'body', d: 'M4 14h6v6H4z' }, { k: 'body', d: 'M14 14h6v6h-6z' }],
  bell: [{ k: 'body', d: 'M12 3.5c-3.3 0-5.5 2.5-5.5 5.7v3c0 1.2-.6 2.2-1.4 3.1-.5.6-.1 1.5.7 1.5h12.4c.8 0 1.2-.9.7-1.5-.8-.9-1.4-1.9-1.4-3.1v-3c0-3.2-2.2-5.7-5.5-5.7z' }, { k: 'ext', d: 'M9.8 19.5a2.4 2.4 0 0 0 4.4 0' }],
  alert: [{ k: 'body', d: 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' }, { k: 'line', d: 'M12 9.5v4M12 17h.01' }],
  inb: [{ k: 'ext', d: 'M17 7L7 17M17 17H7V7' }],
  outb: [{ k: 'ext', d: 'M7 17L17 7M7 7h10v10' }],
};

/** The navigation and notification icons. `duo` fills the main shape with a soft tint of the colour (the active look); otherwise it is a plain outline. */
export function NavIcon({ name, size = 22, color, duo }: { name: NavIconName; size?: number; color?: string; duo?: boolean }) {
  const t = useTheme(), c = color ?? t.text;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {SHAPES[name].map((p, i) => p.k === 'body'
        ? <Path key={i} d={p.d} fill={duo ? c : 'none'} fillOpacity={duo ? 0.25 : 1} stroke={c} strokeWidth={1.8} strokeLinejoin="round" />
        : <Path key={i} d={p.d} fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />)}
    </Svg>
  );
}
