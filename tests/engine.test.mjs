import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnose, nextProblem, exposers, UNKNOWN, rng } from '../js/engine/core.js';
import { domains } from '../js/engine/domains.js';
import { run, HOME_SHEET, REAL_ERRORS, ADDED_AFTER_CHECK } from '../js/engine/subtraction.js';
import { reportHTML } from '../js/ui/report.js';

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
        if (obs.length >= 3 && diagnose(dom, obs)[0].p > 0.95) break; // same stopping rule as the app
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

test('real errors on 431 − 163: the added rules explain 594 and 278, nothing invents 269', () => {
  const p = REAL_ERRORS.problem;
  assert.deepEqual(REAL_ERRORS.answers, [332, 278, 594, 269]); // 378 is a prediction, not a published answer
  assert.equal(solve(S, 'correct', p), 268);
  assert.equal(solve(S, 'smaller-from-larger', p), 332);
  assert.equal(solve(S, 'adds-instead', p), 594);
  assert.equal(solve(S, 'borrow-no-decrement-once', p), 278);
  // The first borrow here is from the hundreds, so forgetting it makes the answer 100 too big, not 10.
  assert.equal(solve(S, 'borrow-no-decrement-once', { top: 106, bottom: 70 }), 136);
  assert.equal(solve(S, 'correct', { top: 106, bottom: 70 }), 36);
  assert.equal(solve(S, 'borrow-no-decrement', p), 378);
  const explains = (a, hs) => hs.some(h => h.id !== 'correct' && h.solve(p) === a);
  const before = S.hypotheses.filter(h => !(h.parts || [h.id]).some(id => ADDED_AFTER_CHECK.includes(id)));
  assert.deepEqual(REAL_ERRORS.answers.map(a => explains(a, before)), [true, false, false, false]);
  assert.deepEqual(REAL_ERRORS.answers.map(a => explains(a, S.hypotheses)), [true, true, true, false]);
});

test('"adds instead" is never paired and its working is addition with carries', () => {
  assert.equal(S.hypotheses.filter(h => h.parts?.includes('adds-instead')).length, 0);
  assert.ok(!S.hypotheses.some(h => h.id === 'borrow-from-leftmost+borrow-no-decrement-once'), 'contradictory pay-back rules are not paired');
  const { cols } = run(95, 37, { add: true });
  assert.equal(cols[1].carry, 1);
  assert.ok(cols.every(c => c.marks.length === 0), 'no borrow marks in an addition');
});

test('adding carries like a student would', () => {
  assert.equal(solve(S, 'adds-instead', S.parse('95-37')), 132);
});

test('the self-check never approves a wrong answer', () => {
  const approves = /good sign|it works/i;
  for (const dom of Object.values(domains)) {
    const pool = dom.pool();
    for (const h of dom.hypotheses.slice(1)) for (const p of exposers(dom, h.id, pool)) {
      assert.ok(!approves.test(dom.check(p, h.solve(p))), `${dom.id} ${h.id} ${dom.format(p)}`);
    }
  }
  assert.match(Fr.check(Fr.parse('1/2+1/3'), { n: 5, d: 6 }), /good sign/);
  assert.doesNotMatch(Fr.check(Fr.parse('1/2+1/3'), { n: 2, d: 3 }), /good sign/); // keep-larger-denominator
  assert.doesNotMatch(Fr.check(Fr.parse('1/2×1/2'), solve(Fr, 'multiply-common-denominator', Fr.parse('1/2×1/2'))), /good sign/);
});

test('reordered problems count as the same problem', () => {
  assert.equal(Fr.problemKey(Fr.parse('1/2+1/3')), Fr.problemKey(Fr.parse('1/3+1/2')));
  assert.equal(Fr.problemKey(Fr.parse('1/2×1/3')), Fr.problemKey(Fr.parse('1/3×1/2')));
  assert.notEqual(Fr.problemKey(Fr.parse('1/2+1/3')), Fr.problemKey(Fr.parse('1/2×1/3')));
  assert.equal(D.problemKey(D.parse('0.4 vs 0.35')), D.problemKey(D.parse('0.35 vs 0.4')));
  assert.notEqual(S.problemKey(S.parse('83-44')), S.problemKey(S.parse('44-83') || { top: 44, bottom: 83 }));
  for (const dom of [Fr, D]) {
    const pool = dom.pool();
    assert.equal(new Set(pool.map(dom.problemKey)).size, pool.length, `${dom.id} pool has no reordered repeats`);
    const first = dom.fixedTest[0];
    const swapped = dom.id === 'fractions' ? { ...first, a: first.c, b: first.d, c: first.a, d: first.b } : { x: first.y, y: first.x };
    for (const h of dom.hypotheses) {
      const next = nextProblem(dom, [{ problem: first, answer: h.solve(first) }], [swapped, ...pool]);
      assert.notEqual(next, swapped, `${dom.id} ${h.id} asked the same problem reordered`);
    }
  }
});

const sheetWith = (id, k) => { // the fixed worksheet with the rule used on the first k problems that expose it, correct after that
  let n = 0;
  return S.fixedTest.map(p => { const w = solve(S, id, p), c = solve(S, 'correct', p); return { problem: p, answer: w !== c && n++ < k ? w : c }; });
};

test('a rule used only some of the time is found, not dismissed as slips', () => {
  for (const k of [3, 4, 6]) {
    const top = diagnose(S, sheetWith('smaller-from-larger', k))[0];
    assert.equal(top.id, 'smaller-from-larger', `used ${k} times`);
    assert.ok(top.sometimes > 0.5, 'and is marked as sometimes used');
  }
  assert.ok(diagnose(S, sheetWith('smaller-from-larger', 99))[0].sometimes < 0.5, 'a consistent student is not');
});

test('the report never gives an all-clear without the evidence for it', () => {
  const report = obs => reportHTML(S, obs, diagnose(S, obs));
  const easy = ['647-45', '885-205', '8305-3'].map(S.parse).map(p => ({ problem: p, answer: p.top - p.bottom }));
  assert.match(report(easy), /Not enough evidence yet/);
  assert.doesNotMatch(report(easy), /No misconception found/);
  assert.match(report(sheetWith('smaller-from-larger', 0)), /No misconception found/);
  assert.match(report(sheetWith('smaller-from-larger', 3)), /Used only some of the time/);
});

test('both students on the home page get a confident, correct diagnosis', () => {
  for (const id of ['smaller-from-larger', 'borrow-no-decrement']) {
    const obs = HOME_SHEET.map(p => ({ problem: p, answer: solve(S, id, p) }));
    const top = diagnose(S, obs)[0];
    assert.equal(top.id, id);
    assert.ok(top.p > 0.9, `${id} ${top.p}`);
    assert.equal(obs.filter(o => o.answer === solve(S, 'correct', o.problem)).length, 3);
  }
});
