// Run: node --test src/domain/repeat.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-ignore node resolves the .ts extension directly
import { occurrence, dueOccurrences, nextDate, describe } from './repeat.ts';

const m = (start: string, extra = {}) => ({ freq: 'monthly' as const, every: 1, start, done: 0, ...extra });

test('monthly on the 31st lands on the last day of shorter months', () => {
  assert.deepEqual([0, 1, 2, 3].map(k => occurrence(m('2027-01-31'), k)), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
});
test('monthly keeps the original day after a short month', () => assert.equal(occurrence(m('2027-01-30'), 2), '2027-03-30'));
test('last day option', () => assert.deepEqual([0, 1, 2].map(k => occurrence(m('2027-01-31', { lastDay: true }), k)), ['2027-01-31', '2027-02-28', '2027-03-31']));
test('leap day yearly falls back to 28 Feb', () => assert.deepEqual([0, 1, 4].map(k => occurrence({ freq: 'yearly', every: 1, start: '2028-02-29', done: 0 }, k)), ['2028-02-29', '2029-02-28', '2032-02-29']));
test('weekly every 2 weeks', () => assert.equal(occurrence({ freq: 'weekly', every: 2, start: '2027-01-04', done: 0 }, 2), '2027-02-01'));
test('daily crosses the year', () => assert.equal(occurrence({ freq: 'daily', every: 1, start: '2026-12-30', done: 0 }, 3), '2027-01-02'));
test('catch up after 3 months gives 3 dated entries', () => {
  assert.deepEqual(dueOccurrences(m('2027-01-01', { done: 1 }), '2027-04-15').map(x => x.date), ['2027-02-01', '2027-03-01', '2027-04-01']);
});
test('nothing is due before the next date', () => assert.deepEqual(dueOccurrences(m('2027-01-01', { done: 1 }), '2027-01-31'), []));
test('a second run adds nothing once done is advanced', () => assert.deepEqual(dueOccurrences(m('2027-01-01', { done: 4 }), '2027-04-15'), []));
test('ends after N times', () => assert.deepEqual(dueOccurrences(m('2027-01-01', { done: 1, endCount: 3 }), '2027-12-31').map(x => x.date), ['2027-02-01', '2027-03-01']));
test('ends on a date', () => assert.deepEqual(dueOccurrences(m('2027-01-01', { done: 1, endDate: '2027-03-01' }), '2027-12-31').map(x => x.date), ['2027-02-01', '2027-03-01']));
test('cap stops a runaway rule', () => assert.equal(dueOccurrences({ freq: 'daily', every: 1, start: '2000-01-01', done: 0 }, '2027-01-01').length, 366));
test('next date is null after the end', () => assert.equal(nextDate(m('2027-01-01', { done: 3, endCount: 3 })), null));
test('describe', () => {
  assert.equal(describe(m('2027-01-01')), 'Every month on the 1st');
  assert.equal(describe(m('2027-01-22', { every: 3 })), 'Every 3 months on the 22nd');
  assert.equal(describe({ freq: 'weekly', every: 1, start: '2027-01-04' }), 'Every Monday');
  assert.equal(describe({ freq: 'yearly', every: 1, start: '2027-03-05' }), 'Every year on 5 Mar');
});
