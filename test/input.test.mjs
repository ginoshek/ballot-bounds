import test from 'node:test';
import assert from 'node:assert/strict';
import { InputError, solve, search } from '../docs/solve.mjs';

test('counts are canonical decimal strings, even beyond Number precision', () => {
  for (const value of [0,5n,'','0','00','012',null,{},[],'1e4','0xF','2.0','+42','-42','1_000','1,000','1\n','１',' 2','1'.repeat(31),'9'.repeat(1e6)]) {
    assert.throws(() => solve(value,'50 50'), e => e instanceof InputError && e.field === 'total');
  }
  const huge = '9'.repeat(30);
  const last = solve(huge,'0.000000 100.000000');
  assert.equal(last.max[0], String(5n * 10n**21n - 1n));
  assert.equal(last.min[1], String(BigInt(huge) - BigInt(last.max[0])));
  assert.equal(solve(huge,'0.000001 100.000000').status,'none');
});

test('ambiguities and out-of-contract syntax fail before solving', () => {
  const bad = [[],null,false,{},50,'','\r\n\t','50', '50 50\x00', '50,50','0,2 99,8','0x10 84',
    '1e1 90','50. 50','05 95','-.1 100','+50 50','50\u200b 50','50\u00a050','２ 98','50 50%%',
    '0.1234567 99.8765433','NaN 100','0 100.000001','-1 101','0 101','Infinity 0','<b>0</b> 100',
    '50 50\u2028', '1 '.repeat(41),' '.repeat(1024)+'50 50','9'.repeat(1e6)];
  for (const value of bad) {
    assert.throws(() => solve('100',value), e => e.name === 'InputError' && e.field === 'shares');
  }
  assert.deepEqual(solve('2','\t50.00%\r\n 50 \n').labels, ['50.00%','50%']);
});

test('range search is inclusive, finite and preserves gaps', () => {
  assert.throws(() => search('97','1e2','50 50'), e => e.field === 'to');
  assert.throws(() => search('097','100','50 50'), e => e.field === 'from');
  assert.throws(() => search('10','9','50 50'), InputError);
  assert.throws(() => search('1','5001','50 50'), InputError);
  assert.throws(() => search('1','9','50,50'), InputError);
  assert.equal(search('1','5000','100 0').length, 5000);
  const n = '9'.repeat(30);
  assert.deepEqual(search(n,n,'50 50'),[n]);
  assert.deepEqual(search('3','3','50 50'),[]);
});
