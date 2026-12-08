export type TxnType = 'income' | 'expense' | 'transfer';
export interface Account { id: string; name: string; type: string; institution: string; icon: string; color: string; opening: number; archived: boolean }
export interface Category { id: string; kind: 'income' | 'expense'; name: string; icon: string; color: string; parentId: string | null; custom?: boolean }
/** A friend's part of a shared expense. `settled` once they have paid it back. */
export interface Share { name: string; amount: number; settled: boolean }
export interface Txn { split?: Share[]; id: string; type: TxnType; amount: number; date: string; time: string; title: string; categoryId: string | null; accountId: string; toAccountId: string | null; note: string }
export interface Goal { id: string; name: string; target: number; saved: number; targetDate: string; description: string }
export interface Settings { theme: 'system' | 'light' | 'dark'; dateFormat: string; weekStart: 'Mon' | 'Sun'; defaultAccountId: string; reminderOn: boolean; reminderTime: string }
