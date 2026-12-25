# Bugspotter: find the rule behind the wrong answers

**Try it:** https://madhavan20906.github.io/Bugspotter/ · **Code:** https://github.com/Madhavan20906/Bugspotter (MIT) · **Demo video:** https://youtu.be/nWYb2MHe0IY
**Track:** App/Software Development · **Theme:** Understand and Diagnose

## The problem: a mark tells you how many, not why

Meera and Tom both score 3 out of 6 in subtraction. The gradebook treats them the same, so they get the same help: more practice.

Their answers tell a different story. For 83 − 44, Meera writes **41**. In every column she takes the smaller digit from the larger. Tom writes **49**. He borrows ten but never pays it back. These are different misunderstandings and need different fixes. More practice only makes each of them faster at the wrong rule.

This is well documented. Brown and Burton (1978) showed that many subtraction errors are systematic: the child faithfully runs a procedure that is wrong in one specific way. Similar patterns appear in decimals ("0.45 is bigger than 0.6 because 45 is bigger than 6") and in fractions (1/2 + 1/3 = 2/5).

ConstructEd's brief names the same gap: tools measure accuracy, not understanding. A wrong answer holds information about how the student thinks, and a mark throws it away. A good teacher can find the rule by studying a worksheet. A teacher with 35 students rarely has the time. Bugspotter is for maths teachers and tutors in grades 3–8, and for the students themselves.

## The solution: misconceptions you can run

**Every misconception is a small program.** The library has 64 wrong rules across subtraction, fractions and decimals. Bugspotter runs all of them on the problems a student answered and finds the one that reproduces the student's exact answers.

**Diagnose, for teachers.** Run a live session, or type in a worksheet the class has already done, with your own problems.

- Each next problem is chosen to separate the rules that are still possible.
- The report names the rule and redraws the student's pencil working, with the wrong column highlighted.
- It explains why the rule makes sense to the student, suggests a fix, and gives one problem that would confirm the diagnosis.
- If nothing fits, it says "These answers don't match any rule I know". If the problems were too easy to tell, it says "Not enough evidence yet" and suggests what to ask next.

**Detective, for students.** A pretend student has a hidden wrong rule. You ask questions, form a theory, then prove it by **predicting their next three answers**. A wrong answer becomes something to investigate, not something to be ashamed of.

Everything runs in the browser, with no account, and no student answers leave the page.

## What is new, and what isn't

Bugspotter builds on earlier work:

- **BUGGY** (Brown & Burton, 1978) introduced executable bugs and a game where students and student teachers worked out a simulated student's bug. **DEBUGGY** (Burton, 1982) diagnosed subtraction bugs automatically.
- **Feldman et al. (2018)** generated buggy procedures automatically from student work.
- **Eedi** links each wrong option in a multiple-choice question to a misconception.

What Bugspotter adds is the combination, free and in a browser:

- Students write their own answers, with no multiple-choice options to hint at the mistake.
- The report shows the *working* the rule produces, not only a label.
- It handles slips, students who use a rule only sometimes, and rules it doesn't know.
- One engine covers three topics, and students get a mode of their own.

## How I built it

The engine is plain JavaScript with no dependencies. Subtraction is simulated column by column, so each bug produces its own pencil marks as well as its answer. Bayesian inference scores every rule, and the next problem is the one expected to remove the most uncertainty. 22 automated tests cover the engine and the report.

**AI disclosure:** I built this with Claude Code as a coding assistant for the engine, interface, tests, evaluation and drafting. The demo video's narration uses a text-to-speech voice. The product itself uses no language model. Its reasoning is open to inspection.

## Evaluation

I have not tested this with real students. These results come from simulated students, 20 per rule at each slip rate (0%, 5% and 10%).

| Topic | Best fixed worksheet I could build | **Bugspotter** |
|---|---|---|
| Subtraction | 99.9% right, 4.5 problems | **99.8%, 3.3 problems** |
| Fractions | 99.3%, 4.0 | **99.8%, 4.0** |
| Decimals | 96.9%, 7.9 | **99.7%, 5.3** |

Adapting to the student saves problems in subtraction and decimals. In fractions it makes no real difference.

**The evaluation found a serious flaw, and I improved the engine.** My first engine assumed a student always follows their rule. When simulated students used it only half the time, the engine often declared "No misconception found", with confidence. I added a model of sometimes-used rules, chose its settings on one batch of students, and tested on a fresh batch:

| Rule used half the time | Right, before | **Right, now** | Confidently wrong, before | **Confidently wrong, now** |
|---|---|---|---|---|
| Subtraction | 49% | **99%** | 19% | **1%** |
| Fractions | 58% | **95%** | 39% | **5%** |
| Decimals | 37% | **83%** | 52% | **12%** |

The cost is that a student with *no* misconception now needs 8 to 10 problems before Bugspotter says so.

**A check against real errors.** Magma Math (2025) published the most common wrong answers to 431 − 163, from 2,457 student solutions. My library explained one of the top four, so I added two rules and it now explains three. I added them after seeing the data, so this shows coverage, not accuracy. The limits: one problem, one source, and the source doesn't give the students' grade level.

**Known limits**

- A student who guesses on decimals gets a wrong rule at 95% confidence or more in 65% of simulated sessions, because there are only three possible answers. In subtraction and fractions it was 0%.
- It can only name rules in its library.
- Simulated students show that the engine finds rules it knows. They don't show how often real students hold them.

Full results: [docs/EVAL.md](docs/EVAL.md).

## Plan for a real study

1. **Is it right?** About 60 students in grades 4–6 complete a session, then talk a teacher through two wrong answers. The teacher doesn't see Bugspotter's diagnosis. *Success: agreement of Cohen's κ ≥ 0.6.*
2. **Does it help?** Randomly give diagnosed students either the fix for their specific rule or general re-teaching, for the same amount of time. Re-test a week later. *Measure: how many no longer show the bug.*
3. **Does it save time?** Compare how long teachers take to diagnose a class of 30 with and without it.

**Main risk: labelling children.** Reports describe a rule, not a child. They always show the evidence, and they suggest a confirming problem before anyone acts on the result.

## What's next

Detect guessing on decimals. Add a class view that groups students by misconception instead of by mark. Collect unknown patterns so teachers can name new rules.

## References

- Brown, J. S., & Burton, R. R. (1978). Diagnostic models for procedural bugs in basic mathematical skills. *Cognitive Science*, 2(2), 155–192.
- Burton, R. R. (1982). Diagnosing bugs in a simple procedural skill. In D. Sleeman & J. S. Brown (Eds.), *Intelligent Tutoring Systems*. Academic Press.
- Feldman, M. Q., et al. (2018). Automatic diagnosis of students' misconceptions in K-8 mathematics. *CHI 2018*.
- VanLehn, K. (1990). *Mind Bugs: The Origins of Procedural Misconceptions*. MIT Press.
- Resnick, L. B., et al. (1989). Conceptual bases of arithmetic errors: The case of decimal fractions. *Journal for Research in Mathematics Education*, 20(1), 8–27.
- Steinle, V., & Stacey, K. (1998). The incidence of misconceptions of decimal notation amongst students in grades 5 to 10. *Proceedings of MERGA 21*.
- Ni, Y., & Zhou, Y.-D. (2005). Teaching and learning fraction and rational numbers: The origins and implications of whole number bias. *Educational Psychologist*, 40(1), 27–52.
- Abdelsayed, A. (2025). [What handwritten subtraction solutions reveal about thinking](https://www.magmamath.com/post/what-handwritten-subtraction-solutions-reveal-about-thinking). Magma Math.
