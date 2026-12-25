<div align="center">

# ✓ Bugspotter

### Same mark. Different reasons.

**Bugspotter finds the consistent wrong rule behind a student's maths mistakes.**

[**▶ Try it live**](https://madhavan20906.github.io/Bugspotter/) · [Demo video (3:37)](https://youtu.be/nWYb2MHe0IY) · [Write-up](WRITEUP.md) · [Full evaluation](docs/EVAL.md)

*No sign-up, no install. Student answers never leave the browser.*
<br>Built for ConstructEd 2026 · Understand and Diagnose

<a href="https://madhavan20906.github.io/Bugspotter/"><img src="docs/images/home.png" width="860" alt="Meera and Tom both score 3 out of 6. Bugspotter names a different wrong rule for each and redraws their working."></a>

</div>

## The problem

Meera and Tom both score **3 out of 6**. The gradebook says they need the same help. Now look at one answer:

| | 83 − 44 | What they are really doing | What would help |
|---|---|---|---|
| **Meera** | 41 | Takes the smaller digit from the larger in every column | Check by adding: 41 + 44 is not 83 |
| **Tom** | 49 | Borrows ten, but never pays it back | Ask "where did the extra ten come from?" |

Neither is careless. Each is following a rule perfectly, and the rule is wrong. More practice makes them faster at it.

This is common. When Brown and Burton (1978) analysed tests from 1,325 students in grades 4 to 6, **nearly 40% made consistent, rule-like errors**. In Steinle and Stacey's decimals study (1998), 32% of the 294 Grade 5 students tested followed "longer is larger".

**A mark tells you how many. Bugspotter tells you why.**

## See it work

The simulated student below borrows past zeros. Bugspotter doesn't know that. It chooses each problem to split the rules that are still possible, and has the answer after three.

<p align="center"><img src="docs/images/session.gif" width="760" alt="A live session. After one answer two rules are tied at 46 percent. After three, Borrows past the zero is above 99 percent."></p>

### Try it in 60 seconds

1. **[Open the home page](https://madhavan20906.github.io/Bugspotter/)** and press **Find each student's rule**.
2. **[Run a live diagnosis](https://madhavan20906.github.io/Bugspotter/#/diagnose?as=borrow-skip-zero)** and press **Answer as the simulated student** three times.
3. **[Open a sample class](https://madhavan20906.github.io/Bugspotter/#/class?sample)** and switch from **Group by mark** to **Group by rule**.
4. **[Play Detective](https://madhavan20906.github.io/Bugspotter/#/detective?as=borrow-skip-zero)**. Ask `83-44`, then `302-47`, and work out the rule yourself.

### For judges

| Criterion | Where to look |
|---|---|
| **Short on time?** | The [3-minute demo video](https://youtu.be/nWYb2MHe0IY) shows the diagnosis, Detective and the evaluation. The [Class page](https://madhavan20906.github.io/Bugspotter/#/class?sample) was added after it was recorded |
| **Problem clarity** | [The problem](#the-problem): two students, same mark, different wrong rules |
| **Creativity** | [How it works](#how-it-works): every misconception is a program that runs, and the next problem is chosen to split the rules still in play. See also [what's new here, and what isn't](#whats-new-here-and-what-isnt) |
| **Prototype quality** | The [live site](https://madhavan20906.github.io/Bugspotter/) for one student, a whole class, or students themselves, with 28 passing tests, no build step, and a layout that works on phones |
| **Evaluation and planning** | [Does it work?](#does-it-work): simulated students, a flaw found, improved and retested on fresh data, a check against real student errors, and the limits. The [study plan](WRITEUP.md#plan-for-a-real-study) is in the write-up |

## What you get

### For teachers: a diagnosis with its evidence

Run a live session, or type in a worksheet the student has already finished: your own problems with their answers, in any of the three topics. Mixed numbers like `1 1/2` are fine as answers.

<p align="center"><img src="docs/images/report.png" width="760" alt="A diagnosis report with the rule, the student's working beside the correct working, an evidence table and what to do next."></p>

- **The rule**, in plain words, with a confidence level
- **The student's working, redrawn** beside the correct working, with the wrong column highlighted
- **The evidence:** what the student wrote against what the rule predicts
- **Why it makes sense to the student**, so the conversation starts from their thinking
- **What to do next:** a fix, a self-check, and one problem that would confirm the diagnosis

During a live session the student doesn't see the engine's guesses. They can say "I don't know" or undo a typing mistake, and the teacher opens the report at the end.

It also knows when not to answer:

| Situation | What it says |
|---|---|
| The problems were too easy to tell | "Not enough evidence yet", plus the best problem to ask next |
| Nothing in the library fits | "These answers don't match any rule I know" |
| The student switches between methods | "Used only some of the time", with a count |
| Two rules are close | "Not certain yet", plus a problem that separates them |

<p align="center"><img src="docs/images/worksheet.png" width="760" alt="A teacher's own worksheet: five typed subtraction problems with the student's answers."></p>

### For a whole class: groups by reason

Paste the class's answers from a spreadsheet. Bugspotter diagnoses every student and regroups them by the rule they follow. In the sample class, **ten students score 3 out of 15, and they follow three different wrong rules**.

<p align="center"><img src="docs/images/class.png" width="760" alt="The sample class grouped by rule. Five students take the smaller digit from the larger, and three borrow but never pay back. Each group has its own working and teaching step."></p>

- Each group gets its own teaching step and a problem to check it worked
- Select a student to open their full report
- Print the groups, or print a ten-problem worksheet to hand out
- Answers it can't read are listed, never guessed at

### For students: Detective

A pretend student has a hidden wrong rule. Ask questions, form a theory, then prove it by **predicting their next three answers**. If you can run someone's rule in your head, you understand it. Mistakes become something to investigate, not something to hide.

<p align="center"><img src="docs/images/detective.png" width="760" alt="Detective mode. A notebook of three answers, and a note that only one wrong rule still fits."></p>

## How it works

**Every misconception is a program that runs.** "Smaller from larger" isn't a label in a database. It is a version of column subtraction with one step changed, so it produces an exact answer, and pencil marks, for any problem.

```mermaid
flowchart LR
    A[Student answers<br>a problem] --> B[All wrong rules for<br>the topic answer it too]
    B --> C[Bayesian update:<br>which rule fits best?]
    C --> D{Sure enough?}
    D -- No --> E[Pick the problem that<br>best splits what is left]
    E --> A
    D -- Yes --> F[Report: rule, working,<br>evidence, next step]
```

1. **Predict.** Each rule answers every problem the student has seen.
2. **Score.** A rule gains probability when it reproduces the student's exact answer. The model allows for careless slips (8%), rules used only some of the time, and patterns it doesn't know.
3. **Choose.** The next problem is the one expected to remove the most uncertainty. `96 − 53` tells you almost nothing, because nearly every rule gets it right. `2101 − 503` splits the field.
4. **Stop.** It names a wrong rule at 95% probability after at least 3 problems. "No misconception found" needs at least 5. A session never runs past 15.

There is no language model in the product. Every diagnosis can be traced to rules you can read.

<details>
<summary><b>The maths</b></summary>
<br>

For a rule $h$ and answers $a_1 \dots a_n$, with slip rate $\varepsilon = 0.08$ and a small probability $w$ for any particular wrong answer:

$$P(h \mid a) \propto P(h) \prod_i \begin{cases} 1-\varepsilon & \text{if } h \text{ predicts } a_i \\ \varepsilon\, w & \text{otherwise} \end{cases}$$

Each single rule also has a "sometimes" version. Where the rule and the correct method disagree, the student uses the rule with probability $c$ and the correct method with probability $1-c$, for $c \in \{0.35, 0.65\}$. That version gets 10% of the rule's prior.

The next problem $q$ minimises the expected entropy of the posterior, where $g$ ranges over the groups of rules that would give the same answer:

$$q^* = \arg\min_q \sum_{g} P(g)\, H(h \mid g)$$

Code: [`js/engine/core.js`](js/engine/core.js)

</details>

## The library: 64 wrong rules

| Topic | Wrong rules |
|---|---|
| Multi-digit subtraction | 53 (13 single rules and 40 two-rule combinations) |
| Adding and multiplying fractions | 6 |
| Comparing decimals | 5 |

<details>
<summary><b>See all 24 single rules, with an example of each</b></summary>
<br>

**Subtraction**

| Rule | Problem | Student writes | Correct |
|---|---|---|---|
| Smaller from larger | 83 − 44 | 41 | 39 |
| Borrows but forgets to pay back | 83 − 44 | 49 | 39 |
| Borrows past the zero | 102 − 39 | 33 | 63 |
| Borrow stops at the zero | 102 − 39 | 163 | 63 |
| Zero becomes ten | 102 − 39 | 73 | 63 |
| 0 − N = N | 50 − 23 | 33 | 27 |
| 0 − N = 0 | 50 − 23 | 30 | 27 |
| N − 0 = 0 | 885 − 205 | 600 | 680 |
| Can't take, write 0 | 83 − 44 | 40 | 39 |
| Stops when the bottom number runs out | 647 − 45 | 2 | 602 |
| Always borrows from the far left | 562 − 3 | 469 | 559 |
| Adds instead of subtracting | 647 − 45 | 692 | 602 |
| Forgets to pay back once | 431 − 163 | 278 | 268 |

**Fractions**

| Rule | Problem | Student's answer (simplified) | Correct |
|---|---|---|---|
| Adds tops and adds bottoms | 1/2 + 1/3 | 2/5 | 5/6 |
| Adds tops, keeps the larger bottom | 1/2 + 1/3 | 2/3 | 5/6 |
| Adds tops, multiplies bottoms | 1/2 + 1/3 | 1/3 | 5/6 |
| Common bottom, unchanged tops | 1/2 + 1/3 | 1/3 | 5/6 |
| Common bottom before multiplying | 1/2 × 1/3 | 1 | 1/6 |
| Cross-multiplies | 1/2 × 1/3 | 3/2 | 1/6 |

Two of these agree on 1/2 + 1/3. That is why choosing the next problem matters.

**Decimals: which is larger?**

| Rule | Problem | Student picks | Correct |
|---|---|---|---|
| Longer is larger | 0.45 or 0.6 | 0.45 | 0.6 |
| Shorter is larger | 0.453 or 0.45 | 0.45 | 0.453 |
| Reciprocal thinking | 0.3 or 0.4 | 0.3 | 0.4 |
| Zero makes it small | 0.45 or 0.6 | 0.45 | 0.6 |
| Money thinking | 0.453 or 0.45 | "they're equal" | 0.453 |

</details>

## Does it work?

> **These are simulated students. Bugspotter has not been tested in a classroom yet.** The results show that the engine finds rules it knows. They don't show how common those rules are in real students.

Each rule was given to 20 simulated students at each of three slip rates (0%, 5% and 10%). To keep the comparison fair, I built the best fixed worksheet I could and used the same inference for both.

| Topic | Best fixed worksheet | **Bugspotter** |
|---|---|---|
| Subtraction | 99.9% right in 4.5 problems | **99.8% in 3.3** |
| Fractions | 99.3% in 4.0 | **99.8% in 4.0** |
| Decimals | 96.9% in 7.9 | **99.7% in 5.3** |

Choosing problems for each student helps in subtraction and decimals. In fractions it makes no real difference.

### The flaw I found, and how I improved it

My first engine assumed students always follow their rule. When simulated students used theirs only **half the time**, it often announced "No misconception found", with confidence. So I taught it about rules used only sometimes, tuned that on one batch of students, and tested on a fresh one:

| Rule used half the time | Right, before | **Right, now** | Confidently wrong, before | **Confidently wrong, now** |
|---|---|---|---|---|
| Subtraction | 49% | **99%** | 19% | **1%** |
| Fractions | 58% | **95%** | 39% | **5%** |
| Decimals | 37% | **83%** | 52% | **12%** |

### Checked against real mistakes

Magma Math published the most common wrong answers to 431 − 163, from 2,457 student solutions. My library explained one of the top four. I added two rules, and it now explains three. I added them *after* seeing the data, so this shows coverage, not accuracy. The limits: one problem, one source, and no grade level given.

### A whole class on one worksheet

I also simulated 100 classes of 30 for each topic. Everyone answered the same ten-problem worksheet, with 5% slips.

| Topic | Rule holders put in the right group | Students with no wrong rule put in a rule's group |
|---|---|---|
| Subtraction | **100.0%** | 0.1% |
| Fractions | **100.0%** | 0.0% |
| Decimals | **95.2%** | 0.9% |

These students follow single rules the library knows, so real classes will be harder. Details: [docs/EVAL_CLASS.md](docs/EVAL_CLASS.md).

### Where it falls short

- **Guessing on decimals.** A student who guesses gets a wrong rule at 95% confidence or more in 65% of simulated sessions, because there are only three possible answers. In subtraction and fractions it was 0%.
- **Careless students.** Someone who knows the method but slips on 20% of answers is told "these answers don't match any rule I know" in 35% of simulated subtraction sessions. It rarely invents a rule for them, but it can't clear them either.
- **Clearing a student takes longer.** Someone with no misconception needs about 8 to 10 problems.
- **Three wrong rules at once** aren't modelled. It usually names some of them.
- **It only knows its library.** New misconceptions can be flagged, not named.

Apart from the class table, every simulated-student number here comes from [docs/EVAL.md](docs/EVAL.md). You can regenerate them with `npm run eval` and `npm run eval:class`.

## What's new here, and what isn't

The core idea is nearly fifty years old, and it deserves credit. **BUGGY** (Brown & Burton, 1978) modelled bugs as procedures and turned diagnosing them into a game. **DEBUGGY** (Burton) diagnosed subtraction automatically. **Feldman et al. (2018)** generated buggy procedures from student work. **Eedi** links multiple-choice options to misconceptions. **MalruleLib** (Chen, Liu & Sonkar, 2026) turned 101 documented wrong rules into programs for training and testing AI models.

Bugspotter combines these things in one free web page:

- Students write their own answers, with no options to hint at the mistake
- The report redraws the *working*, not only the label
- It handles slips, rules used only sometimes, and rules it doesn't know
- It chooses each next problem to separate the rules still possible
- One engine covers three topics, for one student, a whole class, or students themselves

## Privacy and accessibility

- **Private by design.** No account, server, cookies or analytics. Answers stay in the browser tab and are gone when it closes. The page does load its fonts from Google Fonts.
- **Describes rules, not children.** Reports name what the student *did* and always show the evidence.
- **Usable by more people.** Atkinson Hyperlegible type, full keyboard use, visible focus, screen-reader labels, reduced-motion support, and a layout that works on phones.

## Run it yourself

There are no dependencies and no build step.

```sh
git clone https://github.com/Madhavan20906/Bugspotter.git
cd Bugspotter
python3 -m http.server 8000    # open http://localhost:8000
```

With Node 20 or newer:

```sh
npm test        # 28 tests, about a second
npm run eval    # rebuilds docs/eval.json and docs/EVAL.md, about 15 minutes
npm run eval:class   # rebuilds docs/eval_class.json and docs/EVAL_CLASS.md, a few seconds
```

The tests check that every rule reproduces its known answers, that all 64 wrong rules can be recovered, that one slip doesn't turn a correct student into a "buggy" one, and that the report never gives an all-clear without evidence.

## Project map

```
index.html                 page shell
css/app.css                the exercise-book look
js/app.js                  routing and the home page
js/engine/core.js          diagnosis, stopping rule, choosing the next problem
js/engine/subtraction.js   column subtraction machine, its rules and pencil marks
js/engine/fractions.js     fraction rules
js/engine/decimals.js      decimal rules
js/engine/domains.js       puts the three topics together
js/engine/worksheet.js     reads a teacher's own worksheet
js/engine/classroom.js     reads a class table and groups students by rule
js/ui/                     diagnose, class, report, detective, library, evidence
scripts/eval.mjs           the simulated-student evaluation
scripts/eval-class.mjs     the simulated-class evaluation
tests/                     28 tests
docs/EVAL.md, eval.json    evaluation results
docs/EVAL_CLASS.md, eval_class.json   class evaluation results
docs/VIDEO_SCRIPT.md       demo video script
docs/SESSION_GUIDE.md      how to run one real session, with consent
WRITEUP.md                 the hackathon write-up
```

### Add a misconception

A new rule is one entry. This is a real one from [`fractions.js`](js/engine/fractions.js), with its text shortened:

```js
H('add-across', 'Adds tops and adds bottoms',
  on('+', ({ a, b, c, d }) => F(a + c, b + d)),   // the wrong rule, as code
  'For a/b + c/d writes (a + c)/(b + d).',        // what it does
  'A fraction looks like two whole numbers…',     // why it makes sense to the student
  'Estimate first: 1/2 + 1/3 should be more than 1/2…')   // how to help
```

Diagnosis, problem choice, Detective and the library page pick it up automatically. Add its worked step to `js/ui/render.js` so the report can draw it.

## What's next

1. **Test with real students.** The [write-up](WRITEUP.md#plan-for-a-real-study) has the plan: compare its diagnoses with a teacher's, then check whether targeted help works better than re-teaching. The [session guide](docs/SESSION_GUIDE.md) explains how to try it carefully with one student first.
2. **Detect guessing** on decimals.
3. **Collect unknown patterns** so teachers can name new rules.

## References

- Brown & Burton (1978). Diagnostic models for procedural bugs in basic mathematical skills. *Cognitive Science*, 2(2).
- Burton (1982). Diagnosing bugs in a simple procedural skill. In *Intelligent Tutoring Systems*. Academic Press.
- Chen, Liu & Sonkar (2026). MalruleLib: Large-scale executable misconception reasoning with step traces for modeling student thinking in mathematics. [arXiv:2601.03217](https://arxiv.org/abs/2601.03217).
- Steinle & Stacey (1998). The incidence of misconceptions of decimal notation amongst students in grades 5 to 10. *MERGA 21*.
- VanLehn (1990). *Mind Bugs: The Origins of Procedural Misconceptions*. MIT Press.
- Feldman et al. (2018). Automatic diagnosis of students' misconceptions in K-8 mathematics. *CHI 2018*.

The decimal, fraction and real-student sources are in the [write-up](WRITEUP.md#references).

## AI use

I built Bugspotter with Claude Code as a coding assistant for the engine, interface, tests, evaluation and drafting. The demo video's narration uses a text-to-speech voice. The product itself uses no language model.

## Licence

[MIT](LICENSE)
