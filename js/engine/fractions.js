// Fraction addition and multiplication. Answers compare by value, so 2/4 and 1/2 are the same answer.
import { int, pick, rng } from './core.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a / gcd(a, b)) * b;
const F = (n, d) => ({ n, d });

const correct = ({ a, b, c, d, op }) => (op === '+' ? F(a * d + c * b, b * d) : F(a * c, b * d));
// Each bug rewrites only the operation it misunderstands; the other one stays correct.
const on = (op, f) => p => (p.op === op ? f(p) : correct(p));

const H = (id, name, solve, rule, story, fix) => ({ id, name, solve, rule, story, fix });

export const hypotheses = [
  H('correct', 'Correct procedure', correct, 'Adds with a common denominator; multiplies tops and bottoms.', 'The standard rules.', 'Nothing to fix.'),
  H('add-across', 'Adds tops and adds bottoms', on('+', ({ a, b, c, d }) => F(a + c, b + d)),
    'For a/b + c/d writes (a + c)/(b + d).',
    'Whole-number thinking: a fraction looks like two whole numbers, so adding means adding both. It even matches the multiplication rule’s “do it to the tops and bottoms”.',
    'Estimate first: 1/2 + 1/3 should be more than 1/2, but 2/5 is less than 1/2. The sum can’t be smaller than one of its parts.'),
  H('keep-larger-denominator', 'Adds tops, keeps the larger bottom', on('+', ({ a, b, c, d }) => F(a + c, Math.max(b, d))),
    'Adds the numerators and keeps the larger denominator without converting.',
    'Half-remembers “you need the same denominator” and picks one rather than making one.',
    'Draw both fractions on the same bar. Pieces of different sizes can’t be counted together until they are cut the same size.'),
  H('add-tops-multiply-bottoms', 'Adds tops, multiplies bottoms', on('+', ({ a, b, c, d }) => F(a + c, b * d)),
    'Makes the common denominator b × d but doesn’t scale the numerators.',
    'Remembers the first step of finding a common denominator and skips the second.',
    'Ask what 1/2 is in sixths. If 1/2 = 3/6, the top has to change too.'),
  H('lcd-no-scale', 'Common bottom, unchanged tops', on('+', ({ a, b, c, d }) => F(a + c, lcm(b, d))),
    'Finds the lowest common denominator but leaves the numerators as they were.',
    'Treats renaming a fraction as changing only its label.',
    'Equivalent fractions: show 1/3 = 2/6 with a fraction wall. Changing the bottom forces a change to the top.'),
  H('multiply-common-denominator', 'Common bottom before multiplying', on('×', ({ a, b, c, d }) => { const L = lcm(b, d); return F((a * L / b) * (c * L / d), L); }),
    'Converts to a common denominator, multiplies the numerators and keeps that denominator.',
    'Over-applies the addition procedure: “fractions need the same bottom first”.',
    'Area model: 1/2 of 1/3 is one small piece out of six, and a common denominator never appears.'),
  H('multiply-cross', 'Cross-multiplies', on('×', ({ a, b, c, d }) => F(a * d, b * c)),
    'For a/b × c/d writes (a × d)/(b × c).',
    'Mixes up multiplication with the “keep, change, flip” rule for division or with cross-multiplying to compare.',
    'Estimate: 1/2 × 1/3 should be smaller than 1/2. Then name each rule with the operation it belongs to.'),
];

// a + b and b + a are the same problem (likewise ×), so asking one counts as asking both.
export const problemKey = p => `${p.op}:${[`${p.a}/${p.b}`, `${p.c}/${p.d}`].sort().join(',')}`;
const parse = s => {
  if (/\d\s+\d/.test(s)) return null; // “1 1/2 + 1/3”: closing the gap would turn it into 11/2
  const m = String(s).replace(/\s/g, '').replace(/[*xX]/, '×').match(/^(\d+)\/(\d+)([+×])(\d+)\/(\d+)$/);
  if (!m) return null;
  const [a, b, op, c, d] = [Number(m[1]), Number(m[2]), m[3], Number(m[4]), Number(m[5])];
  return b && d ? { a, b, op, c, d } : null;
};

