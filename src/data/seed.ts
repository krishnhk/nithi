import type { Account, Category } from '../domain/types';

/** Default categories a new install starts with. */
export const SEED_CATEGORIES: Category[] = [
  { id: 'c-salary', kind: 'income', name: 'Salary', icon: 'briefcase', color: '#5FA320', parentId: null },
  { id: 'c-freelance', kind: 'income', name: 'Freelance', icon: 'monitor', color: '#0FA597', parentId: null },
  { id: 'c-food', kind: 'expense', name: 'Food', icon: 'coffee', color: '#E3920F', parentId: null },
  { id: 'c-food-groc', kind: 'expense', name: 'Groceries', icon: 'shopping-bag', color: '#E3920F', parentId: 'c-food' },
  { id: 'c-food-dine', kind: 'expense', name: 'Dining out', icon: 'coffee', color: '#E3920F', parentId: 'c-food' },
  { id: 'c-transport', kind: 'expense', name: 'Transportation', icon: 'truck', color: '#3B82E8', parentId: null },
  { id: 'c-shopping', kind: 'expense', name: 'Shopping', icon: 'shopping-bag', color: '#8B5CF6', parentId: null },
  { id: 'c-bills', kind: 'expense', name: 'Bills', icon: 'zap', color: '#DB4F83', parentId: null },
  { id: 'c-ent', kind: 'expense', name: 'Entertainment', icon: 'film', color: '#0FA597', parentId: null },
];

/** Lent / Borrowed categories were removed (no longer used): drop them from older saved data and backups. */
export const dropLoanCategories = (cats: Category[]): Category[] => cats.filter(c => !c.loan);

/** Every install starts with a Cash account so a transaction can be logged straight away. Its opening balance can be edited like any account. */
export const CASH_ACCOUNT: Account = { id: 'a-cash', name: 'Cash', type: 'Cash', institution: '', icon: 'mc:currency-inr', color: '#E3920F', opening: 0, archived: false };
/** Older data and backups with no account at all get the Cash account too. */
export const withCash = (accts: Account[]): Account[] => (accts.length ? accts : [CASH_ACCOUNT]);
