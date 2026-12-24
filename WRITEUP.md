# Bugspotter: find the rule behind the wrong answers

**Track:** App/Software Development, with Machine Learning/AI Workflow (probabilistic diagnosis)
**Thematic track:** Understand and Diagnose, with a student-facing Explain and Explore mode
**Prototype:** https://madhavan20906.github.io/Bugspotter/
**Code:** https://github.com/Madhavan20906/Bugspotter (MIT)

---

## The problem: a mark tells you how many, not why

Meera and Tom both score 3 out of 6 on a subtraction worksheet. A gradebook records the same number for both, and the usual response is the same for both: re-teach subtraction, assign more practice.

Their answers tell a different story. Meera writes 83 − 44 = 41. In every column she takes the smaller digit from the larger one, because she was told "you can't take a bigger number from a smaller one". Tom writes 83 − 44 = 49. He adds the borrowed ten but never takes it away from the tens column. Two different misunderstandings need two different fixes. More practice helps neither of them: each one practises their wrong rule and gets more fluent at it.

This is not a rare edge case. In 1978 Brown and Burton showed that many children's subtraction errors are not random slips. They are **systematic**: the child is faithfully running a procedure that is wrong in one specific way, a "bug". VanLehn's later work (*Mind Bugs*, 1990) explained where bugs come from. A student hits a step they don't understand, patches over it with something sensible-looking (a "repair"), and keeps using the patch. The same pattern has been documented far beyond subtraction. In decimals, "longer is larger" (0.45 > 0.6 because 45 > 6) is widely reported in school studies (Resnick et al., 1989; Steinle & Stacey, 1998). In fractions, adding tops and bottoms (1/2 + 1/3 = 2/5) comes from whole-number bias (Ni & Zhou, 2005).

ConstructEd's brief points at the same gap: grades stay steady while readiness falls, because tools measure **accuracy** rather than **understanding**. A wrong answer contains information about *how the student thinks*. A score throws that information away.

Teachers know this, and good teachers diagnose by hand. They look across a worksheet, spot the pattern and ask the student to talk through one problem. But that takes time a teacher with 35 students rarely has. And some bugs are hard to see by eye. "Zero makes it small" (a patched version of "longer is larger") gets most decimal questions right and only fails on specific pairs.

**Who this is for:** maths teachers in grades 3–8 and tutors, plus the students themselves through a second mode that teaches the *reasoning* of diagnosis.

## The idea: misconceptions you can run

Most "AI tutor" tools judge answers right or wrong, or ask a language model to guess what went wrong. Bugspotter does something more specific and more checkable:

1. **Model inconsistent students:** let a rule apply only some of the time, so a student who switches between a bug and the correct method isn't confidently called correct. This is the biggest weakness the evaluation found.
2. *Every misconception is executable code.** "Smaller from larger" is a variant of the column-subtraction procedure. "Adds tops and bottoms" is a function. The library holds **64 wrong rules** across three topics: 53 for subtraction (13 single bugs plus 40 two-bug combinations), 6 for fractions and 5 for decimals. The correct procedure for each topic is modelled the same way. Most single rules come from the research literature above. Two subtraction rules were added after checking real student errors published by Magma Math (see the evaluation).
2. **Diagnosis is inference over those rules.** Given a student's answers, every rule "takes the same test". Bayesian inference scores each one, with explicit allowances for **slips** (careless errors no rule predicts) and for **"a pattern I don't recognise"**, so the system can say it doesn't know instead of forcing a label.
3. **The next problem is chosen to tell the remaining rules apart.** Bugspotter picks the problem whose answer is expected to cut uncertainty the most (expected information gain). A problem with no regrouping reveals almost nothing, because every subtraction rule gets it right. A problem like 2101 − 503 splits the field.
4. **The report shows its working.** It names the rule, then **redraws the student's pencil work** as that rule would produce it, digit by digit on squared paper: crossed-out digits, borrow marks, and the exact column that went wrong, highlighted. Beside it is the correct working for the same problem, then an evidence table (what the student wrote, what the rule predicts, the correct answer). It also explains *why the rule makes sense to the student*, says what to do about it, gives a self-check the student can run themselves ("Check: 614 + 136 = 750, not 742") and names one problem that would confirm the diagnosis.

