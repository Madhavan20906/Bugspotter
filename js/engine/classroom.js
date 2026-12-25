// A whole class at once: read a pasted table of answers, diagnose every student, and group them by rule.
import { UNKNOWN, diagnose, nextProblem, predict, rng } from './core.js';
import { readAnswer } from './worksheet.js';

export const SURE = 0.8;  // same bar as the single-student report: below this, ask one more problem first
export const MIN_ANSWERS = 3;

// The first ten problems of each topic's optimised worksheet in docs/EVAL.md (seed 2028), for teachers who want one to hand out.
export const CLASS_CHECK = {
  subtraction: ['2101 - 503', '1095 - 207', '3005 - 68', '716 - 598', '7100 - 5704', '2027 - 740', '117 - 58', '4004 - 3495', '16 - 4', '5051 - 956'],
  fractions: ['3/4 + 1/6', '1/2 × 1/2', '3/6 + 1/4', '1/2 × 1/3', '5/6 + 1/4', '1/2 × 2/3', '2/6 + 2/4', '1/3 × 2/3', '1/6 + 3/8', '2/3 × 2/3'],
  decimals: ['1.3 vs 1.303', '0.45 vs 0.6', '0.3 vs 0.4', '0.07 vs 0.5', '0.453 vs 0.45', '0.8 vs 0.75', '0.5 vs 0.8', '0.09 vs 0.1', '0.867 vs 0.869', '1.35 vs 1.4'],
};

/** Split pasted text into cells: tabs from a spreadsheet, otherwise semicolons or commas. */
function cells(text) {
  const lines = String(text).replace(/\r/g, '').split('\n').filter(l => l.trim());
  const sep = lines.some(l => l.includes('\t')) ? '\t' : lines.some(l => l.includes(';')) ? ';' : ',';
  const rows = lines.map(l => l.split(sep).map(c => c.trim().replace(/^"(.*)"$/, '$1').trim()));
  const width = Math.max(0, ...rows.map(r => r.length));
  return rows.map(r => [...r, ...Array(width - r.length).fill('')]);
}

/**
 * First row: problems. Each later row: a name, then that student's answers. The other way round works too.
 * Returns { problems, students: [{ name, obs, skipped }], unread: [{ name, problem, text }], error }.
 * An answer that can't be read is left out and listed in `unread`, never guessed at.
 */
export function readClass(dom, text) {
  let rows = cells(text);
  const fail = error => ({ problems: [], students: [], unread: [], error });
  if (rows.length < 2 || rows[0].length < 2) return fail('Paste a table: problems along the top, then one row for each student.');
  const readable = list => list.filter(c => dom.parse(c)).length;
  if (readable(rows.slice(1).map(r => r[0])) > readable(rows[0].slice(1))) rows = rows[0].map((_, i) => rows.map(r => r[i]));
  while (rows[0].length > 1 && rows.every(r => !r.at(-1))) rows = rows.map(r => r.slice(0, -1)); // stray empty columns
  const heads = rows[0].slice(1), problems = heads.map(h => dom.parse(h));
  const bad = problems.findIndex(p => !p);
  if (bad >= 0) return fail(heads[bad] ? `I can’t read “${heads[bad]}” as a problem (column ${bad + 2}).` : `Column ${bad + 2} has no problem at the top.`);
  if (problems.length < MIN_ANSWERS) return fail(`Use at least ${MIN_ANSWERS} problems.`);
  const unread = [];
  const students = rows.slice(1).map((r, i) => {
    const name = r[0] || `Student ${i + 1}`, obs = [];
    let skipped = 0;
    problems.forEach((problem, j) => {
      const text = r[j + 1];
      if (!text) { skipped++; return; }
      const answer = readAnswer(dom, text, problem);
      if (answer === null) unread.push({ name, problem, text });
      else obs.push({ problem, answer });
    });
    return { name, obs, skipped };
  });
  return { problems, students, unread, error: null };
}

/** Diagnose each student. kind: 'rule' | 'correct' | 'unsure' | 'unknown' | 'few'. */
export function diagnoseClass(dom, { problems, students }) {
  const correct = dom.hypotheses[0], pool = dom.pool();
  return students.map(s => {
    const score = s.obs.filter(o => dom.equal(predict(correct, o.problem), o.answer)).length;
    const out = { ...s, score, of: problems.length, post: null, top: null, next: null };
    if (s.obs.length < MIN_ANSWERS) return { ...out, kind: 'few' };
    const post = diagnose(dom, s.obs), top = post[0];
    const kind = top.id === UNKNOWN ? 'unknown' : top.p < SURE ? 'unsure' : top.id === 'correct' ? 'correct' : 'rule';
    return { ...out, post, top, kind, next: kind === 'unsure' ? nextProblem(dom, s.obs, pool) : null };
  });
}

