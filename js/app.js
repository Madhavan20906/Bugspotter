import { diagnose } from './engine/core.js';
import { domains } from './engine/domains.js';
import { HOME_SHEET } from './engine/subtraction.js';
import { esc, pctOf, problemHTML, workHTML } from './ui/render.js';
import { animateBars } from './ui/shared.js';
import { diagnosePage } from './ui/diagnose.js';
import { classPage } from './ui/classview.js';
import { detectivePage } from './ui/detective.js';
import { libraryPage } from './ui/library.js';
import { evidencePage } from './ui/evidence.js';

const S = domains.subtraction;
const SHEET = HOME_SHEET;
const STUDENTS = [
  { name: 'Meera', bug: 'smaller-from-larger' },
  { name: 'Tom', bug: 'borrow-no-decrement' },
];

function home(main) {
  const correct = S.hypotheses[0];
  const sheets = STUDENTS.map(st => {
    const h = S.hypotheses.find(x => x.id === st.bug);
    const obs = SHEET.map(p => ({ problem: p, answer: h.solve(p) }));
    const score = obs.filter(o => o.answer === correct.solve(o.problem)).length;
    return { ...st, h, obs, score };
  });
  const showcase = SHEET.find(p => p.top === 742);

  main.innerHTML = `
    <div class="hero">
      <div class="copy">
        <h1>Same mark. Different reasons.</h1>
        <p class="lede">Meera and Tom both scored ${sheets[0].score} out of ${SHEET.length}. A mark says they need the same help. Their answers say otherwise: each one follows a consistent wrong rule, and the rules are different.</p>
        <p>Bugspotter finds the rule. Every misconception in its library is a procedure that runs, so it can check which rule reproduces a student’s exact answers, draw the working that rule produces, and choose the one problem that would prove it.</p>
        <div class="row"><button class="btn go" id="reveal">Find each student’s rule</button><a class="btn ghost" href="#/diagnose">Diagnose a student</a></div>
      </div>
      <div class="pair" id="pair">${sheets.map((st, i) => `
        <article class="sheet" aria-labelledby="s${i}">
          <h3 id="s${i}">${st.name}</h3>
          <span class="score" aria-label="Score ${st.score} out of ${SHEET.length}">${st.score}/${SHEET.length}</span>
          <ol class="ws">${st.obs.map(o => { const ok = o.answer === correct.solve(o.problem); return `<li data-wrong="${!ok}"><span>${problemHTML(S, o.problem)}</span><span class="hand">${o.answer}</span><span class="tick ${ok ? 'ok' : 'no'}" aria-label="${ok ? 'right' : 'wrong'}">${ok ? '✓' : '✗'}</span></li>`; }).join('')}</ol>
          <div class="verdict" aria-live="polite"></div>
        </article>`).join('')}
      </div>
    </div>
    <section>
      <h2>How it works</h2>
      <ol class="how" style="margin-top:20px">
        <li><h3>The student answers a few problems</h3><p class="muted">Usually three to five if they follow a wrong rule, and up to about ten to be sure they don’t. Each next problem is the one most likely to tell the remaining rules apart.</p></li>
        <li><h3>Every known wrong rule answers them too</h3><p class="muted">${Object.values(domains).reduce((n, d) => n + d.hypotheses.length - 1, 0)} executable wrong rules across subtraction, fractions and decimals, plus the correct procedure for each, drawn from research and real student work. Slips are allowed for, and so is “a rule I don’t know”.</p></li>
        <li><h3>The rule that matches is named</h3><p class="muted">With the evidence, the working it produces, why it makes sense to the student, and the problem that would confirm it.</p></li>
      </ol>
    </section>
    <section class="cards">
      <a class="sheet" href="#/diagnose" style="text-decoration:none;color:inherit"><h3>Diagnose</h3><p class="muted small">Run a live session with a student, or type in a worksheet they have already done.</p></a>
      <a class="sheet" href="#/class" style="text-decoration:none;color:inherit"><h3>Class</h3><p class="muted small">Paste a whole class’s answers and group the students by rule instead of by mark.</p></a>
      <a class="sheet" href="#/detective" style="text-decoration:none;color:inherit"><h3>Detective</h3><p class="muted small">For students: find a pretend student’s hidden rule, then prove it by predicting their answers.</p></a>
      <a class="sheet" href="#/evidence" style="text-decoration:none;color:inherit"><h3>Evidence</h3><p class="muted small">How accurate it is on simulated students, and where it falls short.</p></a>
    </section>`;

  main.querySelector('#reveal').onclick = e => {
    e.target.disabled = true;
    e.target.textContent = 'Rules found';
    sheets.forEach((st, i) => {
      const art = main.querySelectorAll('#pair article')[i];
      const post = diagnose(S, st.obs);
      const h = S.hypotheses.find(x => x.id === post[0].id);
      art.querySelectorAll('li[data-wrong="true"]').forEach(li => li.classList.add('lit'));
      art.querySelector('.verdict').innerHTML = `<p class="small muted">Bugspotter’s diagnosis, ${pctOf(post[0].p)} confident</p>
        <p class="name">${esc(h.name)}</p><p class="small">${esc(h.rule)}</p>
        <p class="small muted">${problemHTML(S, showcase)} the way ${st.name} does it:</p>${workHTML(S, showcase, h)}
        <p class="small"><a href="#/diagnose?rows=${encodeURIComponent(st.obs.map(o => `${o.problem.top}-${o.problem.bottom}=${o.answer}`).join(';'))}">See ${st.name}’s full report</a></p>`;
      art.classList.add('revealed');
    });
    animateBars(main);
  };
}

const routes = { '': home, diagnose: diagnosePage, class: classPage, detective: detectivePage, library: libraryPage, evidence: evidencePage };

function route() {
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const page = routes[path] || home;
  const main = document.getElementById('main');
  document.querySelectorAll('.bar nav a').forEach(a => (a.getAttribute('href') === `#/${path}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  page(main, new URLSearchParams(query));
  window.scrollTo(0, 0);
  if (path) main.focus({ preventScroll: true });
}

addEventListener('hashchange', route);
route();