Because the rules run, every claim the system makes can be tested. If it says "this student has *borrows past the zero*", it also predicts their exact answer to the next problem.

### Two ways to use it

- **Diagnose (for teachers):** run a live adaptive session with a student, or type in a finished worksheet. For demos, a "simulated student" can answer using any rule in the library.
- **Detective (for students):** a pretend student has a hidden wrong rule. You give them problems, watch their answers, and form a theory. A counter shows how many rules in the library still fit. You can't even start the test until you've seen a wrong answer, because right answers can't reveal a wrong rule. To win, you must **predict the student's next three answers**. Being able to run someone's rule in your head is what understanding it means. This mode trains the error analysis, hypothesis testing and "find the counterexample" thinking that sits behind real mathematical understanding. It also builds the habit of treating a wrong answer as something to investigate rather than something shameful.

## How I built it

- **Engine (`js/engine/`):** plain JavaScript ES modules with no dependencies. Subtraction is a column machine with bug "overrides", so each bug produces its own trace for the drawing as well as its answer. The two-bug hypotheses are generated by combining override sets, and any combination that behaves identically to an existing rule is removed. Fractions compare by value, so 2/4 counts the same as 1/2. Decimals use the three-way choice (first, second, equal).
- **Inference (`core.js`):** log-likelihood per hypothesis with a slip rate of 8%, a prior that makes two-bug combinations less likely than single bugs, an "unknown pattern" hypothesis, and greedy expected-entropy minimisation for problem choice. Predictions are cached per problem so live sessions respond instantly.
- **Interface:** static HTML/CSS/JS, no build step, hosted free on GitHub Pages. The visual language is a squared exercise book: printed digits in a monospaced face, the student's answers in handwriting, and the diagnosis in the green ink many teachers check with. The layout works down to phone width, has visible keyboard focus and respects reduced-motion settings.
- **Privacy by design:** everything runs in the browser. No account, no server, no student data leaves the page. That matters for a tool used with children.
- **Tests:** `npm test` runs 14 test groups. Every bug reproduces its textbook answer, and correct subtraction matches arithmetic across 300 problems. Adaptive diagnosis recovers **every** one of the 64 wrong rules and 3 correct procedures with no slips, and random answers are reported as "unknown". A single slip doesn't turn a correct student into a buggy one. The self-check never approves a wrong answer, a reordered problem (1/2 + 1/3 then 1/3 + 1/2) is never asked twice, and the real Magma Math answers are reproduced as stated below.

