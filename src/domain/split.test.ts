// Run: node --test src/domain/split.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-ignore node resolves the .ts extension directly
import { equalSplit, weightedSplit, exactDiff } from './split.ts';

test('equal: 2000 with 3 friends is 500 each', () => assert.deepEqual(equalSplit(2000, 4), [500, 500, 500, 500]));
test('equal: leftover paise go to me', () => assert.deepEqual(equalSplit(1000, 3), [333.34, 333.33, 333.33]));
test('equal: decimals split exactly', () => assert.deepEqual(equalSplit(500.5, 2), [250.25, 250.25]));
test('equal: alone keeps everything', () => assert.deepEqual(equalSplit(750, 1), [750]));
test('shares: weights 2/1/1', () => assert.deepEqual(weightedSplit(1000, [2, 1, 1]), [500, 250, 250]));
test('shares: remainder goes to me and totals match', () => { const r = weightedSplit(100, [1, 1, 1]); assert.deepEqual(r, [33.34, 33.33, 33.33]); });
test('shares: weights are clamped to 1..9', () => assert.deepEqual(weightedSplit(100, [0, 20]), [10, 90]));
test('exact: decimals add up', () => assert.equal(exactDiff(100.1, [50.05, 50.05]), 0));
test('exact: diff is left, over, or zero', () => { assert.equal(exactDiff(500, [200, 100]), 200); assert.equal(exactDiff(500, [400, 200]), -100); assert.equal(exactDiff(500, [300, 200]), 0); });
