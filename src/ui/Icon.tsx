import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/tokens';

type FeatherName = React.ComponentProps<typeof Feather>['name'];
/** Feather names, or `mc:<name>` for Material Community icons (e.g. `mc:bank`). */
export type IconName = FeatherName | `mc:${string}`;
export const Icon = ({ name, size = 20, color }: { name: IconName; size?: number; color?: string }) => {
  const t = useTheme(); const c = color ?? t.text;
  return name.startsWith('mc:') ? <MaterialCommunityIcons name={name.slice(3) as never} size={size} color={c} /> : <Feather name={name as FeatherName} size={size} color={c} />;
};
