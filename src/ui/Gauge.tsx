import Svg, { Line } from 'react-native-svg';
import { useTheme } from '../theme/tokens';

const TICKS = 60;

/** A half-circle of ticks, the same look as the Spending mix gauge on Home. The first `pct` (0 to 1) of the ticks take `color`, the rest stay grey. */
export function Gauge({ pct, color, width = 260, track }: { pct: number; color: string; width?: number; /** Colour of the unfilled ticks; defaults to the theme's line colour. */ track?: string }) {
  const t = useTheme(), len = Math.round(width * 0.08), R = width / 2 - 3, filled = Math.round(Math.min(1, Math.max(0, pct)) * TICKS);
  return (
    <Svg width={width} height={R + 8}>
      {Array.from({ length: TICKS + 1 }, (_, i) => {
        const a = Math.PI + (i / TICKS) * Math.PI, on = i > 0 && i <= filled || (i === 0 && filled > 0);
        return <Line key={i} x1={width / 2 + (R - len) * Math.cos(a)} y1={R + 4 + (R - len) * Math.sin(a)} x2={width / 2 + R * Math.cos(a)} y2={R + 4 + R * Math.sin(a)} stroke={on ? color : (track ?? t.line)} strokeWidth={3.5} strokeLinecap="round" />;
      })}
    </Svg>
  );
}
