// Evidence: results of scripts/eval.mjs on simulated students, read from docs/eval.json.
import { domains } from '../engine/domains.js';
import { esc } from './render.js';
import { ADDED_AFTER_CHECK, REAL_ERRORS } from '../engine/subtraction.js';

const COLORS = { adaptive: 'var(--check)', optimised: 'var(--pen)', fixed: 'var(--ink)', random: '#8A94A8' };
const LABEL = { adaptive: 'Adaptive (Bugspotter)', optimised: 'Optimised fixed worksheet', fixed: 'Hand-written worksheet', random: 'Random problems' };
const pct = x => `${Math.round(x * 100)}%`;
const pct1 = x => `${(x * 100).toFixed(1)}%`;

function chart(d, id) {
  const W = 560, H = 260, L = 44, R = 12, T = 12, B = 36;
  const k = d.strategies.adaptive.accuracyAt.length;
  const x = i => L + (i * (W - L - R)) / (k - 1), y = v => T + (1 - v) * (H - T - B);
  const grid = [0, 0.25, 0.5, 0.75, 1].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#DCE5EC"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${pct(v)}</text>`).join('');
  const ticks = [1, 3, 5, 10, 15].filter(t => t <= k).map(t => `<text x="${x(t - 1)}" y="${H - 14}" text-anchor="middle">${t}</text>`).join('');
  const lines = Object.entries(d.strategies).map(([s, v]) => `<polyline fill="none" stroke="${COLORS[s]}" stroke-width="${s === 'adaptive' ? 3 : 2}" ${s === 'random' ? 'stroke-dasharray="6 5"' : ''} points="${v.accuracyAt.map((a, i) => `${x(i)},${y(a)}`).join(' ')}"/>`).join('');
  const a = d.strategies.adaptive, f = d.strategies.fixed;
  const summary = `Share of simulated students diagnosed correctly after each problem. After 5 problems: adaptive ${pct(a.accuracyAt[4])}, fixed worksheet ${pct(f.accuracyAt[4])}, random ${pct(d.strategies.random.accuracyAt[4])}.`;
  return `<figure class="chart sheet" style="margin:0"><figcaption><h3>${esc(domains[id].name)}</h3><p class="small muted">Correct diagnosis after each problem asked</p></figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(summary)}">${grid}${ticks}<text x="${(W + L) / 2}" y="${H}" text-anchor="middle">problems asked</text>${lines}</svg>
    <div class="legend">${Object.keys(d.strategies).map(s => `<span style="--c:${COLORS[s]}">${LABEL[s]}</span>`).join('')}</div></figure>`;
}

function table(d) {
  return `<div class="table-wrap"><table><thead><tr><th scope="col">Way of choosing problems</th><th scope="col">Correct diagnosis when it stops</th><th scope="col">Problems asked on average</th></tr></thead><tbody>${Object.entries(d.strategies).map(([s, v]) => `<tr><td>${LABEL[s]}</td><td>${pct1(v.accuracyAtStop)}</td><td>${v.meanProblems.toFixed(1)}</td></tr>`).join('')}</tbody></table></div>`;
}

