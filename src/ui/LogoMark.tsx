import Svg, { Rect } from 'react-native-svg';

/** The nithi mark on its own, with no background tile: three rounded bars, the last in the accent. */
export function LogoMark({ height = 48, bars = '#F7F5F0', accent = '#5ECBB4' }: { height?: number; bars?: string; accent?: string }) {
  return (
    <Svg width={(height * 566) / 614} height={height} viewBox="229 205 566 614" accessibilityLabel="nithi logo">
      <Rect x={229} y={535} width={166} height={284} rx={83} fill={bars} />
      <Rect x={429} y={394} width={166} height={425} rx={83} fill={bars} />
      <Rect x={629} y={205} width={166} height={614} rx={83} fill={accent} />
    </Svg>
  );
}
