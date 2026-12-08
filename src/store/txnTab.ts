import { create } from 'zustand';
import type { TxnType } from '../domain/types';

/** Which tab (Income / Expense / Transfer) the Transactions screen is showing, so the + button can open a matching form. */
export const useTxnTab = create<{ type: TxnType; setType: (t: TxnType) => void }>(set => ({ type: 'expense', setType: type => set({ type }) }));
