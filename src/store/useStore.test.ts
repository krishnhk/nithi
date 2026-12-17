// Run: npm test   (the store runs for real; test/loader.mjs stubs only the native modules)
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { useStore } from './useStore';
import { balanceOf, totalBalance } from '../domain/calc';
import { personBalance } from '../domain/people';
import { parseBackup, toBackup } from '../lib/dataIO';
import type { Txn } from '../domain/types';

const mem = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };

const S = () => useStore.getState();
const txn = (o: Partial<Omit<Txn, 'id'>> = {}): Omit<Txn, 'id'> => ({ type: 'expense', amount: 100, date: '2027-01-10', time: '10:00', title: 't', categoryId: null, accountId: S().accounts[0].id, toAccountId: null, note: '', ...o });
const bal = (id: string) => balanceOf(S().accounts.find(a => a.id === id)!, S().txns, S().ledger);
const repeat = (o = {}) => ({ id: 'r1', freq: 'monthly' as const, every: 1, start: '2027-01-01', auto: true, type: 'expense' as const, amount: 500, time: '09:00', title: 'Rent', categoryId: null, accountId: S().accounts[0].id, toAccountId: null, note: '', ...o });

beforeEach(() => { S().eraseAll(); mem.clear(); useStore.setState({ people: [], ledger: [], repeats: [], notices: [] }); });

test('income and expense move the account balance, deleting reverses it', () => {
  const a = S().accounts[0].id, open = bal(a);
  S().addTxn(txn({ type: 'income', amount: 1000 }));
  const e = S().addTxn(txn({ amount: 250 }));
  assert.equal(bal(a), open + 750);
  S().deleteTxn(e);
  assert.equal(bal(a), open + 1000);
});

test('a transfer moves money between accounts and the total is unchanged', () => {
  const a = S().accounts[0].id, b = S().addAccount({ name: 'Bank', type: 'Savings account', opening: 0 } as never);
  const before = totalBalance(S().accounts, S().txns, S().ledger);
  S().addTxn(txn({ type: 'transfer', amount: 300, toAccountId: b }));
  assert.equal(bal(b), 300);
  assert.equal(bal(a), balanceOf(S().accounts.find(x => x.id === a)!, [], []) - 300);
  assert.equal(totalBalance(S().accounts, S().txns, S().ledger), before);
});

test('lending creates what a person owes, settling up clears it and moves the account back', () => {
  const a = S().accounts[0].id, p = S().addPerson('Asha'), open = bal(a);
  S().saveLoan({ txn: txn({ amount: 400, title: 'Loan' }), personId: p });
  assert.equal(personBalance(S().ledger, p), 400);
  assert.equal(bal(a), open - 400);
  S().settleUp({ personId: p, amount: 400, accountId: a, date: '2027-01-20' });
  assert.equal(personBalance(S().ledger, p), 0);
  assert.equal(bal(a), open);
});

test('borrowing is a negative balance, and deleting the loan removes its ledger entry', () => {
  const p = S().addPerson('Ravi');
  S().saveLoan({ txn: txn({ type: 'income', amount: 900 }), personId: p });
  assert.equal(personBalance(S().ledger, p), -900);
  S().deleteTxn(S().txns[0].id);
  assert.equal(S().ledger.length, 0);
});

test('a split paid by me records what each person owes me', () => {
  const x = S().addPerson('X'), y = S().addPerson('Y');
  S().saveSplitExpense({ txn: txn({ amount: 900, title: 'Dinner' }), payerId: null, myShare: 300, others: [{ personId: x, amount: 300 }, { personId: y, amount: 300 }] });
  assert.equal(personBalance(S().ledger, x), 300);
  assert.equal(personBalance(S().ledger, y), 300);
  assert.equal(S().txns[0].myShare, 300);
});

test('a split paid by a friend leaves my accounts alone and I owe my share', () => {
  const x = S().addPerson('X'), a = S().accounts[0].id, open = bal(a);
  S().saveSplitExpense({ txn: txn({ amount: 600 }), payerId: x, myShare: 200, others: [] });
  assert.equal(personBalance(S().ledger, x), -200);
  assert.equal(bal(a), open);
});

test('a person with a balance cannot be removed, a settled one can', () => {
  const p = S().addPerson('Asha');
  S().saveLoan({ txn: txn({ amount: 50 }), personId: p });
  S().removePerson(p);
  assert.equal(S().people.length, 1);
  S().settleUp({ personId: p, amount: 50, accountId: S().accounts[0].id, date: '2027-01-20' });
  S().removePerson(p);
  assert.equal(S().people.length, 0);
});

test('adding the same person twice (any case) gives one person', () => {
  assert.equal(S().addPerson('Asha'), S().addPerson(' asha '));
  assert.equal(S().people.length, 1);
});

test('an account with history cannot be deleted, an empty one can', () => {
  const b = S().addAccount({ name: 'Bank', type: 'Savings account', opening: 0 } as never);
  S().addTxn(txn({ accountId: b }));
  S().deleteAccount(b);
  assert.ok(S().accounts.some(a => a.id === b));
  S().deleteTxn(S().txns[0].id);
  S().deleteAccount(b);
  assert.ok(!S().accounts.some(a => a.id === b));
});

test('archiving the default account moves the default to another one', () => {
  const b = S().addAccount({ name: 'Bank', type: 'Savings account', opening: 0 } as never), def = S().settings.defaultAccountId;
  S().setAccountArchived(def, true);
  assert.equal(S().settings.defaultAccountId, b);
});

