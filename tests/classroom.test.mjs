import { test } from 'node:test';
import assert from 'node:assert/strict';
import { domains } from '../js/engine/domains.js';
import { CLASS_CHECK, diagnoseClass, groupByMark, groupByRule, readClass, sampleClass } from '../js/engine/classroom.js';

const S = domains.subtraction, Fr = domains.fractions, D = domains.decimals;
const answers = c => c.students.map(s => [s.name, s.obs.map(o => o.answer), s.skipped]);

test('a class table is read from tabs, commas or semicolons', () => {
  const want = [['Meera', [41, 45, 47], 0], ['Tom', [49, 45], 1]];
  for (const sep of ['\t', ',', ';']) {
    const text = [['Student', '83-44', '52 - 17', '71−38'], ['Meera', '41', '45', '47'], ['Tom', '49', '', '45']].map(r => r.join(sep)).join('\r\n');
    const c = readClass(S, text);
    assert.equal(c.error, null);
    assert.deepEqual(answers(c), want);
  }
});

test('a table with students along the top gives the same class', () => {
  const across = readClass(S, 'Student,83-44,52-17,71-38\nMeera,41,45,47\nTom,49,45,43');
  const down = readClass(S, 'Problem,Meera,Tom\n83-44,41,49\n52-17,45,45\n71-38,47,43');
  assert.deepEqual(answers(down), answers(across));
});

test('an empty corner cell and stray empty columns are fine', () => {
  const c = readClass(S, '\t83-44\t52-17\t71-38\t\nMeera\t41\t45\t47\t\n\t49\t45\t43\t');
  assert.equal(c.error, null);
  assert.deepEqual(c.students.map(s => s.name), ['Meera', 'Student 2']);
});

test('answers that can’t be read are listed, not guessed; bad tables say why', () => {
  const c = readClass(Fr, 'Student,1/2+1/3,1/4+1/2,2/5+1/5\nMeera,2/5,02-May,3/10');
  assert.deepEqual(c.unread.map(u => [u.name, u.text]), [['Meera', '02-May']]);
  assert.equal(c.students[0].obs.length, 2);
  assert.match(readClass(S, 'Student,83-44,hello,71-38\nMeera,41,45,47').error, /hello.*column 3/);
  assert.match(readClass(S, 'Student,83-44,52-17\nMeera,41,45').error, /at least 3 problems/);
  assert.match(readClass(S, '').error, /Paste a table/);
  assert.equal(diagnoseClass(Fr, c)[0].kind, 'few');
});

test('sample classes: same mark, different rules, and every rule holder is placed correctly', () => {
  const sub = diagnoseClass(S, readClass(S, sampleClass(S)));
  const three = groupByMark(sub).find(g => g.score === 3);
  assert.equal(three.students.length, 10);
  assert.equal(three.rules, 3);
  assert.equal(groupByRule(sub)[0].key, 'smaller-from-larger');
  assert.equal(groupByRule(sub).at(-1).kind, 'correct');
  for (const dom of Object.values(domains)) {
    const c = readClass(dom, sampleClass(dom));
    assert.equal(c.error, null);
    assert.deepEqual(c.unread, []);
    const r = diagnoseClass(dom, c);
    assert.equal(groupByRule(r).reduce((n, g) => n + g.students.length, 0), 24);
    assert.equal(groupByMark(r).reduce((n, g) => n + g.students.length, 0), 24);
    assert.equal(r.find(s => s.name === 'Sam').kind, 'few');
    assert.ok(groupByMark(r).some(g => g.rules > 1) || dom.id === 'decimals');
  }
});

test('the class worksheet can be read, has no repeats, and tells every single rule apart', () => {
  for (const dom of Object.values(domains)) {
    const ps = CLASS_CHECK[dom.id].map(t => dom.parse(t));
    assert.ok(ps.every(Boolean), dom.id);
    assert.equal(new Set(ps.map(dom.problemKey)).size, 10);
    const sig = dom.hypotheses.filter(h => !h.parts).map(h => ps.map(p => dom.key(h.solve(p))).join('|'));
    assert.equal(new Set(sig).size, sig.length, dom.id);
  }
});
