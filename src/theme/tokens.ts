import type { ViewStyle } from 'react-native';
import { useColorScheme } from 'react-native';
import { useStore } from '../store/useStore';

const base = { r: 20, rSm: 14, font: { display: 'Manrope_800ExtraBold', title: 'Manrope_700Bold', brand: 'Fredoka_600SemiBold', body: 'Inter_400Regular', medium: 'Inter_500Medium', semi: 'Inter_600SemiBold', bold: 'Inter_700Bold' } };
export const light = { ...base, dark: false, bg: '#E9F0EC', surface: '#FFFFFF', surface2: '#DCE7E1', line: '#CFDCD5', text: '#111412', muted: '#5F635E', brand: '#218372', accent: '#0E5A4B', accentSoft: '#E4EFEB',
  income: '#14784A', expense: '#B9513B', warn: '#9A6312', warnSoft: '#FBF1DF', danger: '#B42318', dangerSoft: '#FDECEA', okSoft: '#E4F4EA',
  lift: { shadowColor: '#1B3A32', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 } as ViewStyle, onAccent: '#FFFFFF', segLine: '#B3C6BC', segOn: '#CFE4DB', neutralDot: '#8A8F8C', ink: '#111412', inkText: '#F6F5F1', hero: '#E4EFEB', heroFg: '#111412', heroBorder: '#CFE0D9', heroSoft: 'rgba(14,90,75,0.10)', heroLine: 'rgba(14,90,75,0.18)' };
export const dark: typeof light = { ...light, dark: true, lift: {} as ViewStyle, bg: '#141917', surface: '#1D2321', surface2: '#272E2B', line: '#333B37', text: '#F1F3F0', muted: '#9BA59F', accent: '#5CC8B0', accentSoft: '#1E3D36',
  income: '#5BD492', expense: '#F29A82', warn: '#E8B563', warnSoft: '#3A2E14', danger: '#F39A9A', dangerSoft: '#432525', okSoft: '#1A3826',
  onAccent: '#04211A', segLine: '#3E4944', segOn: '#1F4A3F', ink: '#F1F3F0', inkText: '#141917', hero: '#2A332F', heroFg: '#F1F3F0', heroBorder: '#38423E', heroSoft: 'rgba(0,0,0,0.3)', heroLine: 'rgba(255,255,255,0.14)' };
export type Theme = typeof light;

export function useTheme(): Theme {
  const sys = useColorScheme();
  const pref = useStore(s => s.settings.theme);
  return (pref === 'system' ? sys : pref) === 'dark' ? dark : light;
}
