// The diagnosis report: what rule, the evidence, the working, and what to do next.
import { UNKNOWN, exposers, nextProblem, predict, separator } from '../engine/core.js';
import { SURE } from '../engine/classroom.js';
import { answerHTML, beliefsHTML, esc, pctOf, problemHTML, workHTML } from './render.js';

// Below SURE the report asks for one more problem instead of giving a verdict.
const byId = (dom, id) => dom.hypotheses.find(h => h.id === id);

export function reportHTML(dom, obs, post) {
  const top = post[0];
  const correct = dom.hypotheses[0];
  const pool = dom.pool();
  const asked = new Set(obs.map(o => dom.problemKey(o.problem)));
  const wrong = obs.filter(o => !dom.equal(predict(correct, o.problem), o.answer));

  if (top.id === UNKNOWN) {
    const near = post.filter(r => r.id !== UNKNOWN).slice(0, 3);
    return `<div class="report">
      <div class="diag"><h2>These answers don’t match any rule I know</h2>
      <p>${wrong.length} of ${obs.length} answers are wrong, and no rule in the library fits the whole pattern well enough to name. This might be a rule nobody has written down yet, or careless slips.</p>
      <p>Ask the student to talk through one of the wrong answers out loud. That is the fastest way to see a new rule.</p></div>
      ${evidenceTable(dom, obs, byId(dom, near[0].id), 'Closest rule I know')}
      <section><h3>Closest matches</h3>${beliefsHTML(dom, post, 4)}</section></div>`;
  }

  const h = byId(dom, top.id);
  if (h.id === 'correct') {
    const n = wrong.length;
    // Rules that would have produced at least one of the wrong answers. Never claim there are none without checking.
    const fits = dom.hypotheses.filter(x => x.id !== 'correct' && !x.parts)
      .map(x => ({ x, k: wrong.filter(o => dom.equal(predict(x, o.problem), o.answer)).length }))
      .filter(f => f.k).sort((a, b) => b.k - a.k);
    const slips = !n ? 'Every answer matches the correct procedure.'
      : fits.length ? `${n} wrong answer${n > 1 ? 's' : ''}. “${esc(fits[0].x.name)}” would give ${n === 1 ? 'that answer' : `${fits[0].k} of them`}, but the student got other problems right that this rule gets wrong.`
      : `${n} wrong answer${n > 1 ? 's' : ''}, and no single rule in the library predicts ${n > 1 ? 'any of them' : 'it'}.`;
    if (top.p < SURE) {
      const next = nextProblem(dom, obs, pool);
      const rival = post.find(r => r.id !== 'correct' && r.id !== UNKNOWN);
      return `<div class="report">
      <div class="diag"><p class="muted">No diagnosis yet</p><h2 class="name">Not enough evidence yet</h2>
      <p>${slips} These problems can’t rule out a wrong rule: “${esc(byId(dom, rival.id).name)}” is still possible.</p></div>
      ${next ? `<div class="callout"><p><strong>Ask this next:</strong> ${problemHTML(dom, next)}. It does the most to separate the rules that are left. The correct answer is <span class="hand">${answerHTML(dom, predict(correct, next), next)}</span>.</p></div>` : ''}
      ${evidenceTable(dom, obs, h, 'Correct procedure gives')}
      <section><h3>Still possible</h3>${beliefsHTML(dom, post, 5)}</section></div>`;
    }
    return `<div class="report">
      <div class="diag"><p class="muted">Diagnosis</p><h2 class="name">No misconception found</h2>
      <p>${slips}${n ? ' A slip is the likelier explanation.' : ''} Confidence: ${pctOf(top.p)}.</p></div>
      ${evidenceTable(dom, obs, h, 'Correct procedure gives')}
      <section><h3>Other rules considered</h3>${beliefsHTML(dom, post, 4)}</section></div>`;
  }

  // Working: a wrong answer this rule predicted exactly.
  const shown = obs.find(o => !dom.equal(predict(correct, o.problem), o.answer) && dom.equal(predict(h, o.problem), o.answer)) || obs[0];
  const proof = exposers(dom, h.id, pool).filter(p => !asked.has(dom.problemKey(p))).sort((a, b) => dom.cost(a) - dom.cost(b))[0];
  const runnerUp = post.find(r => r.id !== h.id && r.id !== UNKNOWN);
  const unsure = top.p < SURE && runnerUp;
  // Problems where this rule and the correct method disagree show how often the student really uses the rule.
  const exposing = obs.filter(o => !dom.equal(predict(h, o.problem), predict(correct, o.problem)));
  const used = exposing.filter(o => dom.equal(predict(h, o.problem), o.answer)).length;
  const sometimes = top.sometimes > 0.5;
  const sep = unsure ? separator(dom, h.id, runnerUp.id, pool.filter(p => !asked.has(dom.problemKey(p)))) : null;
  const parts = h.parts ? h.parts.map(id => byId(dom, id)) : [h];

  return `<div class="report">
    <div class="diag">
      <p class="muted">${unsure ? 'Leaning towards' : 'Most likely rule'} (${pctOf(top.p)} confident after ${obs.length} problems)</p>
      <h2 class="name">${esc(h.name)}</h2>
      ${parts.map(x => `<p>${esc(x.rule)}</p>`).join('')}
      ${dom.id === 'decimals' ? '<p class="small"><strong>Check before acting.</strong> With only three possible answers, guessing can look like a rule. Ask the student to explain one answer before acting on this.</p>' : ''}
      ${sometimes ? `<p><strong>Used only some of the time.</strong> ${exposing.length} of these problems can reveal the rule, and the student used it on ${used}. They may already half-know the correct method, so ask what made them choose differently each time.</p>` : ''}
    </div>
    ${unsure && sep ? `<div class="callout"><p><strong>Not certain yet.</strong> To tell “${esc(h.name)}” from “${esc(byId(dom, runnerUp.id).name)}”, ask ${problemHTML(dom, sep)}. The first rule gives <span class="hand">${answerHTML(dom, predict(h, sep), sep)}</span>, the second gives <span class="hand">${answerHTML(dom, predict(byId(dom, runnerUp.id), sep), sep)}</span>.</p></div>` : ''}
    <section class="cards" style="margin-top:0">
      <div class="sheet"><h3>What the student did</h3><p class="small muted">${problemHTML(dom, shown.problem)}, worked with this rule</p>${workHTML(dom, shown.problem, h)}</div>
      <div class="sheet"><h3>What the correct procedure does</h3><p class="small muted">Same problem</p>${workHTML(dom, shown.problem, correct)}</div>
    </section>
    ${evidenceTable(dom, obs, h, 'This rule predicts')}
    <section style="margin-top:0"><h3>Why this rule makes sense to the student</h3>${parts.map(x => `<p>${esc(x.story)}</p>`).join('')}</section>
    <section style="margin-top:0"><h3>What to do next</h3>
      ${parts.map(x => `<p>${esc(x.fix)}</p>`).join('')}
      <div class="callout"><p>Let the student catch it themselves. ${esc(dom.check(shown.problem, shown.answer))}</p></div>
      ${proof ? `<p>To confirm it, give them ${problemHTML(dom, proof)}. If they use this rule on it, they will write <span class="hand">${answerHTML(dom, predict(h, proof), proof)}</span>. The correct answer is <span class="hand">${answerHTML(dom, predict(correct, proof), proof)}</span>.</p>` : ''}
    </section>
    <section style="margin-top:0"><h3>Every rule considered</h3>${beliefsHTML(dom, post, 5)}<p class="small muted">${dom.hypotheses.length - 1} wrong rules, the correct procedure and an “unknown pattern” option were run on every answer. Sources: ${esc(dom.source)}.</p></section>
  </div>`;
}

function evidenceTable(dom, obs, h, label) {
  const correct = dom.hypotheses[0];
  const rows = obs.map(o => {
    const pred = predict(h, o.problem), right = predict(correct, o.problem);
    const m = dom.equal(pred, o.answer);
    return `<tr><td>${problemHTML(dom, o.problem)}</td><td class="hand">${answerHTML(dom, o.answer, o.problem, true)}</td><td>${answerHTML(dom, pred, o.problem)}</td><td>${answerHTML(dom, right, o.problem)}</td><td class="${m ? 'y' : 'n'}">${m ? '✓ <span class="sr">matches</span>' : '✗ <span class="sr">does not match</span>'}</td></tr>`;
  }).join('');
  return `<section style="margin-top:0"><h3>The evidence</h3><div class="table-wrap"><table><thead><tr><th scope="col">Problem</th><th scope="col">Student wrote</th><th scope="col">${esc(label)}</th><th scope="col">Correct</th><th scope="col">Match</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
