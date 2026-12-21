import test from 'node:test';
import assert from 'node:assert/strict';
import { solve } from '../docs/solve.mjs';

test('a trailing zero changes what the poll claims', () => {
  const p = solve('1000','41 37 23');
  assert.deepEqual(p.min, ['405','365','225']);
  assert.deepEqual(p.max, ['410','370','230']);
  assert.deepEqual(solve('1000','41.0 37 23').examples, [['410','365','225']]);
  assert.deepEqual(solve('1000','41.00 37.0 23').failure,{kind:'excess',limit:'1005'});
});

test('the tight lower bound can exceed the raw floor of a category', () => {
  const p = solve('1000','41 37 21');
  assert.deepEqual(p.min,['412','372','212']);
  assert.deepEqual(p.max,['414','374','214']);
  assert.deepEqual(solve('1000','50 49').failure,{kind:'shortfall',limit:'998'});
  assert.deepEqual(solve('3','50 50').failure,{kind:'gap',index:0,below:'1',above:'2'});
});

test('forty shares may add to 120% even with a valid vote tally', () => {
  const p = solve('40','3 '.repeat(40));
  assert.equal(p.status,'unique');
  assert.deepEqual(p.examples,[Array(40).fill('1')]);
  assert.ok(p.leaders.every(x => x.votes && !x.solo));
  assert.deepEqual(solve('1000','2 '.repeat(40)).failure,{kind:'shortfall',limit:'960'});
});

test('lower displayed share can win with mixed precision', () => {
  const p = solve('10000','33.3 33.4 33');
  assert.deepEqual(p.leaders.map(x=>x.solo), [false,true,true]);
  assert.equal(p.leaders[0].votes,null);
  assert.deepEqual(p.leaders[2].votes,['3325','3335','3340']);
  assert.equal(solve('1000','33.3 33.4 33').leaders[2].votes,null);
});

test('identical percentages stay separate and need not imply a tie', () => {
  const p = solve('201','50 50');
  assert.deepEqual(p.leaders.map(v=>v.votes),[['101','100'],['100','101']]);
  const q = solve('100','50 50');
  assert.equal(q.status,'unique');
  assert.ok(q.leaders.every(v=>v.votes && !v.solo));
});

test('several tallies are possible but all require a tie for first', () => {
  const poll = solve('203', '33 33 33');
  assert.equal(poll.status, 'multiple');
  assert.deepEqual(poll.min, ['67','67','67']);
  assert.deepEqual(poll.max, ['68','68','68']);
  // A sole winner would leave at most 68 + 67 + 67 = 202 votes.
  assert.equal(poll.leaders.length, 3);
  for (const [i, leader] of poll.leaders.entries()) {
    assert.equal(leader.solo, false);
    assert.equal(leader.votes[i], '68');
    assert.deepEqual(leader.votes.toSorted(), ['67','68','68']);
  }
});
