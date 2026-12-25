// Every rule in the library, with the working it produces on a problem that exposes it.
import { exposers } from '../engine/core.js';
import { domains } from '../engine/domains.js';
import { esc, problemHTML, workHTML } from './render.js';

export function libraryPage(main) {
  const total = Object.values(domains).reduce((n, d) => n + d.hypotheses.length - 1, 0);
  const pairs = domains.subtraction.hypotheses.filter(h => h.parts).length;
  main.innerHTML = `
    <div class="page-head">
      <h1>The bug library</h1>
      <p class="lede">Each misconception below is written as a procedure that runs. That is what lets Bugspotter predict, answer by answer, what a student holding it will write.</p>
      <p class="muted">${total} wrong rules in all, including ${pairs} pairs of subtraction bugs that students carry at the same time, plus the correct procedure for each topic. Most single rules come from published research on student errors. Two subtraction rules were added after checking real student errors published by Magma Math (see <a href="#/evidence">Evidence</a>). Sources are listed with each topic.</p>
    </div>
    ${Object.values(domains).map(d => `<section>
      <h2>${esc(d.name)}</h2>
      <p class="muted small">Sources: ${esc(d.source)}</p>
      <div class="lib">${d.hypotheses.filter(h => h.id !== 'correct' && !h.parts).map(h => {
        const ex = exposers(d, h.id, d.fixedTest)[0] || exposers(d, h.id, d.pool())[0];
        return `<article class="sheet">
          <h3>${esc(h.name)}</h3>
          <div class="ex">${workHTML(d, ex, h)}<span class="small muted">The correct answer to ${problemHTML(d, ex)} is ${esc(d.formatAnswer(d.hypotheses[0].solve(ex), ex))}</span></div>
          <dl><dt>The rule</dt><dd>${esc(h.rule)}</dd><dt>Why it makes sense to the student</dt><dd>${esc(h.story)}</dd><dt>How to fix it</dt><dd>${esc(h.fix)}</dd></dl>
          <a href="#/detective?topic=${d.id}" class="small">Practise spotting rules like this</a>
        </article>`;
      }).join('')}</div></section>`).join('')}
    <section><h2>References</h2><ul class="small">
      <li>Brown, J. S., &amp; Burton, R. R. (1978). Diagnostic models for procedural bugs in basic mathematical skills. <i>Cognitive Science</i>, 2(2), 155–192.</li>
      <li>Burton, R. R. (1982). Diagnosing bugs in a simple procedural skill. In D. Sleeman &amp; J. S. Brown (Eds.), <i>Intelligent Tutoring Systems</i>. Academic Press.</li>
      <li>Feldman, M. Q., et al. (2018). Automatic diagnosis of students’ misconceptions in K-8 mathematics. <i>CHI 2018</i>.</li>
      <li>VanLehn, K. (1990). <i>Mind Bugs: The Origins of Procedural Misconceptions</i>. MIT Press.</li>
      <li>Resnick, L. B., et al. (1989). Conceptual bases of arithmetic errors: The case of decimal fractions. <i>Journal for Research in Mathematics Education</i>, 20(1), 8–27.</li>
      <li>Steinle, V., &amp; Stacey, K. (1998). The incidence of misconceptions of decimal notation amongst students in grades 5 to 10. <i>MERGA</i>.</li>
      <li>Ni, Y., &amp; Zhou, Y.-D. (2005). Teaching and learning fraction and rational numbers: The origins and implications of whole number bias. <i>Educational Psychologist</i>, 40(1), 27–52.</li>
      <li>Ashlock, R. B. <i>Error Patterns in Computation</i>. Pearson (multiple editions).</li>
      <li>Abdelsayed, A. (2025, August 8). What handwritten subtraction solutions reveal about thinking. <i>Magma Math</i> (company blog). <a href="https://www.magmamath.com/post/what-handwritten-subtraction-solutions-reveal-about-thinking">magmamath.com</a></li>
    </ul></section>`;
}
