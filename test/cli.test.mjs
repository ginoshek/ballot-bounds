import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../poll.mjs', import.meta.url));
const cli = (...args) => spawnSync(process.execPath, [file,...args], { encoding:'utf8', timeout:5000 });

test('a mathematically impossible tally is a successful computation', () => {
  const r = cli('101','33 33 34');
  assert.equal(r.status,0);
  assert.equal(r.stderr,'');
  assert.equal(JSON.parse(r.stdout).status,'none');
});

test('inclusive search returns sparse decimal strings', () => {
  const r = cli('97','103','50 50');
  assert.equal(r.status,0);
  assert.deepEqual(JSON.parse(r.stdout).totals, ['98','100','101','102','103']);
});

test('usage and input errors are distinct from no solution', () => {
  for (const args of [[], ['2','50 50.'], ['0','1','50 50'], ['1','2','3','4']]) {
    const r = cli(...args);
    assert.equal(r.status,2);
    assert.equal(r.stdout,'');
    assert.ok(r.stderr.includes('node poll.mjs'));
    assert.ok(!r.stderr.includes('file://'));
  }
});
