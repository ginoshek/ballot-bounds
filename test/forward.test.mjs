// Small polls admit an independent oracle. Enumerate actual ballots first.
// Integer counts here are small enough that every intermediate is exact in Number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { solve } from '../docs/solve.mjs';

function* split(n, k) {
  if (k === 1) { yield [n]; return; }
  for (let i = 0; i <= n; i++) {
    for (const rest of split(n - i, k - 1)) yield [i,...rest];
  }
}

function show(x, n, d) {
  const units = x * 100 * 10 ** d;
  const rounded = Math.floor(units / n) + (2 * (units % n) >= n ? 1 : 0);
  return (rounded / 10 ** d).toFixed(d);
}

function dictionary(n, digits) {
  const cases = new Map();
  for (const votes of split(n,digits.length)) {
    const key = votes.map((v,i) => show(v,n,digits[i])).join(' ');
    if (!cases.has(key)) cases.set(key, []);
    cases.get(key).push(votes);
  }
  return cases;
}

function check(n, text, matches) {
  const got = solve(String(n), text);
  assert.equal(got.status, matches.length > 1 ? 'multiple' : matches.length ? 'unique' : 'none');
  if (!matches.length) return;
  const valid = new Set(matches.map(v => v.join(' ')));
  assert.equal(got.examples.length, Math.min(2,matches.length));
  assert.equal(new Set(got.examples.map(v=>v.join(' '))).size, got.examples.length);
  for (const votes of got.examples) assert.ok(valid.has(votes.join(' ')));
  for (const [i, lead] of got.leaders.entries()) {
    const values = matches.map(v => v[i]);
    assert.equal(got.min[i], String(Math.min(...values)));
    assert.equal(got.max[i], String(Math.max(...values)));
    const best = matches.some(v => v[i] === Math.max(...v));
    const alone = matches.some(v => v.every((x,j) => i === j || x < v[i]));
    assert.equal(Boolean(lead.votes), best);
    assert.equal(lead.solo, alone);
    if (best) {
      assert.ok(valid.has(lead.votes.join(' ')));
      const votes = lead.votes.map(Number);
      assert.ok(votes.every((x,j) => i===j || (alone ? x<votes[i] : x<=votes[i])));
    }
  }
}

test('all small compositions round forward to exactly the predicted solution sets', t => {
  let rows = 0;
  for (const digits of [[0,0,0],[0,1,2],[1,1,0,0],[0,0]]) {
    const limit = digits.length === 2 ? 210 : digits.length === 3 ? 20 : 10;
    for (let n = 1; n <= limit; n++) {
      const cases = dictionary(n,digits);
      for (const [text, matches] of cases) {
        check(n,text,matches);
        rows++;
      }
      const mid = digits.map(d => Math.floor(100/digits.length).toFixed(d)).join(' ');
      check(n, mid, cases.get(mid) ?? []);
      rows++;
    }
  }
  t.diagnostic(rows + ' forward comparisons');
});

test('compare adjacent feasible and infeasible headlines with three groups', () => {
  for (const n of [7, 16, 31, 100, 101, 201]) {
    const cases = dictionary(n,[0,0,0]);
    for (let a = 0; a <= 100; a+=4) {
      for (let b = 0; b <= 100-a; b+=4) {
        const c = 100-a-b;
        for (const x of [c-1,c,c+1]) {
          if (x<0 || x>100) continue;
          const text = [a,b,x].join(' ');
          check(n,text,cases.get(text) ?? []);
        }
      }
    }
  }
});
