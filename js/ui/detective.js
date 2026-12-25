// Detective: a pretend student has a hidden rule. Probe it, then prove you understand it
// by predicting its next three answers. Understanding a rule means being able to run it.
import { exposers, predict } from '../engine/core.js';
import { domains } from '../engine/domains.js';
import { answerHTML, esc, problemHTML, workHTML } from './render.js';
import { domainSwitch } from './shared.js';

const PLACEHOLDER = { subtraction: 'e.g. 702-48', fractions: 'e.g. 1/2+1/3 or 2/3x3/4', decimals: 'e.g. 0.4 vs 0.35' };
const FORMAT_HELP = { subtraction: 'Write a subtraction like 702-48, with the bigger number first.', fractions: 'Write two fractions joined by + or x, like 1/2+1/3. Write a mixed number as one fraction: 3/2, not 1 1/2.', decimals: 'Write two different decimals joined by “vs”, like 0.4 vs 0.35.' };

export function detectivePage(main, params) {
  const s = { dom: domains[params.get('topic')] || domains.subtraction, hidden: null, probes: [], phase: 'probe', tests: [], verdict: null, attempts: 0 };

  const singles = () => s.dom.hypotheses.filter(h => h.id !== 'correct' && !h.parts);
  // ?as=<rule id> fixes the first student's rule, so a lesson or demo can be repeated. After that it is random.
  let fixed = params.get('as');
  const start = () => {
    const list = singles();
    s.hidden = list.find(h => h.id === fixed) || list[Math.floor(Math.random() * list.length)];
    fixed = null;
    s.probes = []; s.phase = 'probe'; s.tests = []; s.verdict = null; s.attempts = 0;
    render();
  };
  const stillFit = () => singles().filter(h => s.probes.every(o => s.dom.equal(predict(h, o.problem), o.answer)));

  function render() {
    const d = s.dom;
    const fit = stillFit();
    const log = s.probes.map(o => {
      const right = predict(d.hypotheses[0], o.problem), ok = d.equal(right, o.answer);
      return `<li><span>${problemHTML(d, o.problem)}</span><span><span class="hand">${answerHTML(d, o.answer, o.problem)}</span> <span class="small ${ok ? '' : 'muted'}">${ok ? '✓ right' : `✗ correct is ${answerHTML(d, right, o.problem)}`}</span></span></li>`;
    }).join('');

    main.innerHTML = `
      <div class="page-head">
        <h1>Crack the student’s rule</h1>
        <p class="lede">This pretend student uses one wrong rule, every time, with no slips. Give them problems to find the rule. When you think you know it, prove it by predicting their next three answers.</p>
      </div>
      <div class="row" style="margin-bottom:20px">${domainSwitch(d.id)}<button class="btn ghost" id="new">New student</button></div>
      <div class="split">
        <div id="stage"></div>
        <aside class="panel sheet">
          <h3>Your notebook</h3>
          ${s.probes.length ? `<ol class="log">${log}</ol>` : '<p class="muted small">Nothing tried yet. Problems without any regrouping won’t tell you much.</p>'}
          <p class="small" style="margin-top:16px" aria-live="polite">${fit.length === 1 ? 'Only <strong>one</strong> wrong rule in the library fits everything you’ve seen.' : `<strong>${fit.length}</strong> of ${singles().length} wrong rules in the library still fit everything you’ve seen.`}</p>
        </aside>
      </div>`;
    main.querySelectorAll('[data-topic]').forEach(b => (b.onclick = () => { s.dom = domains[b.dataset.topic]; start(); }));
    main.querySelector('#new').onclick = start;
    const stage = main.querySelector('#stage');
    s.phase === 'probe' ? probe(stage) : s.phase === 'test' ? test(stage) : reveal(stage);
  }

  function probe(stage) {
    const d = s.dom;
    const sawWrong = s.probes.some(o => !d.equal(o.answer, predict(d.hypotheses[0], o.problem)));
    stage.innerHTML = `<form id="f" class="sheet ask" novalidate>
        <div class="field"><label for="q">Give the student a problem</label>
        <input id="q" type="text" autocomplete="off" placeholder="${PLACEHOLDER[d.id]}" aria-describedby="err"></div>
        <p class="err" id="err" role="alert"></p>
        <div class="row"><button class="btn go" type="submit">Ask the student</button>
        <button class="btn ghost" type="button" id="rand">Ask a random problem</button></div>
      </form>
      <div class="row" style="margin-top:20px">
        <button class="btn" id="ready"${sawWrong ? '' : ' disabled'}>I know the rule: test me</button>
        <button class="btn ghost" id="giveup">Show me the rule</button>
      </div>
      ${sawWrong ? '' : '<p class="small muted">You can test yourself once you’ve seen the student get one wrong. Right answers can’t show you a wrong rule.</p>'}`;
    const ask = p => {
      if (s.probes.some(o => d.problemKey(o.problem) === d.problemKey(p))) { stage.querySelector('#err').textContent = 'You already asked that one.'; return; }
      s.probes.push({ problem: p, answer: s.hidden.solve(p) });
      render();
      main.querySelector('#q')?.focus();
    };
    stage.querySelector('#f').onsubmit = e => {
      e.preventDefault();
      const p = d.parse(stage.querySelector('#q').value);
      if (!p) { stage.querySelector('#err').textContent = FORMAT_HELP[d.id]; return; }
      if (d.id === 'subtraction' && p.top > 99999) { stage.querySelector('#err').textContent = 'Keep it to five digits or fewer.'; return; }
      ask(p);
    };
    stage.querySelector('#rand').onclick = () => ask(d.random(Math.floor(Math.random() * 1e9)));
    stage.querySelector('#ready').onclick = () => {
      const seen = new Set(s.probes.map(o => d.problemKey(o.problem)));
      const fresh = exposers(d, s.hidden.id, d.pool()).filter(p => !seen.has(d.problemKey(p)));
      // Three problems the hidden rule gets wrong, each split apart from the others in the pool order.
      s.tests = [0, 1, 2].map(i => fresh[Math.floor((i + Math.random()) * fresh.length / 3)]).filter(Boolean);
      s.phase = 'test'; s.attempts++;
      render();
      main.querySelector('#t0')?.focus();
    };
    stage.querySelector('#giveup').onclick = () => { s.phase = 'reveal'; s.verdict = 'gave-up'; render(); };
  }

  function test(stage) {
    const d = s.dom, dec = d.id === 'decimals';
    stage.innerHTML = `<form id="f" class="sheet" novalidate>
      <h3>What will the student write?</h3>
      <p class="muted small">Predict the student’s answer, not the correct one. Get all three right to crack the case.</p>
      <ol class="ws">${s.tests.map((p, i) => `<li><label for="t${i}">${problemHTML(d, p)}</label>${dec
        ? `<select id="t${i}"><option value="">choose</option><option value="A">${esc(p.x)}</option><option value="B">${esc(p.y)}</option><option value="=">equal</option></select>`
        : `<input id="t${i}" type="text" autocomplete="off" style="width:8ch">`}<span></span></li>`).join('')}</ol>
      <p class="err" id="err" role="alert"></p>
      <div class="row"><button class="btn go" type="submit">Check my predictions</button><button class="btn ghost" type="button" id="back">Keep investigating</button></div></form>`;
    stage.querySelector('#back').onclick = () => { s.phase = 'probe'; render(); };
    stage.querySelector('#f').onsubmit = e => {
      e.preventDefault();
      const guesses = s.tests.map((p, i) => d.parseAnswer(stage.querySelector(`#t${i}`).value));
      if (guesses.some(g => g === null)) { stage.querySelector('#err').textContent = 'Fill in all three predictions.'; return; }
      const hits = s.tests.map((p, i) => d.equal(guesses[i], s.hidden.solve(p)));
      if (hits.every(Boolean)) { s.phase = 'reveal'; s.verdict = 'cracked'; render(); return; }
      // A miss becomes evidence: the student's real answers join the notebook.
      s.tests.forEach(p => s.probes.push({ problem: p, answer: s.hidden.solve(p) }));
      s.phase = 'probe';
      render();
      main.querySelector('#err').textContent = `${hits.filter(Boolean).length} of 3 right. The student’s real answers are now in your notebook. Look at the ones you missed.`;
    };
  }

  function reveal(stage) {
    const d = s.dom, h = s.hidden;
    const ex = s.probes.find(o => !d.equal(o.answer, predict(d.hypotheses[0], o.problem)))?.problem || exposers(d, h.id, d.pool())[0];
    stage.innerHTML = `<div class="win">
      ${s.verdict === 'cracked' ? `<h2>Case cracked</h2><p>You predicted all three answers after ${s.probes.length} question${s.probes.length === 1 ? '' : 's'}${s.attempts > 1 ? ` and ${s.attempts} tries` : ''}. You can run the student’s rule in your head, so you understand it.</p>` : '<h2>Here’s the rule</h2>'}
      <h3 style="color:var(--check)">${esc(h.name)}</h3>
      <p>${esc(h.rule)}</p>
      <div>${workHTML(d, ex, h)}</div>
      <p><strong>Why a student might believe it:</strong> ${esc(h.story)}</p>
      <p><strong>How a teacher could fix it:</strong> ${esc(h.fix)}</p>
      <div class="row"><button class="btn go" id="again">Try another student</button></div></div>`;
    stage.querySelector('#again').onclick = start;
    stage.querySelector('h2').setAttribute('tabindex', '-1');
    stage.querySelector('h2').focus();
  }

  start();
}
