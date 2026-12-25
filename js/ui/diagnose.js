// Diagnose: a live adaptive session, or a finished worksheet entered by a teacher.
import { STOPPING, diagnose, nextProblem, shouldStop } from '../engine/core.js';
import { domains } from '../engine/domains.js';
import { readWorksheet } from '../engine/worksheet.js';
import { answerHTML, beliefsHTML, esc, problemHTML } from './render.js';
import { reportHTML } from './report.js';
import { animateBars, domainSwitch } from './shared.js';

const OWN = {
  subtraction: { problem: '702 - 48', answer: '654', p: 'Write a subtraction like 702 - 48, with the bigger number first.', a: 'Write a whole number.' },
  fractions: { problem: '1/2 + 1/3', answer: '5/6', p: 'Write two fractions joined by + or x, like 1/2 + 1/3. Write a mixed number as one fraction: 3/2, not 1 1/2.', a: 'Write a fraction like 3/4, a mixed number like 1 1/2, or a whole number.' },
  decimals: { problem: '0.4 vs 0.35', answer: '0.4 or equal', p: 'Write two different decimals joined by “vs”, like 0.4 vs 0.35.', a: 'Write the number the student said is larger, or “equal”.' },
};
const START_ROWS = 6;

const { confidence: STOP, minProblems: MIN } = STOPPING;

