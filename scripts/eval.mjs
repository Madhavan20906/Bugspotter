// Evaluation on simulated students with known misconceptions.
// Writes docs/eval.json (read by the site) and docs/EVAL.md.
import { writeFileSync } from 'node:fs';
import { diagnose, nextProblem, rng, UNKNOWN } from '../js/engine/core.js';
import { domains } from '../js/engine/domains.js';
import { run } from '../js/engine/subtraction.js';

const N = Number(process.env.N || 30);   // students per (misconception, slip rate)
const MAX = 15, STOP = 0.95;
const SLIPS = [0, 0.05, 0.1];

// A slip: the student's own answer, nudged so it is wrong in a way no rule predicts.
function slip(dom, answer, r) {
  if (dom.id === 'decimals') return ['A', 'B', '='].filter(x => x !== answer)[Math.floor(r() * 2)];
  if (dom.id === 'fractions') return { n: answer.n + 1 + Math.floor(r() * 3), d: answer.d };
  return Number(answer) + (1 + Math.floor(r() * 9)) * (r() < 0.5 ? 1 : 10);
}

function session(dom, solveFn, eps, strategy, pool, r) {
  const obs = [], trajectory = [];
  const order = strategy === 'fixed' ? [...dom.fixedTest, ...pool.slice(dom.fixedTest.length)]
    : strategy === 'random' ? [...pool].sort(() => r() - 0.5) : null;
  let stoppedAt = null, stopCall = null;
  for (let k = 0; k < MAX; k++) {
    const p = strategy === 'adaptive' ? nextProblem(dom, obs, pool) : order[k];
    if (!p) break;
    const truth = solveFn(p);
    obs.push({ problem: p, answer: r() < eps ? slip(dom, truth, r) : truth });
    const top = diagnose(dom, obs)[0];
    trajectory.push(top.id);
    if (stoppedAt === null && top.p >= STOP && k >= 2) { stoppedAt = k + 1; stopCall = top.id; }
  }
  return { trajectory, stoppedAt: stoppedAt ?? MAX, stopCall: stopCall ?? trajectory.at(-1) };
}

const out = { generated: new Date().toISOString().slice(0, 10), n: N, max: MAX, stop: STOP, slips: SLIPS, domains: {} };
const r = rng(2026);

for (const dom of Object.values(domains)) {
  const pool = dom.pool();
  const res = { strategies: {}, perBug: {}, confusable: [], sameScore: [] };
  for (const strategy of ['fixed', 'random', 'adaptive']) {
    const acc = Array(MAX).fill(0); let count = 0, stopSum = 0, stopRight = 0;
    const bySlip = {};
    for (const eps of SLIPS) {
      let right = 0, tot = 0;
      for (const h of dom.hypotheses) {
        for (let i = 0; i < N; i++) {
          const s = session(dom, h.solve, eps, strategy, pool, r);
          s.trajectory.forEach((id, k) => { if (id === h.id) acc[k]++; });
          for (let k = s.trajectory.length; k < MAX; k++) if (s.trajectory.at(-1) === h.id) acc[k]++;
          count++; stopSum += s.stoppedAt;
          const ok = s.stopCall === h.id; stopRight += ok; right += ok; tot++;
          if (strategy === 'adaptive') {
            const key = h.parts ? 'pairs' : h.id;
            const b = (res.perBug[key] ||= { name: h.parts ? 'Any two-bug combination' : h.name, right: 0, total: 0, problems: 0 });
            b.right += ok; b.total++; b.problems += s.stoppedAt;
          }
        }
      }
      bySlip[eps] = right / tot;
    }
    res.strategies[strategy] = {
      accuracyAt: acc.map(a => a / count),
      meanProblems: stopSum / count,
      accuracyAtStop: stopRight / count,
      bySlip,
    };
  }

  // Which misconceptions give identical answers on the whole fixed worksheet?
  const sig = h => dom.fixedTest.map(p => dom.key(h.solve(p))).join('|');
  const hs = dom.hypotheses;
  for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) if (sig(hs[i]) === sig(hs[j])) res.confusable.push([hs[i].id, hs[j].id]);

  // Score-only view: misconceptions that earn the same mark on the fixed worksheet.
  const correct = hs[0];
  const scores = new Map();
  for (const h of hs.slice(1).filter(h => !h.parts)) {
    const score = dom.fixedTest.filter(p => dom.equal(h.solve(p), correct.solve(p))).length;
    (scores.get(score) || scores.set(score, []).get(score)).push(h.id);
  }
  res.sameScore = [...scores].filter(([, ids]) => ids.length > 1).map(([score, ids]) => ({ score, of: dom.fixedTest.length, ids }));
  out.domains[dom.id] = res;
}

