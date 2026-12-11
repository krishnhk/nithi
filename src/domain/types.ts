export type TxnType = 'income' | 'expense' | 'transfer';
export interface Account { id: string; name: string; type: string; institution: string; icon: string; color: string; opening: number; archived: boolean }
export interface Category { id: string; kind: 'income' | 'expense'; name: string; icon: string; color: string; parentId: string | null; custom?: boolean; /** Built-in Lent / Borrowed category: picking it asks for a friend, and the entry stays out of reports. */ loan?: boolean }
export interface Txn { /** Optional labels, stored lower-cased and trimmed. Not set on loans, settle-ups or transfers. */ tags?: string[]; /** What this cost me when it was shared (the rest is owed by friends). Absent means all of `amount`. */ myShare?: number; /** Person on the other side of a loan: an Expense is money lent to them, an Income is money borrowed from them. Not counted in reports. */ loanWith?: string; /** With loanWith: this row is a repayment (settle up), not a new loan. */ settled?: boolean; /** Person who paid, when a friend paid and no account of mine was used. */ paidBy?: string; id: string; type: TxnType; amount: number; date: string; time: string; title: string; categoryId: string | null; accountId: string; toAccountId: string | null; note: string }
export interface Goal { id: string; name: string; target: number; saved: number; targetDate: string; description: string }
export interface Settings { theme: 'system' | 'light' | 'dark'; dateFormat: string; weekStart: 'Mon' | 'Sun'; defaultAccountId: string; reminderOn: boolean; reminderTime: string; upiId?: string; /** ISO code of the currency amounts are shown in. Rupees when missing. */ currency?: string; /** False on a fresh install until the first-run slides are finished or skipped. */ onboarded?: boolean }
export interface Person { id: string; name: string }
/** One line in a person's ledger. Positive: they owe me more. Negative: I owe them more, or a repayment I received. */
export interface LedgerEntry { id: string; personId: string; amount: number; label: string; date: string; kind: 'split' | 'settle' | 'loan'; meta: string; txId?: string; accountId?: string }

/** One notification the app has shown, kept so it can be read again on the Notifications screen. */
export interface Notice { id: string; title: string; body: string; /** ISO time it arrived. */ at: string; read: boolean; kind: 'daily' | 'owed' | 'budget' | 'other'; personId?: string; /** For a budget notice: red when the limit is passed, amber when close to it. */ level?: 'near' | 'over' }

/** A spending limit for one month (`month` is YYYY-MM). `categoryId` null means the overall limit (at most one a month). A category limit also counts its subcategories. */
export interface Budget { id: string; month: string; categoryId: string | null; amount: number }
