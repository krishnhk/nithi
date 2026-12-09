import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { deviceStorage } from './storage';
import type { Account, Category, Goal, LedgerEntry, Person, Settings, Txn } from '../domain/types';
import type { Snapshot } from '../lib/dataIO';
import { ensureLoanCategories, SEED_CATEGORIES } from '../data/seed';
import { dueRows, personBalance } from '../domain/people';

interface State {
  accounts: Account[]; categories: Category[]; txns: Txn[]; goals: Goal[];
  settings: Settings;
  addAccount: (a: Omit<Account, "id" | "archived">) => string;
  setDefaultAccount: (id: string) => void;
  setReminder: (on: boolean, time?: string) => void;
  /** Replace everything with a backup. */
  restore: (d: Snapshot) => void;
  /** Remove all accounts, transactions and goals; categories return to the defaults. */
  eraseAll: () => void;
  setTheme: (theme: Settings['theme']) => void;
  setUpiId: (upiId: string) => void;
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
  people: Person[]; ledger: LedgerEntry[];
  /** Adds a friend (or returns the existing one with the same name). */
  addPerson: (name: string) => string;
  removePerson: (id: string) => void;
  /** Saves a shared expense. payerId null means I paid; otherwise that friend paid and none of my accounts change. */
  saveSplitExpense: (a: { txn: Omit<Txn, 'id' | 'myShare' | 'paidBy'>; payerId: string | null; myShare: number; others: { personId: string; amount: number }[] }) => void;
  /** Money lent to (expense) or borrowed from (income) a friend. Moves an account but stays out of reports. */
  saveLoan: (a: { txn: Omit<Txn, 'id' | 'loanWith' | 'myShare' | 'paidBy'>; personId: string }) => void;
  /** Records money received from (or paid to) a friend. Moves an account balance but is not income or expense. */
  settleUp: (a: { personId: string; amount: number; accountId: string; date: string }) => void;
  /** A manual due. `amount` is signed: positive means they owe me. Never touches accounts or reports. */
  addDue: (a: { personId: string; amount: number; label: string; date: string }) => string;
  editDue: (id: string, patch: { amount: number; label: string; date: string }) => void;
  /** Removes the due together with its payments. */
  deleteDue: (id: string) => void;
  /** Records money paid against specific dues (or oldest first when `allocations` is omitted). Anything beyond the dues is a general settle. */
  receivePayment: (a: { personId: string; amount: number; accountId: string; date: string; allocations?: { dueId: string; amount: number }[] }) => void;
  undoPayment: (id: string) => void;
  updateAccount: (id: string, patch: Partial<Omit<Account, "id" | "archived">>) => void;
}
/** The app starts empty (only the default categories). Everything is saved on the device and reloaded on launch. */
export const useStore = create<State>()(persist((set, get) => ({
  accounts: [], categories: SEED_CATEGORIES, txns: [], goals: [],
  settings: { theme: 'system', dateFormat: 'DD MMM YYYY', weekStart: 'Mon', defaultAccountId: '', reminderOn: false, reminderTime: '21:00' },
  setReminder: (on, time) => set(s => ({ settings: { ...s.settings, reminderOn: on, reminderTime: time ?? s.settings.reminderTime } })),
  restore: d => set(s => ({ people: d.people ?? [], ledger: d.ledger ?? [], accounts: d.accounts, categories: ensureLoanCategories(d.categories), txns: d.txns, goals: d.goals, settings: { ...s.settings, ...d.settings, theme: s.settings.theme, reminderOn: s.settings.reminderOn, reminderTime: s.settings.reminderTime } })),
  eraseAll: () => set(s => ({ people: [], ledger: [], accounts: [], txns: [], goals: [], categories: SEED_CATEGORIES, settings: { ...s.settings, defaultAccountId: '', upiId: '' } })),
  setUpiId: upiId => set(s => ({ settings: { ...s.settings, upiId } })),
  setTheme: theme => set(s => ({ settings: { ...s.settings, theme } })),
  setDefaultAccount: id => set(s => ({ settings: { ...s.settings, defaultAccountId: id } })),
  lastAddedCategory: null,
  addCategory: c => { const id = "c-" + Math.random().toString(36).slice(2, 8); set(s => ({ categories: [...s.categories, { ...c, id, custom: true }], lastAddedCategory: { id, kind: c.kind } })); return id; },
  updateCategory: (id, patch) => set(s => ({ categories: s.categories.map(c => (c.id === id ? { ...c, ...patch } : c)) })),
  deleteCategory: id => set(s => ({ categories: s.categories.filter(c => c.id !== id) })),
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
    const row = (personId: string, amount: number): LedgerEntry => ({ id: 'l-' + rid(), personId, amount, label: txn.title, date: txn.date, kind: 'split', meta: `Total ₹${txn.amount.toLocaleString('en-IN')}`, txId });
    const entries = payerId ? (myShare > 0 ? [row(payerId, -myShare)] : []) : others.filter(o => o.amount > 0).map(o => row(o.personId, o.amount));
    set(s => ({ txns: [...s.txns, { ...txn, id: txId, myShare, ...(payerId ? { paidBy: payerId, accountId: '' } : {}) }], ledger: [...s.ledger, ...entries] }));
  },
  saveLoan: ({ txn, personId }) => {
    const rid = Math.random().toString(36).slice(2, 8), txId = 't-' + rid;
    set(s => ({ txns: [...s.txns, { ...txn, id: txId, loanWith: personId }], ledger: [...s.ledger, { id: 'l-' + rid, personId, amount: txn.type === 'expense' ? txn.amount : -txn.amount, label: txn.title, date: txn.date, kind: 'loan', meta: txn.type === 'expense' ? 'Lent' : 'Borrowed', txId }] }));
  },
  settleUp: ({ personId, amount, accountId, date }) => set(s => {
    const bal = s.ledger.filter(e => e.personId === personId).reduce((b, e) => b + e.amount, 0), got = bal > 0;
    return { ledger: [...s.ledger, { id: 'l-' + Math.random().toString(36).slice(2, 8), personId, amount: got ? -amount : amount, label: got ? 'Received' : 'Paid', date, kind: 'settle', meta: '', accountId }] };
  }),
  addDue: ({ personId, amount, label, date }) => { const id = 'l-' + Math.random().toString(36).slice(2, 8); set(s => ({ ledger: [...s.ledger, { id, personId, amount, label: label.trim() || 'Due', date, kind: 'due', meta: 'Added by you' }] })); return id; },
  editDue: (id, { amount, label, date }) => set(s => ({ ledger: s.ledger.map(e => (e.id === id && e.kind === 'due' ? { ...e, amount: Math.sign(e.amount) * amount, label: label.trim() || e.label, date } : e)) })),
  deleteDue: id => set(s => ({ ledger: s.ledger.filter(e => e.id !== id && e.applyTo !== id) })),
  receivePayment: ({ personId, amount, accountId, date, allocations }) => set(s => {
    const rid = () => 'l-' + Math.random().toString(36).slice(2, 8), bal = personBalance(s.ledger, personId), got = bal > 0, rows = dueRows(s.ledger, personId).filter(r => !r.done && (r.due.amount > 0) === got);
    const plan: { dueId?: string; amount: number }[] = []; let rest = amount;
    if (allocations) allocations.forEach(a => { if (a.amount > 0) { plan.push({ dueId: a.dueId, amount: a.amount }); rest -= a.amount; } });
    else rows.forEach(r => { const x = Math.min(rest, r.left); if (x > 0) { plan.push({ dueId: r.due.id, amount: x }); rest -= x; } });
    if (rest > 0) plan.push({ amount: rest });
    const sign = got ? -1 : 1;
    return { ledger: [...s.ledger, ...plan.map((x): LedgerEntry => ({ id: rid(), personId, amount: sign * x.amount, label: got ? 'Received' : 'Paid', date, kind: 'settle', meta: '', accountId, ...(x.dueId ? { applyTo: x.dueId } : {}) }))] };
  }),
  undoPayment: id => set(s => ({ ledger: s.ledger.filter(e => !(e.id === id && e.kind === 'settle')) })),
  deleteTxn: id => set(s => ({ txns: s.txns.filter(x => x.id !== id), ledger: s.ledger.filter(e => e.txId !== id) })),
  updateAccount: (id, patch) => set(s => ({ accounts: s.accounts.map(a => (a.id === id ? { ...a, ...patch } : a)) })),
  addAccount: a => {
    const id = "a-" + Math.random().toString(36).slice(2, 8);
    set(s => {
      const cur = s.accounts.find(x => x.id === s.settings.defaultAccountId && !x.archived);
      return { accounts: [...s.accounts, { ...a, id, archived: false }], settings: cur ? s.settings : { ...s.settings, defaultAccountId: id } };
    });
    return id;
  },
}), {
  name: 'nithi-data', version: 2, migrate: (p, v) => { const d = p as { categories?: Category[] }; if (v < 2 && Array.isArray(d.categories)) d.categories = ensureLoanCategories(d.categories); return d as never; }, storage: createJSONStorage(() => deviceStorage),
  partialize: s => ({ people: s.people, ledger: s.ledger, accounts: s.accounts, categories: s.categories, txns: s.txns, goals: s.goals, settings: s.settings }),
}));

