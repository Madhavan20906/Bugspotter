// Which decimal is larger? Answers: 'A' (first), 'B' (second) or '=' (equal).
import { int, rng } from './core.js';

const parts = s => { const [w, f = ''] = s.split('.'); return { w: Number(w), f }; };
const cmp = (x, y) => (x > y ? 'A' : x < y ? 'B' : '=');
// Whole parts decide first in every rule; the misconceptions live in the decimal part.
const byWhole = f => ({ x, y }) => { const X = parts(x), Y = parts(y); return X.w !== Y.w ? cmp(X.w, Y.w) : f(X.f, Y.f, x, y); };
const asInt = s => Number(s || '0');

const correct = ({ x, y }) => cmp(Number(x), Number(y));
const longer = byWhole((a, b) => cmp(asInt(a), asInt(b)));

const H = (id, name, solve, rule, story, fix) => ({ id, name, solve, rule, story, fix });

export const hypotheses = [
  H('correct', 'Understands place value', correct, 'Compares tenths first, then hundredths, then thousandths.', 'The standard reasoning.', 'Nothing to fix.'),
  H('longer-is-larger', 'Longer is larger', longer,
    'Reads the digits after the point as a whole number, so 0.45 > 0.6 because 45 > 6.',
    'Whole-number thinking: with whole numbers more digits always means bigger. This is the most common decimal misconception found in schools.',
    'Fill in zeros so both have the same length: 0.45 vs 0.60. Now compare hundredths: 45 vs 60.'),
  H('shorter-is-larger', 'Shorter is larger', byWhole((a, b) => (a.length !== b.length ? cmp(b.length, a.length) : cmp(asInt(a), asInt(b)))),
    'Thinks more decimal places means smaller pieces, so 0.4 > 0.45.',
    'Half-learned that hundredths are smaller than tenths, then applied it to whole numbers rather than to each digit.',
    'Shade both on a hundred-square: 0.4 is 40 small squares, 0.45 is 45.'),
  H('reciprocal', 'Reciprocal thinking', byWhole((a, b) => (a.length !== b.length ? cmp(b.length, a.length) : cmp(asInt(b), asInt(a)))),
    'Treats 0.3 like 1/3 and 0.4 like 1/4, so 0.3 > 0.4.',
    'Links decimals to fractions but reads each decimal digit as a denominator: bigger bottom, smaller piece.',
    'Write 0.3 as 3/10 and 0.4 as 4/10: same-size pieces, so 4 of them beats 3.'),
  H('zero-makes-small', 'Zero makes it small', byWhole((a, b) => {
    const za = a.startsWith('0'), zb = b.startsWith('0');
    return za !== zb ? (za ? 'B' : 'A') : cmp(asInt(a), asInt(b));
  }),
    'Knows that a zero straight after the point makes a decimal small, otherwise uses “longer is larger”.',
    'A patch on longer-is-larger that fixes the cases the student has been corrected on, so the misconception is harder to spot.',
    'Pair 0.5 with 0.45 (no zeros involved). This rule picks 0.45. Then pad to 0.50 vs 0.45.'),
  H('money-thinking', 'Money thinking', ({ x, y }) => cmp(Math.trunc(Number(x) * 100 + 1e-9), Math.trunc(Number(y) * 100 + 1e-9)),
    'Only looks at two decimal places, like money, so 0.453 and 0.45 look equal.',
    'Everyday decimals are mostly prices, which stop at cents.',
    'Use a measuring context (metres and millimetres) where the third decimal place matters.'),
];

// x vs y and y vs x are the same comparison.
export const problemKey = p => [p.x, p.y].sort().join('|');
const parse = s => {
  const m = String(s).replace(/\s/g, '').match(/^(\d+\.\d+|\d+)(?:,|vs|or|\|)(\d+\.\d+|\d+)$/i);
  return m && m[1] !== m[2] ? { x: m[1], y: m[2] } : null;
};

export const fixedTest = ['0.45 vs 0.6', '0.3 vs 0.4', '0.07 vs 0.5', '0.8 vs 0.75', '0.453 vs 0.45', '0.2 vs 0.25', '0.62 vs 0.618', '0.09 vs 0.1', '1.35 vs 1.4', '0.506 vs 0.56'].map(parse);

function generate(r) {
  const dec = () => {
    const n = int(r, 1, 3);
    let f = '';
    for (let i = 0; i < n; i++) f += i === n - 1 ? int(r, 1, 9) : (r() < 0.3 ? 0 : int(r, 0, 9));
    return f;
  };
  const w = r() < 0.8 ? 0 : int(r, 1, 3);
  let a = dec(), b = dec();
  if (r() < 0.3) b = a.slice(0, Math.max(1, a.length - 1)) + int(r, 1, 9); // near-miss pairs
  return a === b ? null : { x: `${w}.${a}`, y: `${w}.${b}` };
}

export function pool(seed = 7, size = 200) {
  const r = rng(seed), out = [...fixedTest], seen = new Set(out.map(problemKey));
  while (out.length < size) { const p = generate(r); if (p && !seen.has(problemKey(p))) { seen.add(problemKey(p)); out.push(p); } }
  return out;
}

const pad = (s, n) => { const { w, f } = parts(s); return `${w}.${f.padEnd(n, '0')}`; };
export function check(p) {
  const n = Math.max(parts(p.x).f.length, parts(p.y).f.length);
  return `Check: give both the same number of decimal places: ${pad(p.x, n)} and ${pad(p.y, n)}. Now compare them like whole numbers.`;
}

const LABEL = { A: 'first', B: 'second', '=': 'equal' };
export const domain = {
  id: 'decimals',
  name: 'Comparing decimals',
  short: 'Decimals',
  hypotheses,
  wrongDensity: 1 / 2,
  equal: (a, b) => a === b,
  key: a => a,
  problemKey,
  parse,
  parseAnswer: s => (['A', 'B', '='].includes(String(s).trim().toUpperCase()) ? String(s).trim().toUpperCase() : null),
  format: p => `${p.x}  or  ${p.y}`,
  formatAnswer: (a, p) => (a === '=' ? 'they’re equal' : p ? (a === 'A' ? p.x : p.y) : LABEL[a]),
  cost: p => p.x.length + p.y.length,
  fixedTest,
  pool,
  check,
  random: seed => { const r = rng(seed); let p; while (!(p = generate(r))); return p; },
  source: 'Steinle & Stacey (1998, 2004); Resnick et al. (1989)',
};
