import test from 'node:test';
import assert from 'node:assert/strict';
import { niceStep } from './axis';

test('axis steps are round numbers and always cover the data', () => {
  for (const v of [1, 7, 99, 840, 12056, 97000, 154321, 2500000, 0]) {
    const step = niceStep(v);
    assert.ok(step * 4 >= v, `${v} fits`);
    assert.ok([1, 2, 2.5, 5].includes(step / 10 ** Math.floor(Math.log10(step))), `${step} is round`);
  }
});
test('typical amounts', () => {
  assert.equal(niceStep(97000), 25000);   // 25k 50k 75k 1L
  assert.equal(niceStep(12056), 5000);    // 5k 10k 15k 20k
  assert.equal(niceStep(154321), 50000);
});