export async function evidencePage(main) {
  main.innerHTML = '<div class="page-head"><h1>Does it work?</h1><p class="muted">Loading the evaluation…</p></div>';
  let e;
  try { e = await (await fetch('docs/eval.json', { cache: 'no-cache' })).json(); }
  catch { main.innerHTML = '<div class="page-head"><h1>Does it work?</h1><p class="err">The evaluation results didn’t load. Run <code>npm run eval</code> to create docs/eval.json, then reload.</p></div>'; return; }

  const all = Object.values(e.domains);
  const avg = key => all.reduce((s, d) => s + d.strategies[key].meanProblems, 0) / all.length;
  const acc = key => all.reduce((s, d) => s + d.strategies[key].accuracyAtStop, 0) / all.length;
  const sub = e.domains.subtraction;
  const sameMark = sub.sameScore.find(x => x.ids.length >= 3) || sub.sameScore[0];
  const name = (dom, id) => domains[dom].hypotheses.find(h => h.id === id)?.name || id;
  const c = e.combined;

  main.innerHTML = `
    <div class="page-head">
      <h1>Does it work?</h1>
      <p class="lede">I tested Bugspotter on simulated students. Each one follows a known rule from the library, with slips mixed in at 0%, 5% or 10% of answers. The question: does the engine name the right rule, and how many problems does it need?</p>
      <p class="muted small">${e.n} simulated students per rule per slip rate, seed ${e.seed}, ${e.generated}. Reproduce it with <code>npm run eval</code>. Full numbers are in <a href="docs/EVAL.md">EVAL.md</a>.</p>
    </div>
    <div class="stat-row">
      <div class="stat sheet"><strong>${avg('adaptive').toFixed(1)}</strong><span>problems on average for Bugspotter to stop and name a rule</span></div>
      <div class="stat sheet"><strong>${pct1(acc('adaptive'))}</strong><span>of those calls were the right rule, averaged over the three topics</span></div>
      <div class="stat sheet"><strong>${avg('optimised').toFixed(1)}</strong><span>problems the best fixed worksheet I could build needs on average, at ${pct1(acc('optimised'))} accuracy</span></div>
    </div>
    <section><h2>Choosing the next problem matters</h2>
      <p>The same inference runs in every case. Only the choice of problems changes. Bugspotter picks the problem whose answer is expected to rule out the most remaining rules, given this student’s answers so far. Random problems often test nothing: a subtraction with no regrouping looks the same for almost every rule.</p>
      <p>To be fair to worksheets, I also built the best fixed one I could: problems chosen greedily by information gain, in the same order for every student. It is a strong baseline, much better than the hand-written worksheet, so compare Bugspotter against it rather than against the hand-written one.</p>
      ${Object.entries(e.domains).map(([id, d]) => `<div class="ev-row">${chart(d, id)}<div>${table(d)}<p class="small muted">With 10% slips, Bugspotter still names the right rule ${pct1(d.strategies.adaptive.bySlip['0.1'])} of the time.</p></div></div>`).join('')}
    </section>
    <section><h2>A mark hides the reason</h2>
      <p>On the ${sameMark.of}-problem subtraction worksheet, these rules all score exactly <strong>${sameMark.score}/${sameMark.of}</strong>: ${sameMark.ids.map(id => `“${esc(name('subtraction', id))}”`).join(', ')}. A teacher who only sees the mark would treat them the same way. Each one needs a different fix.</p>
      <p>Across all three topics, ${all.reduce((n, d) => n + d.sameScore.reduce((m, x) => m + x.ids.length, 0), 0)} of the single rules share their mark with at least one other rule.</p>
    </section>
    ${inconsistent(e)}
    ${realErrors()}
    <section><h2>Where it falls short</h2>
      <ul>
        <li><strong>Students with three bugs at once.</strong> The library holds single bugs and pairs. Of ${c.total} simulated three-bug students whose answers match nothing modelled, Bugspotter said “a pattern I don’t recognise” for ${c.unknown}, named some of their real bugs for ${c.partial}, and named something unrelated for ${c.other}.</li>
        <li><strong>Comparing decimals gives less to go on.</strong> Each answer is one of three choices, so a slip looks more like a rule. At 10% slips, adaptive accuracy for decimals is ${pct(e.domains.decimals.strategies.adaptive.bySlip['0.1'])}, against ${pct(e.domains.decimals.strategies.adaptive.bySlip['0'])} with no slips.</li>
        <li><strong>Simulated, not real.</strong> These students follow their rule perfectly apart from slips. Real students switch between rules and invent new ones. The numbers show that the engine recovers a rule it knows. They don’t show how often real students hold each rule. The classroom study in the write-up is designed to measure that.</li>
        <li><strong>Only rules in the library.</strong> A misconception nobody has written down yet can’t be named. It can only be flagged as unknown, which is why the report says so instead of guessing.</li>
      </ul>
    </section>`;
}

