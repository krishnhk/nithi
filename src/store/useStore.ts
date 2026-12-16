import { money } from '../domain/currency';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { deviceStorage } from './storage';
import type { Account, Budget, Category, Goal, LedgerEntry, Notice, Person, Repeat, Settings, Txn, TxnType } from '../domain/types';
import type { Snapshot } from '../lib/dataIO';
import { refreshCategoryColors } from '../domain/categories';
import { CASH_ACCOUNT, dropLoanCategories, SEED_CATEGORIES, withCash } from '../data/seed';
import { nowHHmm } from '../domain/dates';
import { dueOccurrences } from '../domain/repeat';

interface State {
  accounts: Account[]; categories: Category[]; txns: Txn[]; goals: Goal[]; budgets: Budget[];
  settings: Settings;
  repeats: Repeat[];
  /** Adds a repeat rule. Made from a transaction, that transaction is occurrence 0, so one is already done (the default); made from the Repeats screen, pass done: 0 so the first date is still due. */
  addRepeat: (r: Omit<Repeat, 'active' | 'done' | 'problem'> & { done?: number }) => void;
  /** Changes what future transactions will look like (amount, title, schedule). Past ones are not touched. */
  updateRepeat: (id: string, patch: Partial<Omit<Repeat, 'id'>>) => void;
  setRepeatActive: (id: string, active: boolean) => void;
  /** Deletes a rule. Transactions it already added stay, no longer linked to it. */
  removeRepeat: (id: string) => void;
  /** Adds every repeating transaction that has come due up to `today` (catching up after days away). Returns how many were added. */
  runRepeats: (today: string) => number;
  /** For a repeat that waits for you: adds its oldest due entry (optionally on another date or for another amount), skips it, or adds every due one at its own date. Returns how many were added. */
  takeDue: (id: string, today: string, mode: 'add' | 'skip' | 'all', o?: { date?: string; time?: string; amount?: number; note?: string; title?: string; categoryId?: string | null; accountId?: string; toAccountId?: string | null; type?: TxnType; tags?: string[] }) => number;
  /** Sets the limit for a category (null = overall) in one month, adding it or changing the existing one. */
  setBudget: (month: string, categoryId: string | null, amount: number) => void;
  removeBudget: (id: string) => void;
  /** Remembers the automatic-backup folder (null turns it off) and when the last copy was written. */
  setBackup: (folder: string | null, at?: string) => void;
  /** Copies the budgets of one month into another, leaving any the target month already has. Returns how many were added. */
  copyBudgets: (from: string, to: string) => number;
  /** Notifications received, newest first (kept to the latest 100). */
  notices: Notice[];
  /** Adds a notification unless one with the same id is already there. */
  addNotice: (n: Omit<Notice, 'read'> & { read?: boolean }) => void;
  markNoticesRead: () => void;
  /** Flips one notification between read and unread. */
  toggleNotice: (id: string) => void;
  removeNotice: (id: string) => void;
  /** Drops notifications older than 15 days. */
  pruneNotices: () => void;
  addAccount: (a: Omit<Account, "id" | "archived">) => string;
  setDefaultAccount: (id: string) => void;
  setReminder: (on: boolean, time?: string) => void;
  setAppLock: (on: boolean, after?: number) => void;
  /** Replace everything with a backup. */
  restore: (d: Snapshot) => void;
  /** Remove all accounts, transactions and goals; categories return to the defaults. */
  eraseAll: () => void;
  setTheme: (theme: Settings['theme']) => void;
  setCurrency: (code: string) => void;
  setUpiId: (upiId: string) => void;
  finishOnboarding: () => void;
  lastAddedCategory: { id: string; kind: "income" | "expense" } | null;
  addCategory: (c: Omit<Category, "id" | "custom">) => string;
  updateCategory: (id: string, patch: Partial<Omit<Category, "id">>) => void;
  deleteCategory: (id: string) => void;
  clearLastAddedCategory: () => void;
  /** Move a category up (-1) or down (1) among its siblings: top-level ones among top-level, subcategories within their parent. */
  moveCategory: (id: string, dir: -1 | 1) => void;
  addTxn: (t: Omit<Txn, "id">) => string;
  updateTxn: (id: string, t: Omit<Txn, "id">) => void;
  deleteTxn: (id: string) => void;
  /** Rename a tag on every transaction; renaming to an existing tag merges them. Pass '' to remove it. */
  renameTag: (from: string, to: string) => void;
  people: Person[]; ledger: LedgerEntry[];
  /** Adds a friend (or returns the existing one with the same name). */
  addPerson: (name: string) => string;
  removePerson: (id: string) => void;
  /** Saves a shared expense. payerId null means I paid; otherwise that friend paid and none of my accounts change. */
  saveSplitExpense: (a: { txn: Omit<Txn, 'id' | 'myShare' | 'paidBy'>; payerId: string | null; myShare: number; others: { personId: string; amount: number }[] }) => void;
  /** Money lent to (expense) or borrowed from (income) a friend. Moves an account but stays out of reports. */
  /** Records money received from (or paid to) a friend. Moves an account balance but is not income or expense. */
  /** Money handed to a friend (an Expense-type entry) or received from one (Income-type): moves the account and shows in their balance. Marked as a loan, so it stays out of reports and is drawn neutral in the list. */
  saveLoan: (a: { txn: Omit<Txn, 'id' | 'loanWith' | 'myShare' | 'paidBy'>; personId: string }) => void;
  settleUp: (a: { personId: string; amount: number; accountId: string; date: string }) => void;
  updateAccount: (id: string, patch: Partial<Omit<Account, "id" | "archived">>) => void;
  /** Hides an account from balances and pickers without deleting its history; restoring brings it back. */
  setAccountArchived: (id: string, archived: boolean) => void;
  /** Removes an account that has no history. Does nothing if any transaction or settle-up uses it. */
  deleteAccount: (id: string) => void;
}
/** Notifications are kept this many days, then removed. */
const NOTICE_DAYS = 15;
/** The app starts empty (only the default categories). Everything is saved on the device and reloaded on launch. */
export const useStore = create<State>()(persist((set, get) => ({
  accounts: [CASH_ACCOUNT], categories: SEED_CATEGORIES, txns: [], goals: [],
  budgets: [], repeats: [],
  addRepeat: r => set(s => ({ repeats: [...s.repeats, { done: 1, ...r, active: true }] })),
  updateRepeat: (id, patch) => set(s => ({ repeats: s.repeats.map(r => (r.id === id ? { ...r, ...patch } : r)) })),
  setRepeatActive: (id, active) => set(s => ({ repeats: s.repeats.map(r => (r.id === id ? { ...r, active, problem: undefined } : r)) })),
  removeRepeat: id => set(s => ({ repeats: s.repeats.filter(r => r.id !== id), txns: s.txns.map(x => (x.repeatId === id ? (({ repeatId, ...rest }) => rest)(x) : x)) })),
  runRepeats: today => {
    let added = 0;
    set(s => {
      const usable = (id: string | null) => !!id && s.accounts.some(a => a.id === id && !a.archived);
      const fresh: Txn[] = []; let changed = false;
      const repeats = s.repeats.map(r => {
        if (!r.active || !r.auto) return r;
        const due = dueOccurrences(r, today);
        if (!due.length) return r;
        if (!usable(r.accountId) || (r.type === 'transfer' && !usable(r.toAccountId))) { changed = true; return { ...r, active: false, problem: 'account' as const }; }
        changed = true;
        for (const { date } of due) fresh.push({ id: 't-' + Math.random().toString(36).slice(2, 8), type: r.type, amount: r.amount, date, time: r.time, title: r.title, categoryId: r.categoryId, accountId: r.accountId, toAccountId: r.toAccountId, note: r.note, ...(r.tags?.length ? { tags: r.tags } : {}), repeatId: r.id });
        return { ...r, done: r.done + due.length };
      });
      if (!changed) return s;
      added = fresh.length;
      return { repeats, txns: [...s.txns, ...fresh] };
    });
    return added;
  },
  takeDue: (id, today, mode, o) => {
    let added = 0;
    set(s => {
      const r = s.repeats.find(x => x.id === id); if (!r) return s;
      const due = dueOccurrences(r, today); if (!due.length) return s;
      const take = mode === 'all' ? due : [due[0]];
      const fresh: Txn[] = mode === 'skip' ? [] : take.map(({ date }) => ({ id: 't-' + Math.random().toString(36).slice(2, 8), type: mode === 'add' && o?.type ? o.type : r.type, amount: mode === 'add' && o?.amount ? o.amount : r.amount, date: mode === 'add' && o?.date ? o.date : date, time: mode === 'add' && o?.time ? o.time : r.time, title: mode === 'add' && o?.title ? o.title : r.title, categoryId: mode === 'add' && o?.categoryId !== undefined ? o.categoryId : r.categoryId, accountId: mode === 'add' && o?.accountId ? o.accountId : r.accountId, toAccountId: mode === 'add' && o?.toAccountId !== undefined ? o.toAccountId : r.toAccountId, note: mode === 'add' && o?.note !== undefined ? o.note : r.note, ...((mode === 'add' && o?.tags ? o.tags : r.tags)?.length ? { tags: mode === 'add' && o?.tags ? o.tags : r.tags } : {}), repeatId: r.id }));
      added = fresh.length;
      return { repeats: s.repeats.map(x => (x.id === id ? { ...x, done: x.done + take.length } : x)), txns: [...s.txns, ...fresh] };
    });
    return added;
  },
  setBudget: (month, categoryId, amount) => set(s => ({ budgets: s.budgets.some(b => b.month === month && b.categoryId === categoryId) ? s.budgets.map(b => (b.month === month && b.categoryId === categoryId ? { ...b, amount } : b)) : [...s.budgets, { id: 'b-' + Math.random().toString(36).slice(2, 8), month, categoryId, amount }] })),
  removeBudget: id => set(s => ({ budgets: s.budgets.filter(b => b.id !== id) })),
  setBackup: (folder, at) => set(s => ({ settings: { ...s.settings, backupFolder: folder ?? undefined, backupAt: folder ? at ?? s.settings.backupAt : undefined } })),
  copyBudgets: (from, to) => {
    const have = new Set(get().budgets.filter(b => b.month === to).map(b => b.categoryId)), add = get().budgets.filter(b => b.month === from && !have.has(b.categoryId));
    if (add.length) set(s => ({ budgets: [...s.budgets, ...add.map(b => ({ ...b, id: 'b-' + Math.random().toString(36).slice(2, 8), month: to }))] }));
    return add.length;
  },
  notices: [],
  addNotice: n => set(s => (s.notices.some(x => x.id === n.id) ? s : { notices: [{ read: false, ...n }, ...s.notices].filter(x => Date.now() - new Date(x.at).getTime() < NOTICE_DAYS * 864e5).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 100) })),
  markNoticesRead: () => set(s => (s.notices.some(x => !x.read) ? { notices: s.notices.map(x => (x.read ? x : { ...x, read: true })) } : s)),
  toggleNotice: id => set(s => ({ notices: s.notices.map(x => (x.id === id ? { ...x, read: !x.read } : x)) })),
  removeNotice: id => set(s => ({ notices: s.notices.filter(x => x.id !== id) })),
  pruneNotices: () => set(s => { const keep = s.notices.filter(n => Date.now() - new Date(n.at).getTime() < NOTICE_DAYS * 864e5); return keep.length === s.notices.length ? s : { notices: keep }; }),
  settings: { theme: 'system', dateFormat: 'DD MMM YYYY', weekStart: 'Mon', defaultAccountId: CASH_ACCOUNT.id, reminderOn: false, reminderTime: '21:00', onboarded: false },
  setAppLock: (on, after) => set(s => ({ settings: { ...s.settings, appLock: on, lockAfter: after ?? s.settings.lockAfter ?? 1 } })),
  setReminder: (on, time) => set(s => ({ settings: { ...s.settings, reminderOn: on, reminderTime: time ?? s.settings.reminderTime } })),
  restore: d => set(s => ({ budgets: d.budgets ?? [], repeats: d.repeats ?? [], people: d.people ?? [], ledger: d.ledger ?? [], accounts: withCash(d.accounts), categories: refreshCategoryColors(dropLoanCategories(d.categories)), txns: d.txns, goals: d.goals, settings: { ...s.settings, ...d.settings, theme: s.settings.theme, reminderOn: s.settings.reminderOn, reminderTime: s.settings.reminderTime, appLock: s.settings.appLock, lockAfter: s.settings.lockAfter, backupFolder: s.settings.backupFolder, backupAt: s.settings.backupAt, onboarded: true } })),
  eraseAll: () => set(s => ({ budgets: [], repeats: [], people: [], ledger: [], accounts: [CASH_ACCOUNT], txns: [], goals: [], categories: SEED_CATEGORIES, settings: { ...s.settings, defaultAccountId: CASH_ACCOUNT.id, upiId: '' } })),
  finishOnboarding: () => set(s => ({ settings: { ...s.settings, onboarded: true } })),
  setUpiId: upiId => set(s => ({ settings: { ...s.settings, upiId } })),
  setTheme: theme => set(s => ({ settings: { ...s.settings, theme } })),
  setCurrency: currency => set(s => ({ settings: { ...s.settings, currency } })),
  setDefaultAccount: id => set(s => ({ settings: { ...s.settings, defaultAccountId: id } })),
  lastAddedCategory: null,
  addCategory: c => { const id = "c-" + Math.random().toString(36).slice(2, 8); set(s => ({ categories: [...s.categories, { ...c, id, custom: true }], lastAddedCategory: { id, kind: c.kind } })); return id; },
  updateCategory: (id, patch) => set(s => ({ categories: s.categories.map(c => (c.id === id ? { ...c, ...patch } : c)) })),
  deleteCategory: id => set(s => ({ categories: s.categories.filter(c => c.id !== id), budgets: s.budgets.filter(b => b.categoryId !== id) })),
  clearLastAddedCategory: () => set({ lastAddedCategory: null }),
  moveCategory: (id, dir) => set(s => {
    const me = s.categories.find(c => c.id === id); if (!me) return s;
    const sibs = s.categories.filter(c => c.kind === me.kind && (c.parentId ?? null) === (me.parentId ?? null));
    const i = sibs.findIndex(c => c.id === id), other = sibs[i + dir]; if (!other) return s;
    const next = [...s.categories], a = next.findIndex(c => c.id === id), b = next.findIndex(c => c.id === other.id);
    [next[a], next[b]] = [next[b], next[a]];
    return { categories: next };
  }),
  addTxn: t => { const id = "t-" + Math.random().toString(36).slice(2, 8); set(s => ({ txns: [...s.txns, { ...t, id }] })); return id; },
  updateTxn: (id, t) => set(s => ({ ledger: s.txns.find(x => x.id === id)?.loanWith ? s.ledger.map(e => (e.txId === id ? { ...e, amount: Math.sign(e.amount) * t.amount, date: t.date, label: t.title } : e)) : s.ledger, txns: s.txns.map(x => (x.id === id ? { ...t, id, ...(x.loanWith ? { loanWith: x.loanWith, categoryId: x.categoryId } : {}), ...(x.paidBy ? { paidBy: x.paidBy, accountId: '' } : {}), ...(x.myShare !== undefined ? { myShare: Math.min(x.myShare, t.amount) } : {}) } : x)) })),
  people: [], ledger: [],
  addPerson: name => {
    const n = name.trim(), ex = get().people.find(p => p.name.toLowerCase() === n.toLowerCase()); if (ex) return ex.id;
    const id = 'p-' + Math.random().toString(36).slice(2, 8); set(s => ({ people: [...s.people, { id, name: n }] })); return id;
  },
  removePerson: id => set(s => (s.ledger.filter(e => e.personId === id).reduce((b, e) => b + e.amount, 0) !== 0 ? s : { people: s.people.filter(p => p.id !== id), ledger: s.ledger.filter(e => e.personId !== id) })),
  saveSplitExpense: ({ txn, payerId, myShare, others }) => {
    const rid = () => Math.random().toString(36).slice(2, 8), txId = 't-' + rid();
    const row = (personId: string, amount: number): LedgerEntry => ({ id: 'l-' + rid(), personId, amount, label: txn.title, date: txn.date, kind: 'split', meta: `Total ${money(txn.amount, get().settings.currency)}`, txId });
    const entries = payerId ? (myShare > 0 ? [row(payerId, -myShare)] : []) : others.filter(o => o.amount > 0).map(o => row(o.personId, o.amount));
    set(s => ({ txns: [...s.txns, { ...txn, id: txId, myShare, ...(payerId ? { paidBy: payerId, accountId: '' } : {}) }], ledger: [...s.ledger, ...entries] }));
  },
  saveLoan: ({ txn, personId }) => {
    const rid = Math.random().toString(36).slice(2, 8), txId = 't-' + rid;
    set(s => ({ txns: [...s.txns, { ...txn, id: txId, loanWith: personId }], ledger: [...s.ledger, { id: 'l-' + rid, personId, amount: txn.type === 'expense' ? txn.amount : -txn.amount, label: txn.title, date: txn.date, kind: 'loan', meta: txn.type === 'expense' ? 'Lent' : 'Borrowed', txId }] }));
  },
  settleUp: ({ personId, amount, accountId, date }) => set(s => {
    const bal = s.ledger.filter(e => e.personId === personId).reduce((b, e) => b + e.amount, 0), got = bal > 0;
    const rid = Math.random().toString(36).slice(2, 8), txId = 't-' + rid, name = s.people.find(p => p.id === personId)?.name ?? 'person', title = got ? `Received from ${name}` : `Paid to ${name}`;
    // The repayment is a Transactions row that moves the account; its ledger entry carries no accountId so the balance is not applied twice.
    return {
      txns: [...s.txns, { id: txId, type: got ? 'income' : 'expense', amount, date, time: nowHHmm(), title, categoryId: null, accountId, toAccountId: null, note: '', loanWith: personId, settled: true }],
      ledger: [...s.ledger, { id: 'l-' + rid, personId, amount: got ? -amount : amount, label: got ? 'Received' : 'Paid', date, kind: 'settle', meta: '', txId }],
    };
  }),
  renameTag: (from, to) => set(s => ({ txns: s.txns.map(x => (x.tags?.includes(from) ? { ...x, tags: [...new Set(x.tags.map(g => (g === from ? to : g)).filter(Boolean))] } : x)).map(x => (x.tags && !x.tags.length ? (({ tags, ...r }) => r)(x) : x)) })),
  deleteTxn: id => set(s => ({ txns: s.txns.filter(x => x.id !== id), ledger: s.ledger.filter(e => e.txId !== id) })),
  updateAccount: (id, patch) => set(s => ({ accounts: s.accounts.map(a => (a.id === id ? { ...a, ...patch } : a)) })),
  setAccountArchived: (id, archived) => set(s => {
    const accounts = s.accounts.map(a => (a.id === id ? { ...a, archived } : a));
    const cur = accounts.find(a => a.id === s.settings.defaultAccountId && !a.archived); // the default can't be an archived account
    const next = cur ?? accounts.find(a => !a.archived);
    return { accounts, settings: cur || !next ? s.settings : { ...s.settings, defaultAccountId: next.id } };
  }),
  deleteAccount: id => set(s => {
    if (s.txns.some(x => x.accountId === id || x.toAccountId === id) || s.ledger.some(e => e.accountId === id) || s.repeats.some(r => r.accountId === id || r.toAccountId === id)) return s;
    const accounts = s.accounts.filter(a => a.id !== id);
    const cur = accounts.find(a => a.id === s.settings.defaultAccountId && !a.archived), next = cur ?? accounts.find(a => !a.archived);
    return { accounts, settings: cur || !next ? s.settings : { ...s.settings, defaultAccountId: next.id } };
  }),
  addAccount: a => {
    const id = "a-" + Math.random().toString(36).slice(2, 8);
    set(s => {
      const cur = s.accounts.find(x => x.id === s.settings.defaultAccountId && !x.archived);
      return { accounts: [...s.accounts, { ...a, id, archived: false }], settings: cur ? s.settings : { ...s.settings, defaultAccountId: id } };
    });
    return id;
  },
}), {
  name: 'nithi-data', version: 7, migrate: (p) => { const d = p as { categories?: Category[]; accounts?: Account[]; settings?: Settings }; if (Array.isArray(d.accounts)) d.accounts = d.accounts.map(a => (a.icon === 'mc:currency-inr' ? { ...a, icon: 'mc:cash' } : a)); /* the cash icon is no longer a rupee sign */ if (d.settings) d.settings.onboarded = true; /* anyone with saved data has already set up the app */ if (Array.isArray(d.categories)) d.categories = refreshCategoryColors(dropLoanCategories(d.categories)); if (Array.isArray(d.accounts) && !d.accounts.length) { d.accounts = [CASH_ACCOUNT]; if (d.settings) d.settings.defaultAccountId = CASH_ACCOUNT.id; } return d as never; }, storage: createJSONStorage(() => deviceStorage),
  partialize: s => ({ people: s.people, ledger: s.ledger, accounts: s.accounts, categories: s.categories, txns: s.txns, goals: s.goals, budgets: s.budgets, repeats: s.repeats, settings: s.settings, notices: s.notices }),
}));
