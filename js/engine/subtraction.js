// Multi-digit subtraction as a column machine. Each misconception is a set of
// overrides to the machine, so every bug also produces its own pencil-mark trace.
import { int, pick, rng } from './core.js';

const digitsOf = n => String(n).split('').reverse().map(Number);

/** Run the column procedure with a bug's overrides. Returns { answer, cols } (cols LSB first). */
export function run(top, bottom, bug = {}) {
  const t = digitsOf(top), b = digitsOf(bottom);
  const cols = t.map((d, i) => ({ top: d, bottom: i < b.length ? b[i] : null, cur: d, marks: [], plus10: false, written: null, note: '' }));
  const len = cols.length;
  const set = (j, v) => { cols[j].marks.push(v); cols[j].cur = v; };

  let forgot = false;
  const borrow = i => {
    if (bug.noDecrement) return true;
    if (bug.noDecrementOnce && !forgot) { forgot = true; return true; }
    if (bug.borrowFromLeftmost && len - 1 > i + 1 && cols[len - 1].cur > 0) { set(len - 1, cols[len - 1].cur - 1); return true; }
    let j = i + 1;
    if (bug.skipZero) {
      while (j < len && cols[j].cur === 0) j++;
      if (j >= len) return false;
      set(j, cols[j].cur - 1);
      return true;
    }
    while (j < len) {
      if (cols[j].cur > 0) { set(j, cols[j].cur - 1); return true; }
      set(j, bug.zeroIsTen ? 10 : 9);
      if (bug.stopAtZero) return true;
      j++;
    }
    return false;
  };

  if (bug.add) {
    // Column addition with carries; a final carry joins the leftmost column, as a student would write it.
    let carry = 0;
    cols.forEach((c, i) => {
      const sum = c.cur + (c.bottom ?? 0) + carry;
      carry = i < len - 1 ? Math.floor(sum / 10) : 0;
      if (carry) cols[i + 1].carry = carry;
      c.written = i < len - 1 ? sum % 10 : sum;
    });
    cols[0].note = 'added';
  }
  for (let i = 0; i < len && !bug.add; i++) {
    const c = cols[i];
    if (c.bottom === null) {
      if (bug.quitEarly) { c.note = 'stopped: nothing underneath'; break; }
      c.written = c.cur; continue;
    }
    const tv = c.cur, bv = c.bottom;
    if (bug.nMinusZeroIsZero && bv === 0 && tv > 0) { c.written = 0; c.note = 'N − 0 = 0'; continue; }
    if (tv >= bv) { c.written = tv - bv; continue; }
    if (bug.smallerFromLarger) { c.written = bv - tv; c.note = 'took smaller from larger'; continue; }
    if (bug.writeZero) { c.written = 0; c.note = 'can’t take, wrote 0'; continue; }
    if (bug.zeroMinusN && tv === 0) { c.written = bv; c.note = '0 − N = N'; continue; }
    if (bug.zeroMinusNZero && tv === 0) { c.written = 0; c.note = '0 − N = 0'; continue; }
    if (!borrow(i)) { c.written = Math.abs(tv - bv); c.note = 'nowhere to borrow from'; continue; }
    c.plus10 = true;
    c.written = tv + 10 - bv;
  }
  const s = cols.filter(c => c.written !== null).map(c => String(c.written)).reverse().join('');
  return { answer: s === '' ? 0 : Number(s), cols };
}

const H = (id, name, bug, rule, story, fix) => ({ id, name, bug, rule, story, fix, solve: p => run(p.top, p.bottom, bug).answer });

