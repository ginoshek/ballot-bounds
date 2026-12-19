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