test('automatic repeats add what is due, once, and catch up missed months', () => {
  S().addRepeat({ ...repeat(), done: 0 });
  assert.equal(S().runRepeats('2027-03-15'), 3);
  assert.deepEqual(S().txns.map(t => t.date), ['2027-01-01', '2027-02-01', '2027-03-01']);
  assert.equal(S().runRepeats('2027-03-15'), 0); // running again adds nothing
  assert.equal(S().txns.length, 3);
});

test('a repeat that waits for you is not added by runRepeats, but takeDue adds or skips it', () => {
  S().addRepeat({ ...repeat({ auto: false }), done: 0 });
  assert.equal(S().runRepeats('2027-02-10'), 0);
  assert.equal(S().takeDue('r1', '2027-02-10', 'add', { amount: 650 }), 1);
  assert.equal(S().txns[0].amount, 650);
  assert.equal(S().takeDue('r1', '2027-02-10', 'skip'), 0);
  assert.equal(S().repeats[0].done, 2);
  assert.equal(S().txns.length, 1);
});

test('a repeat pauses itself when its account is archived', () => {
  const b = S().addAccount({ name: 'Bank', type: 'Savings account', opening: 0 } as never);
  S().addRepeat({ ...repeat({ accountId: b }), done: 0 });
  S().setAccountArchived(b, true);
  assert.equal(S().runRepeats('2027-02-10'), 0);
  assert.equal(S().repeats[0].active, false);
  assert.equal(S().repeats[0].problem, 'account');
});

test('removing a repeat keeps its transactions but unlinks them', () => {
  S().addRepeat({ ...repeat(), done: 0 });
  S().runRepeats('2027-01-05');
  S().removeRepeat('r1');
  assert.equal(S().repeats.length, 0);
  assert.equal(S().txns.length, 1);
  assert.equal(S().txns[0].repeatId, undefined);
});

test('backup round trip restores every figure', () => {
  const p = S().addPerson('Asha'), a = S().accounts[0].id;
  S().addTxn(txn({ type: 'income', amount: 5000, tags: ['pay'] }));
  S().saveLoan({ txn: txn({ amount: 400 }), personId: p });
  S().setBudget('2027-01', null, 3000);
  S().addRepeat({ ...repeat(), done: 0 });
  const text = toBackup({ accounts: S().accounts, categories: S().categories, txns: S().txns, goals: S().goals, settings: S().settings, people: S().people, ledger: S().ledger, budgets: S().budgets, repeats: S().repeats });
  const before = { bal: bal(a), owed: personBalance(S().ledger, p), n: S().txns.length };
  S().eraseAll();
  assert.equal(S().txns.length, 0);
  S().restore(parseBackup(text));
  assert.deepEqual({ bal: bal(a), owed: personBalance(S().ledger, p), n: S().txns.length }, before);
  assert.equal(S().budgets.length, 1);
  assert.equal(S().repeats.length, 1);
});

test('parseBackup rejects files that are not backups, with a readable message', () => {
  assert.throws(() => parseBackup('not json'), /not a valid nithi backup/);
  assert.throws(() => parseBackup('{"app":"other"}'), /not a nithi backup/);
  assert.throws(() => parseBackup('{"app":"nithi","accounts":[]}'), /not a nithi backup/);
});

test('data is saved on every change and loads back', async () => {
  S().addTxn(txn({ amount: 77, title: 'saved' }));
  await new Promise(r => setTimeout(r, 20));
  const saved = mem.get('nithi-data'); assert.ok(saved);
  assert.equal(JSON.parse(saved).state.txns[0].title, 'saved');
  useStore.setState({ txns: [] });
  mem.set('nithi-data', saved);
  await useStore.persist.rehydrate();
  assert.equal(S().txns[0].title, 'saved');
});

test('renaming a tag merges into an existing one and "" removes it', () => {
  S().addTxn(txn({ tags: ['a', 'b'] }));
  S().renameTag('a', 'b');
  assert.deepEqual(S().txns[0].tags, ['b']);
  S().renameTag('b', '');
  assert.equal(S().txns[0].tags, undefined);
});

test('budgets: setting twice changes the amount, copying skips existing ones', () => {
  S().setBudget('2027-01', null, 100); S().setBudget('2027-01', null, 200);
  assert.equal(S().budgets.length, 1); assert.equal(S().budgets[0].amount, 200);
  assert.equal(S().copyBudgets('2027-01', '2027-02'), 1);
  assert.equal(S().copyBudgets('2027-01', '2027-02'), 0);
});

test('amounts with paise are kept, and sums carry no floating-point dust', () => {
  const a = S().accounts[0].id, p = S().addPerson('Asha');
  S().addTxn(txn({ type: 'income', amount: 0.1 })); S().addTxn(txn({ type: 'income', amount: 0.2 }));
  assert.equal(bal(a) - S().accounts[0].opening, 0.3); // 0.1 + 0.2 is 0.30000000000000004 without rounding
  S().saveLoan({ txn: txn({ amount: 1500.5 }), personId: p });
  assert.equal(personBalance(S().ledger, p), 1500.5);
  S().settleUp({ personId: p, amount: 1000.25, accountId: a, date: '2027-01-20' });
  assert.equal(personBalance(S().ledger, p), 500.25);
});