const ORDER = ['rule', 'unsure', 'unknown', 'few', 'correct'];
/** Groups by reason: rules first, the most common at the top, students who need nothing last. */
export function groupByRule(results) {
  const m = new Map();
  for (const r of results) { const k = r.kind === 'rule' ? r.top.id : r.kind; (m.get(k) || m.set(k, []).get(k)).push(r); }
  return [...m].map(([key, students]) => ({ key, kind: students[0].kind, students }))
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || b.students.length - a.students.length);
}

/** Groups by mark, highest first: what the gradebook shows. */
export function groupByMark(results) {
  const m = new Map();
  for (const r of results) (m.get(r.score) || m.set(r.score, []).get(r.score)).push(r);
  return [...m].map(([score, students]) => ({ score, of: students[0].of, students, rules: new Set(students.filter(s => s.kind === 'rule').map(s => s.top.id)).size }))
    .sort((a, b) => b.score - a.score);
}

/** An invented class on the topic's ordinary worksheet, as the table a teacher would paste. */
const NAMES = ['Aarav', 'Aisha', 'Ben', 'Chen', 'Diya', 'Elif', 'Farid', 'Grace', 'Hana', 'Ishaan', 'Jonas', 'Kavya', 'Leo', 'Meera', 'Nadia', 'Omar', 'Priya', 'Rosa', 'Sam', 'Tara', 'Tom', 'Uma', 'Yusuf', 'Zoe'];
const HOLDS = {
  subtraction: { Meera: 'smaller-from-larger', Aarav: 'smaller-from-larger', Leo: 'smaller-from-larger', Hana: 'smaller-from-larger', Rosa: 'smaller-from-larger', Tom: 'borrow-no-decrement', Chen: 'borrow-no-decrement', Nadia: 'borrow-no-decrement', Yusuf: 'cant-take-write-zero', Grace: 'cant-take-write-zero', Omar: 'borrow-skip-zero', Diya: 'borrow-skip-zero', Jonas: 'borrow-stop-at-zero', Kavya: 'zero-minus-n-is-n' },
  fractions: { Meera: 'add-across', Aarav: 'add-across', Leo: 'add-across', Hana: 'add-across', Rosa: 'add-across', Tom: 'add-tops-multiply-bottoms', Chen: 'add-tops-multiply-bottoms', Nadia: 'add-tops-multiply-bottoms', Yusuf: 'keep-larger-denominator', Grace: 'lcd-no-scale', Omar: 'lcd-no-scale', Diya: 'multiply-common-denominator', Jonas: 'multiply-cross' },
  decimals: { Meera: 'longer-is-larger', Aarav: 'longer-is-larger', Leo: 'longer-is-larger', Hana: 'longer-is-larger', Rosa: 'longer-is-larger', Tom: 'shorter-is-larger', Chen: 'shorter-is-larger', Nadia: 'shorter-is-larger', Yusuf: 'reciprocal', Grace: 'zero-makes-small', Omar: 'money-thinking' },
};
const asTyped = (dom, a, p) => (dom.id === 'decimals' ? (a === '=' ? 'equal' : a === 'A' ? p.x : p.y) : dom.formatAnswer(a));
const askedAs = (dom, p) => (dom.id === 'decimals' ? `${p.x} vs ${p.y}` : dom.format(p).replace('−', '-'));

export function sampleClass(dom) {
  const r = rng(11), problems = dom.fixedTest;
  const rows = NAMES.map(name => {
    const h = dom.hypotheses.find(x => x.id === (HOLDS[dom.id][name] || 'correct'));
    const slipAt = ['Ben', 'Zoe', 'Chen'].includes(name) ? Math.floor(r() * problems.length) : -1;
    return [name, ...problems.map((p, i) => {
      if (name === 'Sam' && i >= 2) return ''; // handed in almost nothing
      let a = h.solve(p);
      if (i === slipAt) a = dom.id === 'subtraction' ? a + 1 : dom.id === 'fractions' ? { n: a.n + 1, d: a.d } : a === 'A' ? 'B' : 'A';
      return asTyped(dom, a, p);
    })];
  });
  return [['Student', ...problems.map(p => askedAs(dom, p))], ...rows].map(x => x.join('\t')).join('\n');
}
