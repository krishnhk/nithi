import { useStore } from '../store/useStore';
import { currencyOf, money } from '../domain/currency';

const code = () => useStore.getState().settings.currency;
/** Money in the currency chosen in Settings (rupees by default). The name is old; it is not rupee only. */
export const inr = (n: number) => money(n, code());
export const signedInr = (n: number) => money(n, code(), true);
/** The symbol of the chosen currency, for amount fields. */
export const currencySymbol = () => currencyOf(code()).symbol.trim();
