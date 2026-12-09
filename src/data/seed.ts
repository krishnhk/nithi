import type { Account, Category } from '../domain/types';

/** Default categories a new install starts with. */
export const SEED_CATEGORIES: Category[] = [
  { id: 'c-salary', kind: 'income', name: 'Salary', icon: 'briefcase', color: '#1B7F47', parentId: null },
  { id: 'c-freelance', kind: 'income', name: 'Freelance', icon: 'monitor', color: '#5C8F3A', parentId: null },
  { id: 'c-food', kind: 'expense', name: 'Food', icon: 'coffee', color: '#D08A2E', parentId: null },
  { id: 'c-food-groc', kind: 'expense', name: 'Groceries', icon: 'shopping-bag', color: '#D08A2E', parentId: 'c-food' },
  { id: 'c-food-dine', kind: 'expense', name: 'Dining out', icon: 'coffee', color: '#D08A2E', parentId: 'c-food' },
  { id: 'c-transport', kind: 'expense', name: 'Transportation', icon: 'truck', color: '#2B6CB0', parentId: null },
  { id: 'c-shopping', kind: 'expense', name: 'Shopping', icon: 'shopping-bag', color: '#9B5DB0', parentId: null },
  { id: 'c-bills', kind: 'expense', name: 'Bills', icon: 'zap', color: '#8A7A2E', parentId: null },
  { id: 'c-ent', kind: 'expense', name: 'Entertainment', icon: 'film', color: '#2A9D8F', parentId: null },
];

/** Lent / Borrowed categories were removed (no longer used): drop them from older saved data and backups. */
export const dropLoanCategories = (cats: Category[]): Category[] => cats.filter(c => !c.loan);

/** Every install starts with a Cash account so a transaction can be logged straight away. Its opening balance can be edited like any account. */
export const CASH_ACCOUNT: Account = { id: 'a-cash', name: 'Cash', type: 'Cash', institution: '', icon: 'mc:currency-inr', color: '#D08A2E', opening: 0, archived: false };
/** Older data and backups with no account at all get the Cash account too. */
export const withCash = (accts: Account[]): Account[] => (accts.length ? accts : [CASH_ACCOUNT]);