// Students with three subtraction bugs at once: a pattern the model does not contain.
{
  const dom = domains.subtraction, pool = dom.pool();
  const bugs = dom.hypotheses.filter(h => h.id !== 'correct' && !h.parts);
  const sig = solve => pool.map(solve).join(',');
  const known = new Set(dom.hypotheses.map(h => sig(h.solve)));
  let partial = 0, unknown = 0, other = 0, total = 0;
  for (let i = 0; i < bugs.length; i++) for (let j = i + 1; j < bugs.length; j++) for (let k = j + 1; k < bugs.length; k++) {
    const trio = [bugs[i], bugs[j], bugs[k]];
    const flags = Object.assign({}, ...trio.map(b => b.bug));
    const solve = p => run(p.top, p.bottom, flags).answer;
    if (known.has(sig(solve))) continue; // behaves like something already modelled
    const s = session(dom, solve, 0, 'adaptive', pool, r);
    const call = dom.hypotheses.find(h => h.id === s.stopCall);
    const parts = call ? (call.parts || [call.id]) : [];
    total++;
    if (s.stopCall === UNKNOWN) unknown++;
    else if (parts.every(id => trio.some(b => b.id === id)) && call.id !== 'correct') partial++;
    else other++;
  }
  out.combined = { total, unknown, partial, other };
}

writeFileSync(new URL('../docs/eval.json', import.meta.url), JSON.stringify(out, null, 1));

const pct = x => `${(x * 100).toFixed(1)}%`;
let md = `# Evaluation\n\nGenerated ${out.generated} by \`npm run eval\` (seed 2026, ${N} simulated students per misconception per slip rate; slip rates ${SLIPS.join(', ')}). A session stops when the top hypothesis reaches ${STOP} posterior after at least 3 problems, or after ${MAX} problems.\n\nThese are **simulated** students: each one follows a known rule exactly, apart from random slips. This measures whether the engine can recover a rule it already knows. It does not measure how often real students hold these rules. That needs a classroom study (see the write-up's evaluation plan).\n`;
for (const [id, d] of Object.entries(out.domains)) {
  md += `\n## ${domains[id].name}\n\n| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |\n|---|---|---|---|---|\n`;
  for (const [s, v] of Object.entries(d.strategies)) md += `| ${s} | ${pct(v.accuracyAtStop)} | ${v.meanProblems.toFixed(1)} | ${pct(v.accuracyAt[4])} | ${pct(v.accuracyAt[9])} |\n`;
  md += `\nAdaptive accuracy by slip rate: ${Object.entries(d.strategies.adaptive.bySlip).map(([e, a]) => `${e}: ${pct(a)}`).join(', ')}.\n`;
  md += `\nPer misconception (adaptive):\n\n| Misconception | Diagnosed correctly | Mean problems |\n|---|---|---|\n`;
  for (const b of Object.values(d.perBug)) md += `| ${b.name} | ${pct(b.right / b.total)} | ${(b.problems / b.total).toFixed(1)} |\n`;
  md += d.confusable.length ? `\nIndistinguishable on the fixed worksheet: ${d.confusable.map(p => p.join(' = ')).join('; ')}.\n` : `\nEvery pair of misconceptions answers the fixed worksheet differently.\n`;
  if (d.sameScore.length) md += `\nSame mark, different misconception (fixed worksheet): ${d.sameScore.map(s => `${s.score}/${s.of}: ${s.ids.join(', ')}`).join('; ')}.\n`;
}
const c = out.combined;
md += `\n## Outside the model: three subtraction bugs at once\n\nThe model contains single bugs and pairs, not triples. Of ${c.total} three-bug students whose answers match nothing modelled (no slips), the engine said "unknown pattern" for ${c.unknown}, named a subset of the real bugs for ${c.partial}, and named something unrelated for ${c.other}.\n`;
writeFileSync(new URL('../docs/EVAL.md', import.meta.url), md);
console.log(md);
