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

1. **Every misconception is executable code.** "Smaller from larger" is a variant of the column-subtraction procedure. "Adds tops and bottoms" is a function. The library holds **58 rules** across three topics: 12 single subtraction rules plus 33 two-bug combinations, 7 fraction rules and 6 decimal rules, each counting the correct procedure. Each comes from the research literature above.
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
- **Tests:** `npm test` runs 9 test groups: every bug reproduces its textbook answer, correct subtraction matches arithmetic across 300 problems, adaptive diagnosis recovers **every** one of the 58 rules with no slips, random answers are reported as "unknown", and a single slip doesn't turn a correct student into a buggy one.

**AI disclosure:** I built Bugspotter with Claude Code (Anthropic's coding agent) as a pair programmer for the engine, interface, tests and evaluation harness. The product itself uses no language model: diagnosis is transparent Bayesian inference over hand-written rules, so it is free to run, works offline, and its reasoning can be inspected line by line.

## Evaluation: what I measured, and what I haven't yet

### What I measured (simulated students)

`npm run eval` runs every rule as a simulated student: 20 students per rule per slip rate, at 0%, 5% and 10% slips. It compares three ways of choosing problems with the **same** inference: a fixed worksheet, random problems, and Bugspotter's adaptive choice. A session stops when one rule reaches 95% probability (after at least 3 problems) or at 15 problems.

| Topic | Fixed worksheet | Random problems | **Adaptive (Bugspotter)** |
|---|---|---|---|
| Subtraction (45 rules) | 96.0% correct, 10.4 problems | 77.2%, 10.0 | **99.9%, 3.2 problems** |
| Fractions (7 rules) | 99.3%, 4.5 | 99.8%, 4.2 | **99.8%, 3.3** |
| Decimals (6 rules) | 96.1%, 6.6 | 91.4%, 9.7 | **99.2%, 4.0** |

Key findings:

- **Adaptive choice needs about a third as many problems** as a fixed worksheet in subtraction (3.2 against 10.4), at higher accuracy. That turns diagnosis from a worksheet into a two-minute conversation.
- **Marks hide the reason.** On the 15-problem subtraction worksheet, "smaller from larger", "borrows but forgets to pay back" and "can't take, write 0" all score exactly 3/15. Across the three topics, 14 single rules share their mark with at least one other rule.
- **It holds up against slips.** At 10% slips, adaptive accuracy stays at 99.7% (subtraction), 100% (fractions) and 98.3% (decimals). Decimals are hardest because each answer is a three-way choice, so a slip can look like a rule.
- **It is honest outside its model.** Students with *three* simultaneous bugs aren't in the library. Of 44 such simulated students whose answers match nothing modelled, Bugspotter named a subset of their real bugs for 33, said "a pattern I don't recognise" for 6, and named something unrelated for 5. Those 5 (11%) are the known failure mode, and they're reported on the Evidence page rather than hidden.

### What this does **not** show

Simulated students follow their rule perfectly apart from slips. That proves the engine can recover a rule it knows. It doesn't prove that real students hold these rules at these rates, or that real students apply one rule consistently. VanLehn himself observed "bug migration": a student's bug can change between sessions. The numbers above measure the engine, not classroom impact.

### Plan for a real-world study

1. **Validity: does it agree with an expert?** About 60 students in grades 4–6 each complete a short adaptive session, then a 3-minute think-aloud interview on two wrong answers with a teacher who hasn't seen Bugspotter's output. Measure agreement (Cohen's κ) between Bugspotter's diagnosis and the teacher's, and how often "unknown" corresponds to a rule the interview revealed. *Success: κ ≥ 0.6. Every "unknown" interview gets logged as a candidate new rule.*
2. **Usefulness: does targeted help work better?** Randomise diagnosed students to (a) the remediation Bugspotter suggests for their specific rule or (b) generic re-teaching of the topic, for the same time. Re-test a week later on new problems that expose the original bug. *Measure: share of students whose bug is gone, and whether it migrated to a different bug.*
3. **Teacher time:** time to diagnose a class of 30 by hand against with Bugspotter. Survey teachers on whether the report changed what they did next.
4. **Student mindset (Detective mode):** a short pre/post questionnaire on how students feel about wrong answers ("a wrong answer tells me something about my thinking"), plus whether Detective players get better at spotting errors in worked examples.

**Risks and how the design responds:**
- *Labelling children.* Reports describe a **rule**, not a child, and always show the evidence. "Unknown" is a first-class answer.
- *Over-trust.* Confidence is shown, the runner-up rule is named when it's close, and the report suggests a confirming problem rather than stopping at a verdict.
- *Library coverage.* A rule nobody has written down can't be named. That's why the most important next feature is learning new rules from "unknown" patterns.

## Challenges

- **Bugs interact.** Real students often carry two bugs at once, and some combinations behave exactly like a single bug. I generated every pair, then removed any that is indistinguishable from an existing rule on a 300-problem pool, which left 33 distinct pairs.
- **Knowing when to stop.** Stopping too early mislabels students with slips, and stopping late wastes their time. The 95% threshold with a minimum of 3 problems came from the evaluation: decimals needed slightly more evidence because each answer carries less information.
- **Drawing the working.** The engine had to record *what the student would physically write* (which digits get crossed out, where the borrowed 1 goes, the "10" a student writes in a single column) to render authentic pencil marks, not just a final number.

## What's next

1. **Discover new bugs:** cluster "unknown" answer patterns across many students and propose candidate rules for a teacher to name. This is how the library grows beyond the literature.
2. **More topics:** place value, negative numbers, order of operations, and the algebra sign errors that block students later.
3. **A class view:** paste a class's worksheet and see which rules are present, so a teacher can group students by misconception instead of by score.
4. **Languages and offline:** translated explanations, and installation as an offline app for classrooms with unreliable internet.

## References

- Brown, J. S., & Burton, R. R. (1978). Diagnostic models for procedural bugs in basic mathematical skills. *Cognitive Science*, 2(2), 155–192.
- VanLehn, K. (1990). *Mind Bugs: The Origins of Procedural Misconceptions*. MIT Press.
- Resnick, L. B., Nesher, P., Leonard, F., Magone, M., Omanson, S., & Peled, I. (1989). Conceptual bases of arithmetic errors: The case of decimal fractions. *Journal for Research in Mathematics Education*, 20(1), 8–27.
- Steinle, V., & Stacey, K. (1998). The incidence of misconceptions of decimal notation amongst students in grades 5 to 10. *Proceedings of MERGA 21*.
- Ni, Y., & Zhou, Y.-D. (2005). Teaching and learning fraction and rational numbers: The origins and implications of whole number bias. *Educational Psychologist*, 40(1), 27–52.
- Ashlock, R. B. *Error Patterns in Computation*. Pearson (multiple editions).
