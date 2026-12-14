import type { useTheme } from '../theme/tokens';

/** Row style for popup lists: the chosen row gets a soft highlighted background. Spread it last on a row's style. */
export const picked = (t: ReturnType<typeof useTheme>, on: boolean) => ({
  marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 14,
  ...(on ? { backgroundColor: t.surface2, borderWidth: 1, borderColor: t.line, borderTopWidth: 1, borderBottomWidth: 1, borderTopColor: t.line, borderBottomColor: t.line } : {}),
});
