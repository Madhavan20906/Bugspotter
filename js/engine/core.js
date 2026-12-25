// Domain-agnostic diagnosis: Bayesian inference over executable misconceptions.
// A domain supplies hypotheses (each with solve(problem) -> answer), equal(), key() and wrongDensity.

export const UNKNOWN = 'unknown';

export function rng(seed = 1) {
  // mulberry32: small, fast, reproducible
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

// Students don't always follow their rule. Each single rule also has a "sometimes" version: on problems
// where the rule and the correct method disagree, the student uses the rule with probability c (one of
// `rates`) and is right otherwise. `sometimes` is the prior share of a rule's holders who are like this.
const DEFAULTS = { slip: 0.08, unknownPrior: 0.04, sometimes: 0.1, rates: [0.35, 0.65] };

// One stopping rule, shared by the app and the evaluation. Naming a wrong rule needs 3 problems;
// "No misconception found" needs 5, to cut false all-clears for inconsistent students (chosen on eval seed 2026).
export const STOPPING = { confidence: 0.95, minProblems: 3, maxProblems: 15, minBeforeCorrect: 5 };
export const shouldStop = (top, n, rule = STOPPING) =>
  n >= rule.maxProblems ||
  (top.p >= rule.confidence && n >= (top.id === 'correct' ? Math.max(rule.minProblems, rule.minBeforeCorrect) : rule.minProblems));

// Predictions are pure, so cache them per hypothesis and problem object (pools reuse objects).
const cache = new WeakMap();
export function predict(h, problem) {
  let m = cache.get(h);
  if (!m) cache.set(h, (m = new WeakMap()));
  if (!m.has(problem)) m.set(problem, h.solve(problem));
  return m.get(problem);
}

/**
 * Posterior over hypotheses (plus an "unknown pattern" hypothesis) given observations.
 * observations: [{ problem, answer }]
 * returns [{ id, p, matches: boolean[], sometimes }] sorted by p desc.
 * p covers the rule however often it is used; `sometimes` is the chance, given the rule, that it is used only some of the time.
 */
export function diagnose(domain, observations, opts = {}) {
  const { slip, unknownPrior, sometimes, rates } = { ...DEFAULTS, ...opts };
  const hyps = domain.hypotheses;
  const wd = domain.wrongDensity;
  const totalPrior = hyps.reduce((s, h) => s + (h.prior ?? 1), 0);
  const right = observations.map(o => domain.equal(predict(hyps[0], o.problem), o.answer));
  const rows = hyps.map(h => {
    const prior = Math.log((1 - unknownPrior) * (h.prior ?? 1) / totalPrior);
    const matches = observations.map(o => domain.equal(predict(h, o.problem), o.answer));
    let ll = prior;
    for (const m of matches) ll += m ? Math.log(1 - slip) : Math.log(slip * wd);
    if (h.id === 'correct' || h.parts || !sometimes) return { id: h.id, ll, matches, sometimes: 0 };
    const always = ll + Math.log(1 - sometimes);
    const lls = rates.map(c => {
      let l = prior + Math.log(sometimes / rates.length);
      matches.forEach((m, i) => {
        if (m && right[i]) l += Math.log(1 - slip);         // both methods give this answer
        else if (m) l += Math.log((1 - slip) * c);          // used the rule
        else if (right[i]) l += Math.log((1 - slip) * (1 - c)); // used the correct method
        else l += Math.log(slip * wd);
      });
      return l;
    });
    const top = Math.max(always, ...lls);
    const mixed = lls.reduce((t, l) => t + Math.exp(l - top), 0), all = mixed + Math.exp(always - top);
    return { id: h.id, ll: top + Math.log(all), matches, sometimes: mixed / all };
  });
  // Unknown pattern: right half the time, otherwise an answer no modelled rule predicts.
  let ull = Math.log(unknownPrior);
  for (const m of right) ull += m ? Math.log(0.5) : Math.log(0.5 * wd);
  rows.push({ id: UNKNOWN, ll: ull, matches: right, sometimes: 0 });

  const max = Math.max(...rows.map(r => r.ll));
  const z = rows.reduce((s, r) => s + Math.exp(r.ll - max), 0);
  return rows
    .map(r => ({ id: r.id, p: Math.exp(r.ll - max) / z, matches: r.matches, sometimes: r.sometimes }))
    .sort((a, b) => b.p - a.p);
}

const entropy = ps => -ps.reduce((s, p) => (p > 0 ? s + p * Math.log2(p) : s), 0);

/**
 * Pick the problem whose answer is expected to shrink uncertainty the most.
 * Groups hypotheses by the answer they predict; ignores slips for ranking.
 */
export function nextProblem(domain, observations, pool, opts = {}) {
  const post = diagnose(domain, observations, opts).filter(r => r.id !== UNKNOWN);
  const mass = post.reduce((s, r) => s + r.p, 0);
  const byId = new Map(domain.hypotheses.map(h => [h.id, h]));
  const asked = new Set(observations.map(o => domain.problemKey(o.problem)));
  let best = null, bestScore = Infinity;
  for (const problem of pool) {
    if (asked.has(domain.problemKey(problem))) continue;
    const groups = new Map();
    for (const r of post) {
      const k = domain.key(predict(byId.get(r.id), problem));
      groups.set(k, (groups.get(k) || 0) + r.p / mass);
    }
    if (groups.size < 2) continue;
    // expected posterior entropy = sum_g P(g) * H(posterior within g)
    let expected = 0;
    const groupOf = new Map();
    for (const r of post) groupOf.set(r.id, domain.key(predict(byId.get(r.id), problem)));
    for (const [k, pg] of groups) {
      const inside = post.filter(r => groupOf.get(r.id) === k).map(r => r.p / mass / pg);
      expected += pg * entropy(inside);
    }
    const score = expected + (domain.cost ? domain.cost(problem) * 1e-3 : 0);
    if (score < bestScore) { bestScore = score; best = problem; }
  }
  return best;
}

/** Simplest pool problem on which two hypotheses disagree (or null). */
export function separator(domain, idA, idB, pool) {
  const a = domain.hypotheses.find(h => h.id === idA);
  const b = domain.hypotheses.find(h => h.id === idB);
  if (!a || !b) return null;
  const hits = pool.filter(p => !domain.equal(a.solve(p), b.solve(p)));
  if (domain.cost) hits.sort((x, y) => domain.cost(x) - domain.cost(y));
  return hits[0] || null;
}

/** Problems where a bug gives the wrong answer: the ones that expose it. */
export function exposers(domain, id, pool) {
  const h = domain.hypotheses.find(x => x.id === id);
  const c = domain.hypotheses[0];
  return pool.filter(p => !domain.equal(h.solve(p), c.solve(p)));
}
