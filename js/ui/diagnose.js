// Diagnose: a live adaptive session, or a finished worksheet entered by a teacher.
import { STOPPING, diagnose, nextProblem, shouldStop } from '../engine/core.js';
import { domains } from '../engine/domains.js';
import { answerHTML, beliefsHTML, esc, problemHTML } from './render.js';
import { reportHTML } from './report.js';
import { animateBars, domainSwitch } from './shared.js';

const { confidence: STOP, minProblems: MIN } = STOPPING;

export function diagnosePage(main, params) {
  const s = { dom: domains[params.get('topic')] || domains.subtraction, mode: params.get('mode') === 'sheet' ? 'sheet' : 'live', who: params.get('as') || 'me', obs: [], current: null, done: false };

  const whoOptions = () => `<option value="me">A real student (type their answers)</option>${s.dom.hypotheses.filter(h => !h.parts).map(h => `<option value="${h.id}"${s.who === h.id ? ' selected' : ''}>Simulated: ${esc(h.name)}</option>`).join('')}`;
  const sim = () => s.dom.hypotheses.find(h => h.id === s.who);

  function render() {
    main.innerHTML = `
      <div class="page-head">
        <h1>Find the rule behind the answers</h1>
        <p class="lede">The student answers a few problems. Every known wrong rule is run on the same problems, and Bugspotter picks each next problem to tell the remaining rules apart.</p>
      </div>
      <div class="row" style="justify-content:space-between;margin-bottom:20px">
        ${domainSwitch(s.dom.id)}
        <label class="row small">Who is answering? <select id="who">${whoOptions()}</select></label>
      </div>
      <div class="tabs" role="tablist">
        <button role="tab" id="tab-live" aria-selected="${s.mode === 'live'}" aria-controls="pane">Live session</button>
        <button role="tab" id="tab-sheet" aria-selected="${s.mode === 'sheet'}" aria-controls="pane">Enter a finished worksheet</button>
      </div>
      <div id="pane" role="tabpanel"></div>`;
    main.querySelector('#who').onchange = e => { s.who = e.target.value; reset(); };
    main.querySelectorAll('[data-topic]').forEach(b => (b.onclick = () => { s.dom = domains[b.dataset.topic]; s.who = 'me'; reset(); }));
    main.querySelector('#tab-live').onclick = () => { s.mode = 'live'; reset(); };
    main.querySelector('#tab-sheet').onclick = () => { s.mode = 'sheet'; reset(); };
    s.mode === 'live' ? live() : sheet();
  }

  function reset() { s.obs = []; s.current = null; s.done = false; render(); }

  function live() {
    const pane = main.querySelector('#pane');
    const post = diagnose(s.dom, s.obs);
    const top = post[0];
    if (!s.done && s.obs.length && shouldStop(top, s.obs.length)) s.done = true;
    if (!s.done && !s.current) s.current = nextProblem(s.dom, s.obs, s.dom.pool());
    if (!s.current) s.done = true;

    const log = s.obs.length ? `<ol class="log">${s.obs.map(o => `<li><span>${problemHTML(s.dom, o.problem)}</span><span class="hand">${answerHTML(s.dom, o.answer, o.problem, true)}</span></li>`).join('')}</ol>` : '<p class="muted small">No answers yet. Every single rule starts equally likely.</p>';
    const thinking = `<aside class="panel sheet" aria-live="polite"><h3>What Bugspotter thinks</h3>${s.obs.length ? beliefsHTML(s.dom, post) : '<p class="muted small">Waiting for the first answer.</p>'}<h3 style="margin-top:20px">Answers so far</h3>${log}</aside>`;

    if (s.done) {
      pane.innerHTML = `<div class="split"><div>${reportHTML(s.dom, s.obs, post)}<div class="row" style="margin-top:28px"><button class="btn" id="again">Start a new session</button></div></div>${thinking}</div>`;
      pane.querySelector('#again').onclick = reset;
      animateBars(pane);
      return;
    }

    const p = s.current, dec = s.dom.id === 'decimals';
    const input = dec
      ? `<p class="muted" id="q-label">Which is larger?</p><div class="choices" role="group" aria-labelledby="q-label">${['A', 'B', '='].map(c => `<button class="btn ghost" data-ans="${c}">${c === '=' ? 'They’re equal' : esc(c === 'A' ? p.x : p.y)}</button>`).join('')}</div>`
      : `<div class="field"><label for="ans">Answer</label><input id="ans" type="text" inputmode="${s.dom.id === 'fractions' ? 'text' : 'numeric'}" autocomplete="off" placeholder="${s.dom.id === 'fractions' ? 'e.g. 5/6' : ''}"></div>`;
    pane.innerHTML = `<div class="split"><div class="sheet ask">
        <p class="muted">Problem ${s.obs.length + 1}${s.obs.length < MIN ? '' : `, stops once one rule passes ${STOP * 100}%`}</p>
        <div class="big">${s.dom.id === 'decimals' ? `${esc(p.x)} or ${esc(p.y)}` : problemHTML(s.dom, p).replace('problem-inline', '')}</div>
        <form id="f" class="ask" novalidate>${input}
          <p class="err" id="err" role="alert"></p>
          <div class="row">${dec ? '' : '<button class="btn go" type="submit">Check answer</button>'}
          ${sim() ? `<button class="btn ghost" type="button" id="fill">Answer as the simulated student</button>` : ''}
          ${s.obs.length >= MIN ? '<button class="btn ghost" type="button" id="finish">Finish and see the report</button>' : ''}</div>
        </form></div>${thinking}</div>`;
    animateBars(pane);

    const submit = raw => {
      const a = s.dom.parseAnswer(raw);
      if (a === null) { pane.querySelector('#err').textContent = s.dom.id === 'fractions' ? 'Write a fraction like 3/4, or a whole number.' : 'Write the answer as a whole number.'; return; }
      s.obs.push({ problem: p, answer: a });
      s.current = null;
      live();
      const next = pane.querySelector('#ans, [data-ans]');
      if (next) next.focus();
    };
    pane.querySelector('#f').onsubmit = e => { e.preventDefault(); submit(pane.querySelector('#ans').value); };
    pane.querySelectorAll('[data-ans]').forEach(b => (b.onclick = () => submit(b.dataset.ans)));
    const fill = pane.querySelector('#fill');
    if (fill) fill.onclick = () => {
      const a = sim().solve(p);
      if (dec) submit(a); else { pane.querySelector('#ans').value = s.dom.formatAnswer(a); submit(pane.querySelector('#ans').value); }
    };
    const fin = pane.querySelector('#finish');
    if (fin) fin.onclick = () => { s.done = true; live(); };
  }

  function sheet() {
    const pane = main.querySelector('#pane');
    const test = s.dom.fixedTest, dec = s.dom.id === 'decimals';
    pane.innerHTML = `<form id="ws" class="sheet" novalidate>
      <h3>${esc(s.dom.name)} worksheet</h3>
      <p class="muted small">${dec ? 'Choose the answer the student picked.' : 'Type exactly what the student wrote, even when it’s wrong.'} Leave a box empty if they skipped it.</p>
      <ol class="ws">${test.map((p, i) => `<li><label for="w${i}">${problemHTML(s.dom, p)}</label>${dec
        ? `<select id="w${i}"><option value="">skipped</option><option value="A">${esc(p.x)}</option><option value="B">${esc(p.y)}</option><option value="=">equal</option></select>`
        : `<input id="w${i}" type="text" autocomplete="off" style="width:8ch">`}<span></span></li>`).join('')}</ol>
      <p class="err" id="err" role="alert"></p>
      <div class="row">
        <button class="btn go" type="submit">Diagnose this worksheet</button>
        ${sim() ? '<button class="btn ghost" type="button" id="fillall">Fill in as the simulated student</button>' : ''}
      </div></form><div id="out" style="margin-top:32px"></div>`;
    const fa = pane.querySelector('#fillall');
    if (fa) fa.onclick = () => test.forEach((p, i) => { const a = sim().solve(p); pane.querySelector(`#w${i}`).value = dec ? a : s.dom.formatAnswer(a); });
    pane.querySelector('#ws').onsubmit = e => {
      e.preventDefault();
      const obs = [], bad = [];
      test.forEach((p, i) => {
        const v = pane.querySelector(`#w${i}`).value.trim();
        if (!v) return;
        const a = s.dom.parseAnswer(v);
        a === null ? bad.push(i + 1) : obs.push({ problem: p, answer: a });
      });
      const err = pane.querySelector('#err');
      if (bad.length) { err.textContent = `Check problem${bad.length > 1 ? 's' : ''} ${bad.join(', ')}: that isn’t an answer I can read.`; return; }
      if (obs.length < 3) { err.textContent = 'Fill in at least 3 answers.'; return; }
      err.textContent = '';
      const out = pane.querySelector('#out');
      out.innerHTML = reportHTML(s.dom, obs, diagnose(s.dom, obs));
      animateBars(out);
      out.querySelector('h2').setAttribute('tabindex', '-1');
      out.querySelector('h2').focus();
    };
  }

  render();
}
