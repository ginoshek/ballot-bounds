import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, search } from '../docs/solve.mjs';

test('same headline, three different verdicts', () => {
  assert.deepEqual(solve('100', '33 33 34').examples, [['33','33','34']]);
  assert.deepEqual(solve('101', '33 33 34').failure, {kind:'shortfall', limit:'100'});
  assert.deepEqual(solve('201', '33 33 34').examples, [['67','66','68'],['66','66','69']]);
});

test('a half rounds up, including the lower edge of a share shown as 100%', () => {
  assert.deepEqual(solve('8','13% 88%').examples,[['1','7']]);
  assert.deepEqual(solve('200','0 100').examples,[['0','200']]);
  assert.deepEqual(solve('200','1 100').examples,[['1','199']]);
  assert.deepEqual(solve('201','0 100').examples,[['1','200'],['0','201']]);
});

test('tiny ranges may have holes', () => {
  assert.deepEqual(search('97','103','50 50'), ['98','100','101','102','103']);
  assert.deepEqual(search('199999999','200000001','0.000001 100.000000'),['200000000']);
});

test('one vote separates three 30-digit totals that would collapse to one Number', () => {
  const n = 2n * 10n ** 29n;
  const [before, exact, after] = [n - 1n, n, n + 1n].map(String);
  const lower = '50.000001 50.000000';
  const upper = '50.000000 49.999999';

  // Both lower edges add to 100%. Each must be hit exactly.
  assert.deepEqual(search(before, after, lower), [exact]);
  const tally = solve(exact, lower);
  assert.equal(tally.status, 'unique');
  const halfStep = 10n ** 21n;
  assert.deepEqual(tally.examples, [[String(n/2n + halfStep), String(n/2n - halfStep)]]);
  for (const total of [before, after]) {
    assert.deepEqual(solve(total, lower).failure, {
      kind: 'excess', limit: String(BigInt(total) + 1n)
    });
  }

  // The same two edges are excluded when approached from below.
  assert.deepEqual(search(before, after, upper), []);
  for (const total of [before, exact, after]) {
    const missing = total === exact ? 2n : 1n;
    assert.deepEqual(solve(total, upper).failure, {
      kind: 'shortfall', limit: String(BigInt(total) - missing)
    });
  }
});
