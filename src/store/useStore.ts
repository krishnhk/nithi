import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { deviceStorage } from './storage';
import type { Account, Category, Goal, Settings, Txn } from '../domain/types';
import type { Snapshot } from '../lib/dataIO';
import { SEED_CATEGORIES } from '../data/seed';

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
  /** Mark everything a friend owes as paid back. */
  settleFriend: (name: string) => void;
  updateAccount: (id: string, patch: Partial<Omit<Account, "id" | "archived">>) => void;
}
/** The app starts empty (only the default categories). Everything is saved on the device and reloaded on launch. */
export const useStore = create<State>()(persist((set, get) => ({
  accounts: [], categories: SEED_CATEGORIES, txns: [], goals: [],
  settings: { theme: 'system', dateFormat: 'DD MMM YYYY', weekStart: 'Mon', defaultAccountId: '', reminderOn: false, reminderTime: '21:00' },
  setReminder: (on, time) => set(s => ({ settings: { ...s.settings, reminderOn: on, reminderTime: time ?? s.settings.reminderTime } })),
  restore: d => set(s => ({ accounts: d.accounts, categories: d.categories, txns: d.txns, goals: d.goals, settings: { ...s.settings, ...d.settings, theme: s.settings.theme, reminderOn: s.settings.reminderOn, reminderTime: s.settings.reminderTime } })),
  eraseAll: () => set(s => ({ accounts: [], txns: [], goals: [], categories: SEED_CATEGORIES, settings: { ...s.settings, defaultAccountId: '' } })),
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
  updateTxn: (id, t) => set(s => ({ txns: s.txns.map(x => (x.id === id ? { ...t, id } : x)) })),
  settleFriend: name => set(s => ({ txns: s.txns.map(t => t.split?.some(x => x.name === name && !x.settled) ? { ...t, split: t.split.map(x => (x.name === name ? { ...x, settled: true } : x)) } : t) })),
  deleteTxn: id => set(s => ({ txns: s.txns.filter(x => x.id !== id) })),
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
  name: 'nithi-data', version: 1, storage: createJSONStorage(() => deviceStorage),
  partialize: s => ({ accounts: s.accounts, categories: s.categories, txns: s.txns, goals: s.goals, settings: s.settings }),
}));

