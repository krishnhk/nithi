import type { Category } from '../domain/types';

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
  { id: 'c-lend', kind: 'expense', name: 'Lent', icon: 'arrow-up-right', color: '#6B7A99', parentId: null, loan: true },
  { id: 'c-borrow', kind: 'income', name: 'Borrowed', icon: 'arrow-down-left', color: '#6B7A99', parentId: null, loan: true },
];

/** Older saved data and backups predate the Lent / Borrowed categories: add them when missing. */
export const ensureLoanCategories = (cats: Category[]): Category[] => [...cats, ...SEED_CATEGORIES.filter(c => c.loan && !cats.some(x => x.id === c.id))];
