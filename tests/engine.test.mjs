import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, nextProblem, UNKNOWN, rng } from '../js/engine/core.js';
import { domains } from '../js/engine/domains.js';
import { run } from '../js/engine/subtraction.js';

const S = domains.subtraction, Fr = domains.fractions, D = domains.decimals;
const solve = (dom, id, p) => dom.hypotheses.find(h => h.id === id).solve(p);

test('correct subtraction matches arithmetic on the whole pool', () => {
  for (const p of S.pool()) assert.equal(solve(S, 'correct', p), p.top - p.bottom, S.format(p));
});

test('subtraction bugs reproduce their textbook answers', () => {
  const P = s => S.parse(s);
  assert.equal(solve(S, 'smaller-from-larger', P('83-44')), 41);
  assert.equal(solve(S, 'borrow-no-decrement', P('83-44')), 49);
  assert.equal(solve(S, 'borrow-stop-at-zero', P('102-39')), 163); // exactly 100 too big
  assert.equal(solve(S, 'zero-minus-n-is-n', P('50-23')), 33);
  assert.equal(solve(S, 'zero-minus-n-is-zero', P('50-23')), 30);
  assert.equal(solve(S, 'n-minus-zero-is-zero', P('885-205')), 600);
  assert.equal(solve(S, 'cant-take-write-zero', P('83-44')), 40);
  assert.equal(solve(S, 'quit-when-bottom-ends', P('647-45')), 2);
  assert.equal(solve(S, 'borrow-skip-zero', P('300-4')), 206);
  assert.equal(solve(S, 'zero-is-ten', P('300-4')), 2106); // student writes "10" in the tens column
});

test('trace marks the crossed-out digits', () => {
  const { cols } = run(102, 39);
  assert.deepEqual(cols.map(c => c.marks), [[], [9], [0]]);
  assert.equal(cols[0].plus10, true);
});

test('fraction and decimal bugs', () => {
  const add = Fr.parse('1/2+1/3');
  assert.ok(Fr.equal(solve(Fr, 'correct', add), { n: 5, d: 6 }));
  assert.ok(Fr.equal(solve(Fr, 'add-across', add), { n: 2, d: 5 }));
  assert.ok(Fr.equal(solve(Fr, 'multiply-cross', Fr.parse('1/2×1/3')), { n: 3, d: 2 }));
  assert.ok(Fr.equal(solve(Fr, 'add-across', Fr.parse('1/2×1/3')), { n: 1, d: 6 }), 'bug only touches +');
  const p = D.parse('0.45 vs 0.6');
  assert.equal(solve(D, 'correct', p), 'B');
  assert.equal(solve(D, 'longer-is-larger', p), 'A');
  assert.equal(solve(D, 'money-thinking', D.parse('0.453 vs 0.45')), '=');
  assert.equal(solve(D, 'reciprocal', D.parse('0.3 vs 0.4')), 'A');
});

for (const dom of Object.values(domains)) {
  test(`${dom.id}: adaptive diagnosis finds every bug with no slips`, () => {
    const pool = dom.pool();
    for (const h of dom.hypotheses) {
      const obs = [];
      for (let i = 0; i < 12; i++) {
        const p = nextProblem(dom, obs, pool);
        if (!p) break;
        obs.push({ problem: p, answer: h.solve(p) });
        if (diagnose(dom, obs)[0].p > 0.95) break;
      }
      const top = diagnose(dom, obs)[0];
      assert.equal(top.id, h.id, `${h.id} after ${obs.length}`);
    }
  });
}

test('answers no rule explains are reported as an unknown pattern', () => {
  const r = rng(3);
  const obs = S.fixedTest.map(p => ({ problem: p, answer: p.top - p.bottom + 1 + Math.floor(r() * 50) }));
  assert.equal(diagnose(S, obs)[0].id, UNKNOWN);
});

test('one slip does not flip a correct student into a bug', () => {
  const obs = S.fixedTest.map((p, i) => ({ problem: p, answer: p.top - p.bottom + (i === 4 ? 10 : 0) }));
  assert.equal(diagnose(S, obs)[0].id, 'correct');
});