export const fixedTest = ['1/2+1/3', '2/5+1/5', '1/4+1/2', '3/4+1/8', '2/3+1/6', '1/2×1/3', '2/3×3/4', '1/4×2/5', '3/5×1/2', '1/3+1/4'].map(parse);

function generate(r) {
  const b = int(r, 2, 9), d = r() < 0.25 ? b : int(r, 2, 9);
  return { a: int(r, 1, b - 1), b, op: r() < 0.6 ? '+' : '×', c: int(r, 1, d - 1), d };
}

export function pool(seed = 7, size = 200) {
  const r = rng(seed), out = [...fixedTest], seen = new Set(out.map(problemKey));
  while (out.length < size) { const p = generate(r); if (!seen.has(problemKey(p))) { seen.add(problemKey(p)); out.push(p); } }
  return out;
}

const val = f => f.n / f.d;
// The self-check may only approve an answer that is actually right. A size estimate can rule an
// answer out, but it can't prove one, so a wrong answer that passes the estimate gets an exact check.
export function check(p, answer) {
  const right = correct(p), ok = answer.n * right.d === right.n * answer.d;
  const big = Math.max(p.a / p.b, p.c / p.d), small = Math.min(p.a / p.b, p.c / p.d), v = val(answer);
  const proper = p.a < p.b && p.c < p.d;
  if (p.op === '+') {
    if (v <= big + 1e-9) return `Check: ${fmt(answer)} is not bigger than both fractions you added. A sum of two positive amounts must be.`;
    if (ok) return `Check: the sum (${fmt(answer)}) is bigger than both parts. That’s a good sign.`;
    const L = lcm(p.b, p.d);
    return `Check: ${fmt(answer)} is bigger than both parts, but size alone can’t prove it. Rewrite both with the same bottom: ${p.a * L / p.b}/${L} + ${p.c * L / p.d}/${L}. Add the tops. Do you get ${fmt(answer)}?`;
  }
  if (proper && v >= small - 1e-9) return `Check: ${fmt(answer)} is not smaller than ${p.a}/${p.b} and ${p.c}/${p.d}. Taking a part of a part should shrink it.`;
  if (ok && proper) return `Check: multiplying by a fraction smaller than 1 made it smaller. That’s a good sign.`;
  return `Check: a part of a part means multiplying the tops (${p.a} × ${p.c}) and the bottoms (${p.b} × ${p.d}). Do you get ${fmt(answer)}?`;
}

const fmt = f => (f.d === 1 ? String(f.n) : `${f.n}/${f.d}`);
const simplify = f => { const g = gcd(f.n, f.d) || 1; return F(f.n / g, f.d / g); };

export const domain = {
  id: 'fractions',
  name: 'Adding and multiplying fractions',
  short: 'Fractions',
  hypotheses,
  wrongDensity: 1 / 20,
  equal: (x, y) => x && y && x.n * y.d === y.n * x.d,
  key: f => fmt(simplify(f)),
  problemKey,
  parse,
  parseAnswer: s => {
    // “1 1/2” is one and a half, so read mixed numbers before anything drops the space.
    const mixed = String(s).trim().match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (mixed) {
      const [w, n, d] = mixed.slice(1).map(Number);
      return d ? { ...F(w * d + n, d), whole: w } : null; // keep the whole part, to show the answer as written
    }
    const m = String(s).trim().match(/^(\d+)(?:\s*\/\s*(\d+))?$/);
    if (!m) return null;
    const d = m[2] === undefined ? 1 : Number(m[2]);
    return d ? F(Number(m[1]), d) : null;
  },
  format: p => `${p.a}/${p.b} ${p.op} ${p.c}/${p.d}`,
  formatAnswer: f => fmt(simplify(f)),
  cost: p => p.b + p.d,
  fixedTest,
  pool,
  check,
  random: seed => generate(rng(seed)),
  source: 'Ashlock, Error Patterns in Computation; Ni & Zhou (2005)',
};
