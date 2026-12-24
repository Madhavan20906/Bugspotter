// Evaluation on simulated students with known misconceptions.
// Writes docs/eval.json (read by the site) and docs/EVAL.md.
import { writeFileSync } from 'node:fs';
import { STOPPING, diagnose, nextProblem, predict, rng, shouldStop, UNKNOWN } from '../js/engine/core.js';
import { domains } from '../js/engine/domains.js';
import { run } from '../js/engine/subtraction.js';

const N = Number(process.env.N || 20);   // students per (misconception, slip rate); the published results use 20
const MAX = STOPPING.maxProblems;
const SLIPS = [0, 0.05, 0.1];
const CONSISTENCY = [0.9, 0.7, 0.5];
const STRATEGIES = ['fixed', 'optimised', 'random', 'adaptive'];
// 2027, not 2026: the 5-problem rule was chosen after seeing seed 2026, so final numbers come from fresh students.
const SEED = 2027;

// A slip: the student's own answer, nudged so it is wrong in a way no rule predicts.
function slip(dom, answer, r) {
  if (dom.id === 'decimals') return ['A', 'B', '='].filter(x => x !== answer)[Math.floor(r() * 2)];
  if (dom.id === 'fractions') return { n: answer.n + 1 + Math.floor(r() * 3), d: answer.d };
  return Number(answer) + (1 + Math.floor(r() * 9)) * (r() < 0.5 ? 1 : 10);
}

/**
 * A fixed worksheet built greedily by information gain: each next problem splits the hypotheses
 * left indistinguishable by the earlier ones as evenly as possible. Same order for every student.
 * Minimising the sum of g·log g over answer groups is the same as minimising expected entropy.
 */
function optimisedOrder(dom, pool, n) {
  const hs = dom.hypotheses, w = hs.map(h => h.prior ?? 1);
  let cells = [hs.map((_, i) => i)];
  const order = [], used = new Set();
  const split = (cell, p) => {
    const groups = new Map();
    for (const i of cell) { const k = dom.key(predict(hs[i], p)); (groups.get(k) || groups.set(k, []).get(k)).push(i); }
    return [...groups.values()];
  };
  const choose = () => {
    let best = null, bestScore = Infinity;
    for (const p of pool) {
      if (used.has(dom.problemKey(p))) continue;
      let score = 0;
      for (const cell of cells) for (const g of split(cell, p)) { const m = g.reduce((s, i) => s + w[i], 0); score += m * Math.log2(m); }
      score += dom.cost(p) * 1e-6; // prefer the simpler problem on ties
      if (score < bestScore) { bestScore = score; best = p; }
    }
    return best;
  };
  while (order.length < n) {
    let best = choose();
    if (!best) break;
    // Once no problem splits anything further, start a new round so later problems add fresh evidence
    // instead of repeating answers every rule agrees on.
    if (cells.flatMap(cell => split(cell, best)).length === cells.length) { cells = [hs.map((_, i) => i)]; best = choose(); }
    order.push(best); used.add(dom.problemKey(best));
    cells = cells.flatMap(cell => split(cell, best));
  }
  return order;
}

// Every session runs to MAX problems and records where each stopping rule would have stopped,
// so several rules can be compared on the same student and the same answers.
function session(dom, answerFn, strategy, pool, r, order, rules = [STOPPING]) {
  const obs = [], trajectory = [];
  const seq = strategy === 'fixed' ? [...dom.fixedTest, ...pool.slice(dom.fixedTest.length)]
    : strategy === 'optimised' ? order
    : strategy === 'random' ? [...pool].sort(() => r() - 0.5) : null;
  const stops = rules.map(() => null);
  for (let k = 0; k < MAX; k++) {
    const p = strategy === 'adaptive' ? nextProblem(dom, obs, pool) : seq[k];
    if (!p) break;
    obs.push({ problem: p, answer: answerFn(p) });
    const top = diagnose(dom, obs)[0];
    trajectory.push(top.id);
    rules.forEach((rule, i) => { if (!stops[i] && shouldStop(top, obs.length, rule)) stops[i] = { at: obs.length, call: top.id, p: top.p }; });
  }
  const all = stops.map(st => st || { at: obs.length, call: trajectory.at(-1), p: 0 });
  return { trajectory, stoppedAt: all[0].at, stopCall: all[0].call, stopP: all[0].p, stops: all };
}

