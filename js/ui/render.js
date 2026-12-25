// Drawing problems and the working a rule produces.
import { run } from '../engine/subtraction.js';
import { predict } from '../engine/core.js';

// Never show 100% or 0%: the model always leaves room for a rule it doesn't know.
export const pctOf = p => (p >= 0.995 ? '>99%' : p > 0 && p < 0.005 ? '<1%' : `${Math.round(p * 100)}%`);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const frac = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;
const fracOf = f => (f.d === 1 ? String(f.n) : frac(f.n, f.d));

export function problemHTML(dom, p) {
  if (dom.id === 'fractions') return `<span class="problem-inline">${frac(p.a, p.b)} ${p.op} ${frac(p.c, p.d)}</span>`;
  if (dom.id === 'decimals') return `<span class="problem-inline">${esc(p.x)} or ${esc(p.y)}</span>`;
  return `<span class="problem-inline">${p.top} − ${p.bottom}</span>`;
}

// raw: show a student's fraction exactly as written; otherwise in lowest terms.
export function answerHTML(dom, a, p, raw = false) {
  if (a === null || a === undefined) return '';
  if (dom.id === 'fractions') { if (raw) return a.whole ? `${a.whole} ${frac(a.n - a.whole * a.d, a.d)}` : fracOf(a); const g = gcd(a.n, a.d) || 1; return fracOf({ n: a.n / g, d: a.d / g }); }
  return esc(dom.formatAnswer(a, p));
}

/** Column working on squares, as the given hypothesis would write it. */
function subtractionWork(dom, p, h) {
  const { cols } = run(p.top, p.bottom, h.bug || {});
  const right = run(p.top, p.bottom, {}).cols;
  const n = cols.length;
  const order = [...cols].reverse();
  const rightOrder = [...right].reverse();
  let marks = '<div class="cell"></div>', tops = '<div class="cell"></div>', bots = `<div class="cell">${h.bug?.add ? '+' : '−'}</div>`, ans = '<div class="cell rule"></div>';
  // Leading zeros are computed but not written, as on paper.
  const lead = rows => { const out = rows.map(c => (c.written === null ? '' : String(c.written))); for (let i = 0; i < out.length - 1 && (out[i] === '0' || out[i] === ''); i++) out[i] = ''; return out; };
  const shown = lead(order), rightShown = lead(rightOrder);
  order.forEach((c, i) => {
    const m = c.carry ? c.carry : c.marks.map((v, k) => (k < c.marks.length - 1 ? `<s>${v}</s>` : v)).join('');
    marks += `<div class="cell marks">${m}</div>`;
    tops += `<div class="cell"><span class="${c.marks.length ? 'crossed' : ''}">${c.top}</span>${c.plus10 ? '<span class="ten">1</span>' : ''}</div>`;
    bots += `<div class="cell">${c.bottom ?? ''}</div>`;
    const w = shown[i];
    const off = w !== rightShown[i];
    ans += `<div class="cell rule ans${off ? ' off' : ''}"${w.length > 1 ? ' style="font-size:1rem"' : ''}>${w}</div>`;
  });
  const answer = h.solve(p);
  return `<div class="col-work" role="img" aria-label="${esc(`${p.top} ${h.bug?.add ? 'plus' : 'minus'} ${p.bottom}, worked with “${h.name}”, gives ${answer}`)}" style="grid-template-columns: repeat(${n + 1}, var(--sq))">${marks}${tops}${bots}${ans}</div>`;
}

const fracSteps = {
  // Adds over the smallest common bottom, as taught: 1/5 + 2/5 keeps the 5, 1/2 + 1/3 becomes 3/6 + 2/6.
  correct: ({ a, b, c, d, op }, L) => (op === '+' ? (b === d ? frac(`${a} + ${c}`, b) : frac(`${a * L / b} + ${c * L / d}`, L)) : frac(`${a}×${c}`, `${b}×${d}`)),
  'add-across': ({ a, b, c, d }) => frac(`${a} + ${c}`, `${b} + ${d}`),
  'keep-larger-denominator': ({ a, b, c, d }) => frac(`${a} + ${c}`, Math.max(b, d)),
  'add-tops-multiply-bottoms': ({ a, b, c, d }) => frac(`${a} + ${c}`, `${b}×${d}`),
  'lcd-no-scale': ({ a, c }, L) => frac(`${a} + ${c}`, L),
  'multiply-common-denominator': (p, L) => frac(`${p.a * L / p.b} × ${p.c * L / p.d}`, L),
  'multiply-cross': ({ a, b, c, d }) => frac(`${a}×${d}`, `${b}×${c}`),
};
const gcd = (x, y) => (y ? gcd(y, x % y) : x);