export const hypotheses = [
  H('correct', 'Correct procedure', {}, 'Subtracts each column, borrowing (regrouping) from the next column when needed.', 'The standard algorithm.', 'Nothing to fix: move on to harder problems.'),
  H('smaller-from-larger', 'Smaller from larger', { smallerFromLarger: true },
    'In every column, takes the smaller digit away from the larger one, whichever row it is in.',
    'Early lessons say “you can’t take a bigger number from a smaller one”, so the student flips the digits instead of regrouping. It never fails on problems without borrowing, which is why it survives.',
    'Check by adding: answer + bottom number should give the top number. With this rule it never does when a column needed borrowing.'),
  H('borrow-no-decrement', 'Borrows but forgets to pay back', { noDecrement: true },
    'Adds 10 to the column that needs it, but never takes 1 away from the column to its left.',
    'The student remembers the visible half of borrowing (the little 1 in front) and drops the half that happens somewhere else on the page.',
    'Use base-ten blocks or money: you can’t get ten ones without breaking up a ten. Ask “where did the extra ten come from?”'),
  H('borrow-skip-zero', 'Borrows past the zero', { skipZero: true },
    'When the next column is 0, skips over it and borrows from the first non-zero digit, leaving the 0 unchanged.',
    'There is “nothing to take” from 0, so jumping to a column that has something is a sensible patch. VanLehn calls this kind of patch a repair.',
    'Model 300 − 4 with money: breaking a hundred gives ten tens, and one of those tens becomes ten ones. The middle 0 must become 9.'),
  H('borrow-stop-at-zero', 'Borrow stops at the zero', { stopAtZero: true },
    'When borrowing hits a 0, changes it to 9 but never takes 1 from the column beyond it.',
    'The student has learned “zero becomes nine” as a standalone rule without the chain of regrouping behind it.',
    'Check by adding: the answer comes out exactly 100 (or 1000) too big. Trace where the 9 came from.'),
  H('zero-is-ten', 'Zero becomes ten', { zeroIsTen: true },
    'When borrowing through a 0, turns it into 10 instead of 9.',
    'The student treats the 0 as receiving a borrowed ten but forgets that it immediately lends one onward.',
    'Show that 10 can’t sit in one column. Breaking 1 hundred gives 10 tens; lending one leaves 9.'),
  H('zero-minus-n-is-n', '0 − N = N', { zeroMinusN: true },
    'When the top digit is 0, writes the bottom digit instead of borrowing.',
    'Carried over from addition, where 0 + N = N, or from “nothing take away N is N”.',
    'Ask: if you have 0 sweets and give away 3, do you end up with 3? Then check by adding.'),
  H('zero-minus-n-is-zero', '0 − N = 0', { zeroMinusNZero: true },
    'When the top digit is 0, writes 0 instead of borrowing.',
    'From “you can’t take anything from nothing, so it’s nothing”.',
    'Check by adding: the answer comes out short. Regroup with blocks to show the 0 column can be refilled.'),
  H('n-minus-zero-is-zero', 'N − 0 = 0', { nMinusZeroIsZero: true },
    'Writes 0 whenever the bottom digit is 0.',
    'Over-generalises N × 0 = 0 to subtraction.',
    'Contrast 5 × 0 and 5 − 0 with objects: taking away nothing leaves all five.'),
  H('cant-take-write-zero', 'Can’t take, write 0', { writeZero: true },
    'When the top digit is smaller, writes 0 in that column and moves on.',
    'The student knows the column is “impossible” and records that instead of regrouping.',
    'Check by adding. Then show regrouping makes every column possible.'),
  H('quit-when-bottom-ends', 'Stops when the bottom number runs out', { quitEarly: true },
    'Stops once the bottom number has no more digits, dropping the remaining top digits.',
    'With nothing underneath, there seems to be nothing to do in that column.',
    'Write the missing zeros in (647 − 045) so every column has a bottom digit.'),
  H('borrow-from-leftmost', 'Always borrows from the far left', { borrowFromLeftmost: true },
    'Borrows from the leftmost digit instead of the column next door.',
    'The student remembers “borrow from the big number” and takes it literally.',
    'Show regrouping one place at a time: a hundred breaks into tens, not straight into ones.'),
  H('adds-instead', 'Adds instead of subtracting', { add: true },
    'Adds the two numbers instead of subtracting them.',
    'Addition is practised first and most, so under pressure the student falls back on the procedure they know best, especially when the sign is small or the page mixes both operations.',
    'Before working, circle the sign and say the operation out loud. Then estimate: taking something away should give an answer smaller than the top number.'),
  H('borrow-no-decrement-once', 'Forgets to pay back once', { noDecrementOnce: true },
    'Forgets to take 1 from the next column on the first borrow only, then borrows correctly after that.',
    'The student knows how to borrow but loses track in the first column, where the most is happening at once. Each later borrow gets more attention.',
    'Check by adding: the answer comes out too big by exactly 10, 100 or 1000, depending on which column the first borrow came from. Ask the student to cross out and rewrite the digit they borrowed from every time, before subtracting.'),
];

const singles = hypotheses.slice(1);

// Rules added on 2026-12-23 after checking the library against real student errors published by Magma Math.
// The Evidence page reports coverage before and after, so it must know which ones these are.
export const ADDED_AFTER_CHECK = ['adds-instead', 'borrow-no-decrement-once'];
export const REAL_ERRORS = {
  problem: { top: 431, bottom: 163 },
  answers: [332, 278, 594, 269], // the four most common wrong answers, most frequent first
  solutions: 2457,
  wrong: 939,
  topShare: 0.22, // 332 was about 22% of wrong answers; the source gives no share for the other three
  source: 'Magma Math (company blog), “What Handwritten Subtraction Solutions Reveal About Thinking”, Amy Abdelsayed, 8 August 2025',
  url: 'https://www.magmamath.com/post/what-handwritten-subtraction-solutions-reveal-about-thinking',
};