const out = { generated: new Date().toISOString().slice(0, 10), seed: SEED, minBeforeCorrect: STOPPING.minBeforeCorrect, n: N, max: MAX, stop: STOPPING.confidence, minProblems: STOPPING.minProblems, slips: SLIPS, domains: {} };
const r = rng(SEED);
const ri = rng(SEED); // separate generator for the inconsistent-student section, so it doesn't depend on the runs before it

for (const dom of Object.values(domains)) {
  const pool = dom.pool();
  const order = optimisedOrder(dom, pool, MAX);
  const res = { strategies: {}, perBug: {}, confusable: [], sameScore: [], inconsistent: {} };
  for (const strategy of STRATEGIES) {
    const acc = Array(MAX).fill(0); let count = 0, stopSum = 0, stopRight = 0;
    const bySlip = {};
    for (const eps of SLIPS) {
      let right = 0, tot = 0;
      for (const h of dom.hypotheses) {
        for (let i = 0; i < N; i++) {
          const s = session(dom, p => (r() < eps ? slip(dom, h.solve(p), r) : h.solve(p)), strategy, pool, r, order);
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
    res.strategies[strategy] = { accuracyAt: acc.map(a => a / count), meanProblems: stopSum / count, accuracyAtStop: stopRight / count, bySlip };
  }

  // Inconsistent students: apply their rule only some of the time, otherwise answer correctly.
  // Paired comparison: each session is run once and scored under both rules, so both see the same students and answers.
  const rules = { min3: { ...STOPPING, minBeforeCorrect: 3 }, min5: STOPPING };
  const names = Object.keys(rules);
  for (const name of names) res.inconsistent[name] = {};
  for (const c of CONSISTENCY) {
    const ts = names.map(() => ({ right: 0, wrong: 0, unknown: 0, wrongConfident: 0, calledCorrect: 0, problems: 0, total: 0 }));
    for (const h of dom.hypotheses.filter(h => h.id !== 'correct' && !h.parts)) {
      for (let i = 0; i < N; i++) {
        const s = session(dom, p => (ri() < c ? h.solve(p) : dom.hypotheses[0].solve(p)), 'adaptive', pool, ri, order, Object.values(rules));
        s.stops.forEach((st, k) => {
          const t = ts[k];
          t.total++; t.problems += st.at;
          if (st.call === h.id) t.right++;
          else if (st.call === UNKNOWN) t.unknown++;
          else { t.wrong++; if (st.p >= STOPPING.confidence) t.wrongConfident++; if (st.call === 'correct') t.calledCorrect++; }
        });
      }
    }
    names.forEach((name, k) => { res.inconsistent[name][c] = ts[k]; });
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
  res.optimisedOrder = order.map(dom.format);
  res.rules = { wrong: hs.length - 1, singles: hs.filter(h => !h.parts).length - 1, pairs: hs.filter(h => h.parts).length };
  out.domains[dom.id] = res;
}

// Students with three subtraction bugs at once: a pattern the model does not contain.
{
  const dom = domains.subtraction, pool = dom.pool();
  const payback = b => b.bug.noDecrement || b.bug.noDecrementOnce || b.bug.borrowFromLeftmost;
  // Same exclusions as the pairs: adding replaces the procedure, and two pay-back rules contradict.
  const bugs = dom.hypotheses.filter(h => h.id !== 'correct' && !h.parts && !h.bug.add);
  const sig = solve => pool.map(solve).join(',');
  const known = new Set(dom.hypotheses.map(h => sig(h.solve)));
  let partial = 0, unknown = 0, other = 0, total = 0;
  for (let i = 0; i < bugs.length; i++) for (let j = i + 1; j < bugs.length; j++) for (let k = j + 1; k < bugs.length; k++) {
    const trio = [bugs[i], bugs[j], bugs[k]];
    if (trio.filter(payback).length > 1) continue;
    const flags = Object.assign({}, ...trio.map(b => b.bug));
    const solve = p => run(p.top, p.bottom, flags).answer;
    if (known.has(sig(solve))) continue; // behaves like something already modelled
    const s = session(dom, solve, 'adaptive', pool, r);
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
const LABEL = { fixed: 'Fixed worksheet', optimised: 'Optimised fixed worksheet', random: 'Random problems', adaptive: 'Adaptive' };
let md = `# Evaluation\n\nGenerated ${out.generated} by \`npm run eval\` (seed ${SEED}, ${N} simulated students per rule per slip rate; slip rates ${SLIPS.join(', ')}). A session names a rule when it reaches ${STOPPING.confidence} posterior after at least ${STOPPING.minProblems} problems, says “No misconception found” only after at least ${STOPPING.minBeforeCorrect} problems, and otherwise stops after ${MAX} problems. The app uses the same rule.\n\nThe ${STOPPING.minBeforeCorrect}-problem minimum for “No misconception found” was chosen to reduce false all-clears for inconsistent students, after looking at seed 2026 results. To avoid tuning on the numbers being reported, every number here comes from a fresh run on seed ${SEED}.\n\nThese are **simulated** students: each one follows a known rule, apart from random slips (or, in the inconsistency section, applies it only some of the time). This measures whether the engine can recover a rule it already knows. It does not measure how often real students hold these rules. That needs a classroom study (see the write-up's evaluation plan).\n\nStrategies: **fixed** is the topic's hand-written worksheet. **Optimised fixed** is a worksheet ordered greedily by information gain, the same for every student. **Random** draws from the problem pool. **Adaptive** picks each next problem from the student's answers so far.\n`;
for (const [id, d] of Object.entries(out.domains)) {
  md += `\n## ${domains[id].name}\n\n${d.rules.wrong} wrong rules${d.rules.pairs ? ` (${d.rules.singles} single bugs and ${d.rules.pairs} two-bug combinations)` : ''}, plus the correct procedure.\n\n| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |\n|---|---|---|---|---|\n`;
  for (const [s, v] of Object.entries(d.strategies)) md += `| ${LABEL[s]} | ${pct(v.accuracyAtStop)} | ${v.meanProblems.toFixed(1)} | ${pct(v.accuracyAt[4])} | ${pct(v.accuracyAt[9])} |\n`;
  md += `\nAdaptive accuracy by slip rate: ${Object.entries(d.strategies.adaptive.bySlip).map(([e, a]) => `${e}: ${pct(a)}`).join(', ')}.\n`;
  md += `\nOptimised fixed worksheet order: ${d.optimisedOrder.join('; ')}.\n`;
  md += `\nPer misconception (adaptive):\n\n| Misconception | Diagnosed correctly | Mean problems |\n|---|---|---|\n`;
  for (const b of Object.values(d.perBug)) md += `| ${b.name} | ${pct(b.right / b.total)} | ${(b.problems / b.total).toFixed(1)} |\n`;
  md += `\nInconsistent students (adaptive, single wrong rules applied only some of the time, otherwise correct). The comparison is paired: each session is run once and scored under both stopping rules, so both rules see the same students and the same answers:\n\n| Applies rule | Stopping rule | Right | Wrong | Unknown | Wrong at ≥95% confidence | of which “No misconception found” | Mean problems |\n|---|---|---|---|---|---|---|---|\n`;
  for (const c of CONSISTENCY) for (const [name, label] of [['min3', 'earlier rule: 3 before “No misconception found”'], ['min5', 'app rule: 5 before “No misconception found”']]) {
    const t = d.inconsistent[name][c];
    md += `| ${c * 100}% | ${label} | ${pct(t.right / t.total)} | ${pct(t.wrong / t.total)} | ${pct(t.unknown / t.total)} | ${pct(t.wrongConfident / t.total)} | ${pct(t.calledCorrect / t.total)} | ${(t.problems / t.total).toFixed(1)} |\n`;
  }
  md += d.confusable.length ? `\nIndistinguishable on the fixed worksheet: ${d.confusable.map(p => p.join(' = ')).join('; ')}.\n` : `\nEvery pair of rules answers the fixed worksheet differently.\n`;
  if (d.sameScore.length) md += `\nSame mark, different misconception (fixed worksheet): ${d.sameScore.map(s => `${s.score}/${s.of}: ${s.ids.join(', ')}`).join('; ')}.\n`;
}
const c = out.combined;
md += `\n## Outside the model: three subtraction bugs at once\n\nThe model contains single bugs and pairs, not triples. Of ${c.total} three-bug students whose answers match nothing modelled (no slips), the engine said "unknown pattern" for ${c.unknown}, named a subset of the real bugs for ${c.partial}, and named something unrelated for ${c.other}.\n`;
writeFileSync(new URL('../docs/EVAL.md', import.meta.url), md);
console.log(md);