function fractionWork(dom, p, h) {
  const touches = h.id === 'correct' || (p.op === '+' ? !['multiply-common-denominator', 'multiply-cross'].includes(h.id) : ['multiply-common-denominator', 'multiply-cross'].includes(h.id));
  const L = p.b * p.d / gcd(p.b, p.d);
  const stepFn = touches ? fracSteps[h.id] : fracSteps.correct;
  const step = stepFn(p, L);
  // Show the answer over the same bottom the working used (3/5, not the engine's equal 15/25).
  const ans = stepFn === fracSteps.correct && p.op === '+' ? { n: p.a * L / p.b + p.c * L / p.d, d: L } : predict(h, p);
  return `<div class="problem-inline" role="img" aria-label="${esc(`${dom.format(p)} worked with “${h.name}” gives ${dom.formatAnswer(ans)}`)}">${frac(p.a, p.b)} ${p.op} ${frac(p.c, p.d)} = ${step} = <span class="hand">${fracOf(ans)}</span></div>`;
}

const dParts = s => s.split('.')[1] || '';
const decSteps = {
  correct: ({ x, y }) => { const n = Math.max(dParts(x).length, dParts(y).length); const pad = s => `${s.split('.')[0]}.${dParts(s).padEnd(n, '0')}`; return `${pad(x)} vs ${pad(y)}`; },
  'longer-is-larger': ({ x, y }) => `reads ${dParts(x)} vs ${dParts(y)} as whole numbers`,
  'shorter-is-larger': ({ x, y }) => `${dParts(x).length} decimal place${dParts(x).length === 1 ? '' : 's'} vs ${dParts(y).length}: fewer places means bigger`,
  reciprocal: ({ x, y }) => `thinks of 1/${dParts(x)} vs 1/${dParts(y)}`,
  'zero-makes-small': ({ x, y }) => (dParts(x).startsWith('0') !== dParts(y).startsWith('0') ? 'the one with a 0 after the point must be small' : `reads ${dParts(x)} vs ${dParts(y)} as whole numbers`),
  'money-thinking': ({ x, y }) => `only looks at cents: ${Number(x).toFixed(3).slice(0, -1)} vs ${Number(y).toFixed(3).slice(0, -1)}`,
};

function decimalWork(dom, p, h) {
  const a = predict(h, p);
  return `<div role="img" aria-label="${esc(`${p.x} or ${p.y}: “${h.name}” picks ${dom.formatAnswer(a, p)}`)}"><span class="problem-inline">${esc(p.x)} or ${esc(p.y)}</span><div class="muted small">${esc(decSteps[h.id](p))}</div><span class="hand">${a === '=' ? 'same' : esc(dom.formatAnswer(a, p))}</span></div>`;
}

export function workHTML(dom, p, h) {
  if (dom.id === 'subtraction') return subtractionWork(dom, p, h);
  if (dom.id === 'fractions') return fractionWork(dom, p, h);
  return decimalWork(dom, p, h);
}

/** Belief bars for the top few hypotheses. */
export function beliefsHTML(dom, post, k = 5) {
  const name = id => (id === 'unknown' ? 'A pattern I don’t recognise' : dom.hypotheses.find(h => h.id === id).name);
  return `<ol class="beliefs">${post.slice(0, k).map(r => `<li><div class="lbl"><b>${esc(name(r.id))}</b><span>${pctOf(r.p)}</span></div><div class="track" aria-hidden="true"><div class="fill" style="width:${(r.p * 100).toFixed(1)}%"></div></div></li>`).join('')}</ol>`;
}