export const problemKey = p => `${p.top}-${p.bottom}`;
const parse = s => {
  const m = String(s).trim().match(/^(\d+)\s*[−–-]\s*(\d+)$/);
  return m && m[1].length < 8 && Number(m[1]) > Number(m[2]) ? { top: Number(m[1]), bottom: Number(m[2]) } : null;
};

// Covers no-borrow, simple borrow, borrow across zeros, shorter bottom, N−0 and 0−N.
export const fixedTest = ['647-45', '885-205', '83-44', '8305-3', '50-23', '562-3', '742-136', '106-70', '716-598', '1564-887', '6591-2697', '102-39', '9007-6880', '4015-607', '311-214'].map(parse);

// The home page's six problems. 742 − 186 borrows twice, which separates “forgets to pay back” from “forgets once”.
export const HOME_SHEET = ['96-53', '83-44', '647-45', '742-186', '768-325', '50-23'].map(parse);

function generate(r) {
  const n = int(r, 2, 4);
  let top = '';
  for (let i = 0; i < n; i++) top += i === 0 ? int(r, 1, 9) : (r() < 0.25 ? 0 : int(r, 0, 9));
  const T = Number(top);
  const m = int(r, 1, n);
  let bottom = Number(String(int(r, 1, 9)) + Array.from({ length: m - 1 }, () => (r() < 0.2 ? 0 : int(r, 0, 9))).join(''));
  if (bottom >= T) bottom = Math.floor(T / int(r, 2, 5));
  return bottom > 0 ? { top: T, bottom } : null;
}

export function pool(seed = 7, size = 300) {
  const r = rng(seed), out = [...fixedTest], seen = new Set(out.map(problemKey));
  while (out.length < size) { const p = generate(r); if (p && !seen.has(problemKey(p))) { seen.add(problemKey(p)); out.push(p); } }
  return out;
}

/** Self-check a student can do without the teacher: inverse operation. */
export function check(p, answer) {
  const back = Number(answer) + p.bottom;
  return back === p.top
    ? `Check: ${answer} + ${p.bottom} = ${p.top}. It works.`
    : `Check: ${answer} + ${p.bottom} = ${back}, not ${p.top}. Something went wrong in a column.`;
}

// Students often carry two bugs at once (VanLehn 1990). Add every pair that behaves
// differently from both of its parts and from every other hypothesis on the pool.
{
  const P = pool();
  const sig = solve => P.map(solve).join(',');
  const seen = new Set(hypotheses.map(h => sig(h.solve)));
  for (let i = 0; i < singles.length; i++) for (let j = i + 1; j < singles.length; j++) {
    const [A, B] = [singles[i], singles[j]];
    if (A.bug.add || B.bug.add) continue; // adding replaces the whole procedure, so it can't combine with a subtraction bug
    const payback = x => x.bug.noDecrement || x.bug.noDecrementOnce || x.bug.borrowFromLeftmost;
    if (payback(A) && payback(B)) continue; // two contradictory rules for where the borrowed 1 comes from
    const h = H(`${A.id}+${B.id}`, `${A.name} + ${B.name}`, { ...A.bug, ...B.bug },
      `Two bugs at once. ${A.rule} ${B.rule}`, `${A.story} ${B.story}`, `${A.fix} ${B.fix}`);
    const s = sig(h.solve);
    if (seen.has(s)) continue;
    seen.add(s);
    h.parts = [A.id, B.id];
    h.prior = 0.05; // a pair is less likely than a single bug
    hypotheses.push(h);
  }
}

export const domain = {
  id: 'subtraction',
  name: 'Multi-digit subtraction',
  short: 'Subtraction',
  hypotheses,
  wrongDensity: 1 / 20,
  equal: (a, b) => Number(a) === Number(b),
  key: a => String(Number(a)),
  problemKey,
  parse,
  parseAnswer: s => (/^\s*\d+\s*$/.test(s) ? Number(s) : null),
  format: p => `${p.top} − ${p.bottom}`,
  formatAnswer: a => String(a),
  cost: p => String(p.top).length + String(p.bottom).length,
  fixedTest,
  pool,
  check,
  random: seed => { const r = rng(seed); let p; while (!(p = generate(r))); return p; },
  source: 'Brown & Burton (1978); VanLehn (1990); Magma Math (2025)',
};
