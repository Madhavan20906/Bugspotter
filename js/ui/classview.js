// Class: paste a table of answers, see the class by mark, then by the rule behind the mark.
import { exposers, predict } from '../engine/core.js';
import { domains } from '../engine/domains.js';
import { CLASS_CHECK, diagnoseClass, groupByMark, groupByRule, readClass, sampleClass } from '../engine/classroom.js';
import { answerHTML, esc, pctOf, problemHTML, workHTML } from './render.js';
import { reportHTML } from './report.js';
import { animateBars, domainSwitch } from './shared.js';

// Kept only in this tab's memory, so moving between pages doesn't lose a class. Closing the tab clears it.
const typed = {};
const n = (k, one, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;
const PLAIN = {
  correct: { title: 'No misconception found', note: 'Their answers match the correct procedure, apart from any slips.' },
  unsure: { title: 'Ask one more problem', note: 'Their answers fit more than one explanation. Each student’s problem below does the most to settle it.' },
  unknown: { title: 'A pattern I don’t recognise', note: 'No rule in the library fits. Ask each student to talk through one wrong answer.' },
  few: { title: 'Not enough answers', note: 'Fewer than three answers I could read, so there is nothing to diagnose yet.' },
};

export function classPage(main, params) {
  const s = { dom: domains[params.get('topic')] || domains.subtraction, view: 'mark', results: null, data: null, sample: false, open: null };
  const wantSample = params.get('sample') !== null;

  function render() {
    main.innerHTML = `
      <div class="page-head no-print">
        <h1>One class, grouped by reason</h1>
        <p class="lede">Paste the whole class’s answers. Bugspotter diagnoses every student, then groups them by the rule they’re following instead of the mark they got.</p>
      </div>
      <div class="row no-print" style="margin-bottom:20px">${domainSwitch(s.dom.id)}</div>
      <form class="sheet no-print" id="cf" novalidate>
        <label for="table"><h3>Your class’s answers</h3></label>
        <p class="muted small" id="cf-help">Copy the table from a spreadsheet, or type it with commas. Put the problems along the top, then one row for each student: a name or initials, then exactly what they wrote. Leave a cell empty if they skipped it. ${s.dom.id === 'fractions' ? 'In a spreadsheet, format the cells as plain text first, or 2/5 may turn into a date.' : s.dom.id === 'decimals' ? 'For each pair, enter the number the student said is larger, or “equal”.' : ''}</p>
        <textarea id="table" rows="7" spellcheck="false" aria-describedby="cf-help" placeholder="${esc(example())}">${esc(typed[s.dom.id] || '')}</textarea>
        <p class="err" id="cerr" role="alert"></p>
        <div class="row"><button class="btn go" type="submit">Diagnose the class</button><button class="btn ghost" type="button" id="sample">Try a sample class</button><button class="btn ghost" type="button" id="check">Print a class worksheet</button></div>
        <p class="muted small">Names stay in this tab and are gone when you close it.</p>
      </form>
      <div id="class-out"></div>
      <div id="print-check" class="print-check"></div>`;
    main.querySelectorAll('[data-topic]').forEach(b => (b.onclick = () => { s.dom = domains[b.dataset.topic]; s.results = null; s.sample = false; render(); }));
    const area = main.querySelector('#table');
    area.oninput = () => { typed[s.dom.id] = area.value; s.sample = false; };
    main.querySelector('#cf').onsubmit = e => { e.preventDefault(); run(); };
    main.querySelector('#sample').onclick = () => { area.value = typed[s.dom.id] = sampleClass(s.dom); s.sample = true; run(); };
    main.querySelector('#check').onclick = printCheck;
  }

  const example = () => { const [a, b, c] = CLASS_CHECK[s.dom.id]; const x = { subtraction: ['1598', '888', '2937'], fractions: ['11/12', '1/4', '3/4'], decimals: ['1.303', '0.6', '0.4'] }[s.dom.id]; return `Student, ${a}, ${b}, ${c}\nMeera, ${x.join(', ')}`; };

  function run() {
    const err = main.querySelector('#cerr'), out = main.querySelector('#class-out');
    out.innerHTML = ''; s.results = null; s.open = null;
    s.data = readClass(s.dom, main.querySelector('#table').value);
    err.textContent = s.data.error || '';
    if (s.data.error) { main.querySelector('#table').focus(); return; }
    s.results = diagnoseClass(s.dom, s.data);
    s.view = 'mark';
    results();
    const h = out.querySelector('h2');
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
    out.scrollIntoView({ block: 'start' });
  }

  function results() {
    const out = main.querySelector('#class-out'), marks = groupByMark(s.results), groups = groupByRule(s.results);
    const rules = groups.filter(g => g.kind === 'rule'), held = rules.reduce((t, g) => t + g.students.length, 0);
    const clash = marks.filter(m => m.rules > 1).sort((a, b) => b.rules - a.rules || b.students.length - a.students.length)[0];
    const unread = s.data.unread;
    out.innerHTML = `
      <section class="class-head">
        <h2>${held ? `${n(held, 'student')}, ${n(rules.length, 'wrong rule')}` : 'No wrong rule found in this class'}</h2>
        ${s.sample ? '<p class="small"><strong>This is an invented class.</strong> Each student was generated from a known rule, with a few slips added. Real answers will be messier.</p>' : ''}
        ${clash ? `<p class="lede">${n(clash.students.length, 'student')} scored ${clash.score} out of ${clash.of}. Between them they follow <strong>${clash.rules} different wrong rules</strong>.</p>` : ''}
        ${unread.length ? `<p class="small"><strong>${n(unread.length, 'answer')} left out</strong> because I couldn’t read ${unread.length === 1 ? 'it' : 'them'}: ${unread.slice(0, 5).map(u => `${esc(u.name)}, ${problemHTML(s.dom, u.problem)}, “${esc(u.text)}”`).join('; ')}${unread.length > 5 ? '; and more' : ''}.</p>` : ''}
        ${s.dom.id === 'decimals' && held ? '<p class="small"><strong>Check before acting.</strong> With only three possible answers, guessing can look like a rule. Ask one student in each group to explain an answer.</p>' : ''}
        <div class="row no-print"><div class="seg" role="group" aria-label="Group the class by">
          <button type="button" data-view="mark" aria-pressed="${s.view === 'mark'}">Group by mark</button>
          <button type="button" data-view="rule" aria-pressed="${s.view === 'rule'}">Group by rule</button></div>
          ${s.view === 'rule' ? '<button class="btn ghost" type="button" id="print">Print these groups</button>' : ''}</div>
      </section>
      <div class="groups" id="groups">${s.view === 'mark' ? marks.map(markHTML).join('') : groups.map(groupHTML).join('')}</div>
      <div id="one" class="no-print"></div>`;
    out.querySelectorAll('[data-view]').forEach(b => (b.onclick = () => { s.view = b.dataset.view; s.open = null; results(); out.querySelector(`[data-view="${s.view}"]`).focus({ preventScroll: true }); }));
    const pr = out.querySelector('#print');
    if (pr) pr.onclick = () => print();
    out.querySelectorAll('[data-student]').forEach(b => (b.onclick = () => show(Number(b.dataset.student), b)));
  }

  const chip = (r, mark = true) => { const i = s.results.indexOf(r); return r.post ? `<li><button type="button" class="chip" data-student="${i}" aria-label="${esc(r.name)}, ${r.score} out of ${r.of}. Open report">${esc(r.name)}${mark ? `<span>${r.score}/${r.of}</span>` : ''}</button></li>` : `<li><span class="chip flat">${esc(r.name)}${mark ? `<span>${r.score}/${r.of}</span>` : ''}</span></li>`; };
  const chips = (list, mark) => `<ul class="chips">${list.map(r => chip(r, mark)).join('')}</ul>`;

  const markHTML = m => `<article class="sheet group"><h3><span class="hand mark-no">${m.score}/${m.of}</span> ${n(m.students.length, 'student')}</h3>${chips(m.students, false)}
    ${m.rules > 1 ? `<p class="small same">Same mark, ${m.rules} different wrong rules.</p>` : ''}</article>`;

  function groupHTML(g) {
    if (g.kind !== 'rule') {
      const t = PLAIN[g.kind];
      return `<article class="sheet group"><h3>${t.title}</h3><p class="muted small">${n(g.students.length, 'student')}. ${t.note}</p>${chips(g.students)}
        ${g.kind === 'unsure' ? `<ul class="small ask-next">${g.students.filter(r => r.next).map(r => `<li>${esc(r.name)}: ${problemHTML(s.dom, r.next)}</li>`).join('')}</ul>` : ''}</article>`;
    }
    const h = s.dom.hypotheses.find(x => x.id === g.key), correct = s.dom.hypotheses[0];
    const shown = s.data.problems.filter(p => !s.dom.equal(predict(h, p), predict(correct, p))).sort((a, b) => s.dom.cost(a) - s.dom.cost(b))[0];
    const asked = new Set(s.data.problems.map(s.dom.problemKey));
    const proof = exposers(s.dom, h.id, s.dom.pool()).filter(p => !asked.has(s.dom.problemKey(p))).sort((a, b) => s.dom.cost(a) - s.dom.cost(b))[0];
    const fixes = (h.parts ? h.parts.map(id => s.dom.hypotheses.find(x => x.id === id)) : [h]).map(x => `<p>${esc(x.fix)}</p>`).join('');
    const lowest = Math.min(...g.students.map(r => r.top.p));
    return `<article class="sheet group is-rule"><h3>${esc(h.name)}</h3>
      <p class="muted small">${n(g.students.length, 'student')}, ${lowest >= 0.995 ? 'over 99%' : `${g.students.length > 1 ? 'at least ' : ''}${pctOf(lowest)}`} confident${g.students.length > 1 ? ' for each' : ''}</p>${chips(g.students)}
      <div class="group-body"><div><p>${esc(h.rule)}</p>${shown ? workHTML(s.dom, shown, h) : ''}</div>
      <div><h4>Teach this group</h4>${fixes}${proof ? `<p>Then try ${problemHTML(s.dom, proof)}. This rule gives <span class="hand">${answerHTML(s.dom, predict(h, proof), proof)}</span>. The correct answer is <span class="hand">${answerHTML(s.dom, predict(correct, proof), proof)}</span>.</p>` : ''}</div></div></article>`;
  }

  function show(i, button) {
    const r = s.results[i], one = main.querySelector('#one');
    main.querySelectorAll('.chip[aria-expanded]').forEach(c => c.removeAttribute('aria-expanded'));
    button.setAttribute('aria-expanded', 'true');
    one.innerHTML = `<section class="one"><div class="row" style="justify-content:space-between;margin-bottom:20px"><h2 tabindex="-1">${esc(r.name)}: ${r.score} out of ${r.of}</h2><button class="btn ghost" type="button" id="close">Close report</button></div>
      ${r.skipped ? `<p class="small muted">Skipped ${n(r.skipped, 'problem')}.</p>` : ''}${reportHTML(s.dom, r.obs, r.post)}</section>`;
    animateBars(one);
    one.querySelector('h2').focus({ preventScroll: true });
    one.scrollIntoView({ block: 'start' });
    one.querySelector('#close').onclick = () => { one.innerHTML = ''; button.removeAttribute('aria-expanded'); button.focus(); };
  }

  // A worksheet to hand out. Printing it swaps the page for the sheet, then swaps back.
  function printCheck() {
    const sheet = main.querySelector('#print-check'), dec = s.dom.id === 'decimals';
    sheet.innerHTML = `<h1>${esc(s.dom.name)}</h1><p>Name: ______________________________</p><p>${dec ? 'Circle the larger number in each pair. If they are the same, write “equal”.' : 'Show your working. If you don’t know how to do one, leave it blank.'}</p>
      <ol>${CLASS_CHECK[s.dom.id].map(t => { const p = s.dom.parse(t); return `<li>${dec ? `<span class="problem-inline">${esc(p.x)}</span><span class="problem-inline">${esc(p.y)}</span>` : `${problemHTML(s.dom, p)}<span class="problem-inline">=</span>`}</li>`; }).join('')}</ol>`;
    document.body.classList.add('printing-check');
    addEventListener('afterprint', () => document.body.classList.remove('printing-check'), { once: true });
    print();
  }

  render();
  // After the router's scroll-to-top, so the results stay in view.
  if (wantSample) setTimeout(() => main.querySelector('#sample')?.click());
}