**AI disclosure:** I built Bugspotter with Claude Code (Anthropic's coding agent) as a pair programmer for the engine, interface, tests and evaluation harness. The product itself uses no language model: diagnosis is transparent Bayesian inference over hand-written rules, so it is free to run, works offline, and its reasoning can be inspected line by line.

## Evaluation: what I measured, and what I haven't yet

### What I measured (simulated students)

`npm run eval` runs every rule as a simulated student: 20 students per rule per slip rate, at 0%, 5% and 10% slips, on random seed 2027. It compares four ways of choosing problems with the **same** inference and the same stopping rule the app uses. A wrong rule is named when it reaches 95% probability after at least 3 problems. "No misconception found" needs at least 5 problems. Otherwise a session stops after 15 problems.

- **Hand-written worksheet:** the topic's fixed worksheet.
- **Optimised fixed worksheet:** the best fixed worksheet I could build. Problems are ordered greedily by information gain, the same order for every student.
- **Random problems** from a 200–300 problem pool.
- **Adaptive (Bugspotter):** each next problem chosen from this student's answers so far.

| Topic | Hand-written worksheet | Optimised fixed worksheet | Random problems | **Adaptive (Bugspotter)** |
|---|---|---|---|---|
| Subtraction (53 wrong rules) | 91.6% correct, 10.8 problems | 99.6%, 4.4 | 74.4%, 10.8 | **99.8%, 3.3 problems** |
| Fractions (6 wrong rules) | 99.8%, 4.5 | 99.0%, 3.4 | 99.8%, 4.3 | **100.0%, 3.4** |
| Decimals (5 wrong rules) | 95.8%, 6.7 | 97.2%, 6.1 | 88.6%, 9.4 | **99.4%, 4.2** |

Key findings:

- **Choosing problems well matters more than adapting.** A well-ordered fixed worksheet gets most of the way: 4.4 problems in subtraction against 10.8 for the hand-written one. Adapting to each student saves about one more problem in subtraction and about two in decimals, and none in fractions, at equal or higher accuracy.
- **Marks hide the reason.** On the 15-problem subtraction worksheet, "smaller from larger", "borrows but forgets to pay back", "can't take, write 0" and "forgets to pay back once" all score exactly 3/15. Across the three topics, 15 single rules share their mark with at least one other rule.
- **It holds up against slips.** At 10% slips, adaptive accuracy stays at 99.6% (subtraction), 100% (fractions) and 98.3% (decimals).
- **It is weak with inconsistent students.** These simulated students apply their rule on only 90%, 70% or 50% of problems and answer correctly otherwise. At 90% Bugspotter is right 98–100% of the time. At 50% it names the right rule only 44% (subtraction), 63% (fractions) and 39% (decimals) of the time. Worse, it is wrong *with at least 95% confidence* in 20%, 35% and 48% of cases, mostly by saying "No misconception found". A real fix needs a model of inconsistency.
- **Choosing 5 problems before "No misconception found".** Bugspotter used to allow that verdict after 3 problems. I raised it to 5 to reduce false all-clears, after looking at results from seed 2026, where 5 was better in four of the six 90% and 70% cases and tied in two. All numbers here come from a fresh seed (2027), so the choice wasn't tuned on them. On seed 2027, 5 is better or tied at 90% consistency in every topic, better for decimals at 70% (wrong and confident drops from 20% to 15%) and for fractions at 50% (41.7% to 35.0%). It is worse for subtraction at 70% (4.6% to 6.2%) and 50% (15.4% to 20.4%) and for fractions at 70% (9.2% to 11.7%), and tied for decimals at 50% (48%). The two rules were run on different random students, so differences of a few points are partly noise.
- **It is honest outside its model.** Students with *three* simultaneous bugs aren't in the library. Of 56 such simulated students whose answers match nothing modelled, Bugspotter named a subset of their real bugs for 45, said "a pattern I don't recognise" for 4, and named something unrelated for 7.

### Checked against real student errors

Magma Math published the handwritten answers students gave to 431 − 163 (correct answer 268): 2,457 solutions, 939 of them wrong. The four most common wrong answers were 332, 278, 594 and 269, in that order. 332 alone was about 22% of the wrong answers; the source gives no share for the other three.

I checked the library against these real student errors published by Magma Math. It explained 1 of the top 4 (332, "smaller from larger"), so I added two rules: "adds instead of subtracting" (594) and "forgets to pay back once" (278). It now explains 3. I didn't invent a rule for 269: it is one more than the correct answer, so it could be a slip. "Forgets to pay back once" reproduces 278 exactly, but Magma Math explains that answer differently, so the rule reproduces the answer without claiming to match their account of it.

**This shows coverage, not accuracy.** I added the rules after seeing the data, so of course they fit it. The limits: one problem, one source, and the source doesn't give the students' grade level.

### What this does **not** show

Simulated students follow a rule the engine already knows. That proves the engine can recover such a rule. It doesn't prove that real students hold these rules at these rates, and the inconsistency results above show the engine is not yet safe with students who switch between a rule and the correct method. VanLehn himself observed "bug migration": a student's bug can change between sessions. The numbers above measure the engine, not classroom impact.

### Plan for a real-world study

1. **Model inconsistent students:** let a rule apply only some of the time, so a student who switches between a bug and the correct method isn't confidently called correct. This is the biggest weakness the evaluation found.
2. *Validity: does it agree with an expert?** About 60 students in grades 4–6 each complete a short adaptive session, then a 3-minute think-aloud interview on two wrong answers with a teacher who hasn't seen Bugspotter's output. Measure agreement (Cohen's κ) between Bugspotter's diagnosis and the teacher's, and how often "unknown" corresponds to a rule the interview revealed. *Success: κ ≥ 0.6. Every "unknown" interview gets logged as a candidate new rule.*
2. **Usefulness: does targeted help work better?** Randomise diagnosed students to (a) the remediation Bugspotter suggests for their specific rule or (b) generic re-teaching of the topic, for the same time. Re-test a week later on new problems that expose the original bug. *Measure: share of students whose bug is gone, and whether it migrated to a different bug.*
3. **Teacher time:** time to diagnose a class of 30 by hand against with Bugspotter. Survey teachers on whether the report changed what they did next.
4. **Student mindset (Detective mode):** a short pre/post questionnaire on how students feel about wrong answers ("a wrong answer tells me something about my thinking"), plus whether Detective players get better at spotting errors in worked examples.

**Risks and how the design responds:**
- *Labelling children.* Reports describe a **rule**, not a child, and always show the evidence. "Unknown" is a first-class answer.
- *Over-trust.* Confidence is shown, the runner-up rule is named when it's close, and the report suggests a confirming problem rather than stopping at a verdict.
- *Library coverage.* A rule nobody has written down can't be named. That's why the most important next feature is learning new rules from "unknown" patterns.

## Challenges

- **Bugs interact.** Real students often carry two bugs at once, and some combinations behave exactly like a single bug. I generated every pair, skipped pairs that make no sense (adding instead of subtracting can't combine with a borrowing bug, and two rules about where the borrowed 1 comes from contradict each other), then removed any that is indistinguishable from an existing rule on a 300-problem pool. That left 40 distinct pairs.
- **Knowing when to stop.** Stopping too early mislabels students with slips, and stopping late wastes their time. I chose 95% after at least 3 problems by hand, then raised the minimum for "No misconception found" to 5 after the seed 2026 results. The fresh seed 2027 run shows the rule works for consistent students and still fails for inconsistent ones: the 5-problem minimum helps in some cases and hurts in others.
- **Drawing the working.** The engine had to record *what the student would physically write* (which digits get crossed out, where the borrowed 1 goes, the "10" a student writes in a single column) to render authentic pencil marks, not just a final number.

## What's next

1. **Model inconsistent students:** let a rule apply only some of the time, so a student who switches between a bug and the correct method isn't confidently called correct. This is the biggest weakness the evaluation found.
2. **Discover new bugs:** cluster "unknown" answer patterns across many students and propose candidate rules for a teacher to name. This is how the library grows beyond the literature.
3. **More topics:** place value, negative numbers, order of operations, and the algebra sign errors that block students later.
4. **A class view:** paste a class's worksheet and see which rules are present, so a teacher can group students by misconception instead of by score.
5. **Languages and offline:** translated explanations, and installation as an offline app for classrooms with unreliable internet.

## References

- Brown, J. S., & Burton, R. R. (1978). Diagnostic models for procedural bugs in basic mathematical skills. *Cognitive Science*, 2(2), 155–192.
- VanLehn, K. (1990). *Mind Bugs: The Origins of Procedural Misconceptions*. MIT Press.
- Resnick, L. B., Nesher, P., Leonard, F., Magone, M., Omanson, S., & Peled, I. (1989). Conceptual bases of arithmetic errors: The case of decimal fractions. *Journal for Research in Mathematics Education*, 20(1), 8–27.
- Steinle, V., & Stacey, K. (1998). The incidence of misconceptions of decimal notation amongst students in grades 5 to 10. *Proceedings of MERGA 21*.
- Ni, Y., & Zhou, Y.-D. (2005). Teaching and learning fraction and rational numbers: The origins and implications of whole number bias. *Educational Psychologist*, 40(1), 27–52.
- Ashlock, R. B. *Error Patterns in Computation*. Pearson (multiple editions).
- Abdelsayed, A. (2025, August 8). What handwritten subtraction solutions reveal about thinking. *Magma Math* (company blog). https://www.magmamath.com/post/what-handwritten-subtraction-solutions-reveal-about-thinking