// Coverage of published real errors, before and after the two rules added on 2026-12-23.
function realErrors() {
  const S = domains.subtraction, { problem: p, answers, source } = REAL_ERRORS;
  const isAdded = h => (h.parts || [h.id]).some(id => ADDED_AFTER_CHECK.includes(id));
  const ruleFor = (a, hs) => hs.find(h => h.id !== 'correct' && h.solve(p) === a);
  const before = S.hypotheses.filter(h => !isAdded(h));
  const was = answers.filter(a => ruleFor(a, before)).length, now = answers.filter(a => ruleFor(a, S.hypotheses)).length;
  const added = ADDED_AFTER_CHECK.map(id => `“${esc(S.hypotheses.find(h => h.id === id).name)}”`).join(' and ');
  const correct = p.top - p.bottom;
  const rows = answers.map(a => {
    const old = ruleFor(a, before), cur = ruleFor(a, S.hypotheses);
    return `<tr><td class="hand">${a}</td><td>${old ? esc(old.name) : '<span class="muted">not explained</span>'}</td><td>${cur ? esc(cur.name) : `<span class="muted">not explained${a === correct + 1 ? ': one more than the correct answer, so it may be a slip' : ''}</span>`}</td></tr>`;
  }).join('');
  const { solutions, wrong, topShare, url } = REAL_ERRORS;
  return `<section><h2>Checked against real student errors</h2>
    <p>Magma Math published the handwritten answers students gave to ${p.top} − ${p.bottom}: ${solutions.toLocaleString('en')} solutions, ${wrong} of them wrong. The correct answer is ${correct}. The four most common wrong answers were ${answers.join(', ')}, in that order. ${answers[0]} alone was about ${Math.round(topShare * 100)}% of the wrong answers. The source gives no share for the other three.</p>
    <p>I checked the library against these real student errors published by Magma Math. It explained ${was} of the top 4, so I added two rules: ${added}. It now explains ${now}.</p>
    <div class="table-wrap"><table><thead><tr><th scope="col">Wrong answer (most common first)</th><th scope="col">Rule before</th><th scope="col">Rule now</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p><strong>This shows coverage, not accuracy.</strong> I added the two rules after seeing these answers, so of course they fit them. Whether the rules help diagnose other students has to be tested on new data. I didn’t invent a rule for ${correct + 1}: it is one more than the correct answer, so it could be a slip. “Forgets to pay back once” produces 278 exactly, but Magma Math explains 278 differently, so the rule reproduces the answer without claiming to match their account of it.</p>
    <p>The limits: one problem, one source, and the source doesn’t give the students’ grade level.</p>
    <p class="small muted">Source: <a href="${url}">${esc(source)}</a>.</p>
  </section>`;
}

// Students who apply their rule only some of the time, from scripts/eval.mjs.
function inconsistent(e) {
  const rows = Object.entries(e.domains).flatMap(([id, d]) => Object.entries(d.inconsistent.min3).map(([c, t]) => {
    const m5 = d.inconsistent.min5[c];
    return `<tr><td>${esc(domains[id].short)}</td><td>${Math.round(c * 100)}%</td><td>${pct(t.right / t.total)}</td><td>${pct(t.unknown / t.total)}</td><td>${pct(t.wrongConfident / t.total)}</td><td>${pct(m5.right / m5.total)}</td><td>${pct(m5.wrongConfident / m5.total)}</td></tr>`;
  })).join('');
  return `<section><h2>Students who are not consistent</h2>
    <p>Real students don’t apply a wrong rule every time. These simulated students use their rule on 90%, 70% or 50% of problems and answer correctly otherwise. The most worrying outcome is a wrong rule named with at least 95% confidence. Most often that wrong rule is “No misconception found”.</p>
    <p>Bugspotter now waits for at least ${e.minBeforeCorrect} problems before it may say “No misconception found” (it still needs only 3 to name a wrong rule). I chose this to reduce false all-clears, after looking at results from one batch of simulated students (seed 2026). The numbers below come from a fresh batch (seed ${e.seed}), so the choice wasn’t tuned on them. The earlier 3-problem rule is shown alongside. The comparison is paired: each simulated student is diagnosed once, and both rules are scored on the same answers.</p>
    <div class="table-wrap"><table><thead><tr><th scope="col">Topic</th><th scope="col">Uses the rule</th><th scope="col">Right rule (3 before “none”)</th><th scope="col">“Unknown pattern”</th><th scope="col">Wrong at ≥95% (3 before “none”)</th><th scope="col">Right rule (5 before “none”, the app)</th><th scope="col">Wrong at ≥95% (5 before “none”, the app)</th></tr></thead><tbody>${rows}</tbody></table></div>
  </section>`;
}