export function diagnosePage(main, params) {
  const s = { dom: domains[params.get('topic')] || domains.subtraction, mode: params.get('mode') === 'sheet' ? 'sheet' : 'live', who: params.get('as') || 'me', obs: [], current: null, done: false, own: params.get('sheet') !== 'ready', rows: [], skipped: [], steps: [], peek: false };
  const blank = () => Array.from({ length: START_ROWS }, () => ({ problem: '', answer: '' }));
  s.rows = blank();
  // A finished worksheet passed in the link (problem=answer;...), as the home page does: fill it in and diagnose it.
  const given = params.get('rows');
  let autorun = false;
  if (given) {
    s.mode = 'sheet'; s.own = true; autorun = true;
    s.rows = given.split(';').map(r => { const [problem = '', answer = ''] = r.split('='); return { problem, answer }; });
  }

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
    main.querySelectorAll('[data-topic]').forEach(b => (b.onclick = () => { s.dom = domains[b.dataset.topic]; s.who = 'me'; s.rows = blank(); reset(); }));
    main.querySelector('#tab-live').onclick = () => { s.mode = 'live'; reset(); };
    main.querySelector('#tab-sheet').onclick = () => { s.mode = 'sheet'; reset(); };
    s.mode === 'live' ? live() : sheet();
  }

  function reset() { s.skipped = []; s.steps = []; s.peek = false; s.obs = []; s.current = null; s.done = false; render(); }

  function live() {
    const pane = main.querySelector('#pane');
    const post = diagnose(s.dom, s.obs);
    const top = post[0];
    if (!s.done && s.obs.length && shouldStop(top, s.obs.length)) s.done = true;
    const passed = new Set(s.skipped.map(s.dom.problemKey));
    if (!s.done && !s.current) s.current = nextProblem(s.dom, s.obs, s.dom.pool().filter(p => !passed.has(s.dom.problemKey(p))));
    if (!s.current) s.done = true;

    const log = s.obs.length ? `<ol class="log">${s.obs.map(o => `<li><span>${problemHTML(s.dom, o.problem)}</span><span class="hand">${answerHTML(s.dom, o.answer, o.problem, true)}</span></li>`).join('')}</ol>` : '<p class="muted small">No answers yet. Every single rule starts equally likely.</p>';
    // A real student shouldn't see the engine's guesses about them while they answer. Simulated ones don't mind.
    const real = !sim(), hidden = real && !s.peek;
    const skips = s.skipped.length ? `<p class="small"><strong>Said “I don’t know” to:</strong> ${s.skipped.map(p => problemHTML(s.dom, p)).join(', ')}</p>` : '';
    const thinking = hidden ? `<aside class="panel sheet"><h3>${s.done ? 'All done' : 'For the student'}</h3><p class="muted small">${s.done ? 'Pass the screen back to your teacher.' : 'Work each one out on paper, the way you normally would. It’s fine to say you don’t know.'}</p><button class="btn ghost" type="button" data-peek>Show teacher view</button></aside>` : `<aside class="panel sheet" aria-live="polite"><h3>What Bugspotter thinks</h3>${s.obs.length ? beliefsHTML(s.dom, post) : '<p class="muted small">Waiting for the first answer.</p>'}<h3 style="margin-top:20px">Answers so far</h3>${log}${skips}${real && !s.done ? '<div class="row" style="margin-top:16px"><button class="btn ghost" type="button" data-peek>Hide teacher view</button></div>' : ''}</aside>`;
    const wirePeek = () => pane.querySelectorAll('[data-peek]').forEach(b => (b.onclick = () => { s.peek = !s.peek; live(); (pane.querySelector('[data-peek]') || pane.querySelector('.diag h2'))?.focus(); }));

    if (s.done && (hidden || !s.obs.length)) {
      pane.innerHTML = `<div class="split"><div class="sheet ask"><h2>${s.obs.length ? 'That’s everything. Thank you.' : 'Nothing to go on yet'}</h2><p>${s.obs.length ? 'Your teacher can open the report now.' : 'The student didn’t answer any problems, so there is nothing to diagnose.'}</p><div class="row">${s.obs.length ? '<button class="btn go" type="button" data-peek>Show the report</button>' : ''}<button class="btn ghost" type="button" id="again">Start a new session</button></div></div></div>`;
      wirePeek();
      pane.querySelector('#again').onclick = reset;
      return;
    }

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
        <p class="muted">Problem ${s.obs.length + s.skipped.length + 1}${s.obs.length < MIN || hidden ? '' : `, stops once one rule passes ${STOP * 100}%`}</p>
        <div class="big">${s.dom.id === 'decimals' ? `${esc(p.x)} or ${esc(p.y)}` : problemHTML(s.dom, p).replace('problem-inline', '')}</div>
        <form id="f" class="ask" novalidate>${input}
          <p class="err" id="err" role="alert"></p>
          <div class="row">${dec ? '' : `<button class="btn go" type="submit">${real ? 'Next' : 'Check answer'}</button>`}
          ${sim() ? `<button class="btn ghost" type="button" id="fill">Answer as the simulated student</button>` : ''}
          ${real ? '<button class="btn ghost" type="button" id="dunno">I don’t know</button>' : ''}
          ${real && (s.obs.length || s.skipped.length) ? '<button class="btn ghost" type="button" id="undo">Undo last</button>' : ''}
          ${s.obs.length >= MIN ? `<button class="btn ghost" type="button" id="finish">Finish${hidden ? '' : ' and see the report'}</button>` : ''}</div>
        </form></div>${thinking}</div>`;
    animateBars(pane);

    const submit = raw => {
      const a = s.dom.parseAnswer(raw);
      if (a === null) { pane.querySelector('#err').textContent = s.dom.id === 'fractions' ? 'Write a fraction like 3/4, a mixed number like 1 1/2, or a whole number.' : 'Write the answer as a whole number.'; return; }
      s.obs.push({ problem: p, answer: a });
      s.steps.push('answer');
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
    wirePeek();
    const focusAnswer = () => pane.querySelector('#ans, [data-ans]')?.focus();
    const dunno = pane.querySelector('#dunno');
    if (dunno) dunno.onclick = () => { s.skipped.push(p); s.steps.push('skip'); s.current = null; live(); focusAnswer(); };
    const undo = pane.querySelector('#undo');
    if (undo) undo.onclick = () => { s.current = s.steps.pop() === 'skip' ? s.skipped.pop() : s.obs.pop().problem; live(); focusAnswer(); };
    const fin = pane.querySelector('#finish');
    if (fin) fin.onclick = () => { s.done = true; live(); };
  }

  function sheet() {
    const pane = main.querySelector('#pane');
    pane.innerHTML = `<div class="seg" role="group" aria-label="Which problems?" style="margin-bottom:20px"><button type="button" id="own" aria-pressed="${s.own}">My own problems</button><button type="button" id="readymade" aria-pressed="${!s.own}">Ready-made</button></div><div id="sheet"></div>`;
    pane.querySelector('#own').onclick = () => { s.own = true; sheet(); };
    pane.querySelector('#readymade').onclick = () => { s.own = false; sheet(); };
    s.own ? ownSheet(pane.querySelector('#sheet')) : readySheet(pane.querySelector('#sheet'));
  }

  function showReport(pane, obs) {
    const out = pane.querySelector('#out');
    out.innerHTML = reportHTML(s.dom, obs, diagnose(s.dom, obs));
    animateBars(out);
    out.querySelector('h2').setAttribute('tabindex', '-1');
    out.querySelector('h2').focus();
  }

  // A worksheet the class has already done: the teacher types both the problems and the answers.
  function ownSheet(pane) {
    const eg = OWN[s.dom.id];
    const row = (r, i) => `<li><span class="muted" aria-hidden="true">${i + 1}.</span>
      <input type="text" autocomplete="off" data-part="problem" aria-label="Problem ${i + 1}" value="${esc(r.problem)}" placeholder="${i ? '' : `e.g. ${eg.problem}`}">
      <input type="text" autocomplete="off" data-part="answer" aria-label="Student’s answer to problem ${i + 1}" value="${esc(r.answer)}" placeholder="${i ? '' : `e.g. ${eg.answer}`}"></li>`;
    pane.innerHTML = `<form id="ws" class="sheet" novalidate>
      <h3>${esc(s.dom.name)}: your own worksheet</h3>
      <p class="muted small">Type each problem and exactly what the student wrote, even when it’s wrong. ${esc(eg.p)} Leave the answer empty if they skipped it.</p>
      <ol class="own"><li class="own-head" aria-hidden="true"><span></span><b>Problem</b><b>${s.dom.id === 'decimals' ? 'Student said is larger' : 'Student wrote'}</b></li>${s.rows.map(row).join('')}</ol>
      <p class="err" id="err" role="alert"></p>
      <div class="row">
        <button class="btn go" type="submit">Diagnose this worksheet</button>
        <button class="btn ghost" type="button" id="more">Add 5 rows</button>
        ${sim() ? '<button class="btn ghost" type="button" id="fillall">Answer as the simulated student</button>' : ''}
      </div></form><div id="out" style="margin-top:32px"></div>`;
    const lis = [...pane.querySelectorAll('.own li:not(.own-head)')];
    const get = (li, part) => li.querySelector(`[data-part="${part}"]`);
    lis.forEach((li, i) => li.querySelectorAll('input').forEach(el => (el.oninput = () => { s.rows[i][el.dataset.part] = el.value; el.removeAttribute('aria-invalid'); })));
    pane.querySelector('#more').onclick = () => {
      const n = s.rows.length;
      s.rows.push(...Array.from({ length: 5 }, () => ({ problem: '', answer: '' })));
      ownSheet(pane);
      pane.querySelectorAll('[data-part="problem"]')[n].focus();
    };
    const fa = pane.querySelector('#fillall');
    if (fa) fa.onclick = () => lis.forEach((li, i) => {
      const p = s.dom.parse(s.rows[i].problem);
      if (!p) return;
      const a = sim().solve(p);
      get(li, 'answer').value = s.rows[i].answer = s.dom.id !== 'decimals' ? s.dom.formatAnswer(a) : a === 'A' ? p.x : a === 'B' ? p.y : 'equal';
    });
    pane.querySelector('#ws').onsubmit = e => {
      e.preventDefault();
      const { obs, errors } = readWorksheet(s.dom, s.rows);
      const err = pane.querySelector('#err');
      pane.querySelector('#out').innerHTML = '';
      if (errors.length) {
        const { row: n, part } = errors[0];
        err.textContent = `Row ${n}: I can’t read that ${part}. ${part === 'problem' ? eg.p : eg.a}`;
        errors.forEach(x => get(lis[x.row - 1], x.part).setAttribute('aria-invalid', 'true'));
        get(lis[n - 1], part).focus();
        return;
      }
      if (obs.length < 3) { err.textContent = 'Fill in at least 3 problems with answers.'; return; }
      err.textContent = '';
      showReport(pane, obs);
    };
    // After the router's scroll-to-top, so focusing the report brings it into view.
    if (autorun) { autorun = false; setTimeout(() => pane.querySelector('#ws').requestSubmit()); }
  }

  function readySheet(pane) {
    const test = s.dom.fixedTest, dec = s.dom.id === 'decimals';
    pane.innerHTML = `<form id="ws" class="sheet" novalidate>
      <h3>${esc(s.dom.name)}: Bugspotter’s worksheet</h3>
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
      showReport(pane, obs);
    };
  }

  render();
}
