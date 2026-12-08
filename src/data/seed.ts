import type { Account, Category, Goal, Txn } from '../domain/types';

/** Development sample data. Balances at 1 Dec are the openings; December totals reconcile to ₹78,000. */
export const SEED_ACCOUNTS: Account[] = [
  { id: 'a-hdfc', name: 'HDFC Savings', type: 'Savings account', institution: 'HDFC Bank', icon: 'mc:bank', color: '#2B6CB0', opening: 4000, archived: false },
  { id: 'a-sbi', name: 'SBI Savings', type: 'Savings account', institution: 'State Bank of India', icon: 'mc:bank', color: '#1B7F47', opening: 22000, archived: false },
  { id: 'a-cash', name: 'Cash Wallet', type: 'Cash', institution: '', icon: 'dollar-sign', color: '#D08A2E', opening: 2500, archived: false },
  { id: 'a-digi', name: 'Digital Wallet', type: 'Digital wallet', institution: '', icon: 'smartphone', color: '#9B5DB0', opening: 2500, archived: false },
];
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
type Row = [string, Txn['type'], number, string, string, string, string | null, string, string | null, string?];
const rows: Row[] = [
  ['t1', 'income', 55000, '2026-12-01', '09:00', 'Monthly salary', 'c-salary', 'a-hdfc', null],
  ['t2', 'expense', 1000, '2026-12-01', '08:10', 'Metro recharge', 'c-transport', 'a-digi', null],
  ['t3', 'expense', 1200, '2026-12-01', '11:30', 'Electricity bill', 'c-bills', 'a-sbi', null],
  ['t4', 'expense', 2400, '2026-12-02', '18:20', 'Grocery run', 'c-food-groc', 'a-hdfc', null, 'Weekly stock-up'],
  ['t5', 'transfer', 2000, '2026-12-02', '', 'ATM cash withdrawal', null, 'a-hdfc', 'a-cash'],
  ['t6', 'expense', 1000, '2026-12-02', '07:45', 'Broadband internet', 'c-bills', 'a-hdfc', null],
  ['t7', 'expense', 650, '2026-12-03', '13:15', 'Team lunch', 'c-food-dine', 'a-cash', null],
  ['t8', 'expense', 2600, '2026-12-03', '19:40', 'Clothing', 'c-shopping', 'a-hdfc', null],
  ['t9', 'income', 8000, '2026-12-04', '16:05', 'Logo design — invoice #14', 'c-freelance', 'a-sbi', null],
  ['t10', 'expense', 650, '2026-12-04', '07:30', 'Fuel', 'c-transport', 'a-hdfc', null],
  ['t11', 'expense', 1450, '2026-12-05', '21:10', 'Dinner delivery', 'c-food-dine', 'a-hdfc', null],
  ['t12', 'expense', 700, '2026-12-05', '18:00', 'Movie tickets', 'c-ent', 'a-hdfc', null],
  ['t13', 'expense', 1000, '2026-12-06', '10:25', 'Vegetables and fruit', 'c-food-groc', 'a-hdfc', null],
  ['t14', 'expense', 350, '2026-12-06', '09:50', 'Auto ride', 'c-transport', 'a-cash', null],
  ['t15', 'expense', 1400, '2026-12-06', '15:30', 'Phone accessories', 'c-shopping', 'a-hdfc', null],
  ['t16', 'expense', 800, '2026-12-06', '00:05', 'Streaming subscriptions', 'c-ent', 'a-hdfc', null],
  ['t17', 'expense', 800, '2026-12-07', '08:20', 'Mobile recharge', 'c-bills', 'a-sbi', null],
];
export const SEED_TXNS: Txn[] = rows.map(([id, type, amount, date, time, title, categoryId, accountId, toAccountId, note]) =>
  ({ id, type, amount, date, time, title, categoryId, accountId, toAccountId, note: note ?? '' }));
export const SEED_GOALS: Goal[] = [
  { id: 'g1', name: 'Emergency fund', target: 300000, saved: 120000, targetDate: '2027-06-30', description: 'Six months of essential expenses' },
  { id: 'g2', name: 'New laptop', target: 90000, saved: 25000, targetDate: '2027-03-31', description: '' },
];

/** Older saved data and backups predate the Lent / Borrowed categories: add them when missing. */
export const ensureLoanCategories = (cats: Category[]): Category[] => [...cats, ...SEED_CATEGORIES.filter(c => c.loan && !cats.some(x => x.id === c.id))];
