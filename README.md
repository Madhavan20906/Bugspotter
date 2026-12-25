# Bugspotter

**Find the consistent wrong rule behind a student's maths mistakes.**

Two students can earn the same mark for completely different reasons. Bugspotter treats each known misconception as a procedure that runs. It works out which rule reproduces a student's exact answers, redraws the working that rule produces, and picks the next problem that best tells the remaining rules apart.

**Live:** https://madhavan20906.github.io/Bugspotter/ · **Write-up:** [WRITEUP.md](WRITEUP.md) · **Evaluation:** [docs/EVAL.md](docs/EVAL.md)

Built for ConstructEd 2026 (Understand and Diagnose).

## What's inside

- **Diagnose:** run a live adaptive session or enter a finished worksheet. You get a report with the most likely rule, the student's working redrawn, an evidence table, why the rule makes sense to the student, how to fix it, a self-check, and a problem that would confirm the diagnosis.
- **Detective:** for students. Find a pretend student's hidden rule, then prove it by predicting their next three answers.
- **Bug library:** 64 executable wrong rules: 53 for multi-digit subtraction (13 single bugs and 40 two-bug combinations), 6 for fraction addition and multiplication, and 5 for decimal comparison. The correct procedure for each topic is modelled too. Most come from Brown & Burton (1978), VanLehn (1990), Resnick et al. (1989), Steinle & Stacey (1998) and Ni & Zhou (2005). Two were added after checking real student errors published by Magma Math (2025).
- **Evidence:** accuracy and problems needed on simulated students, compared across a hand-written worksheet, an optimised fixed worksheet, random problems and adaptive choice. It also covers students who use their rule only sometimes, false alarms, a check against real student errors published by Magma Math, and where it falls short.

## Run it

No build step and no dependencies. Serve the folder with any static server:

```sh
python -m http.server 8000   # then open http://localhost:8000
npm test                     # engine tests (Node 20+)
npm run eval                 # regenerates docs/eval.json and docs/EVAL.md (about 6 minutes)
```

## How it works

```
js/engine/core.js          Bayesian diagnosis, slips, sometimes-used rules, "unknown pattern", information-gain problem choice
js/engine/subtraction.js   column machine; each bug is a set of overrides, so it also yields a pencil-mark trace
js/engine/fractions.js     fraction rules, answers compared by value
js/engine/decimals.js      decimal comparison rules
js/ui/*                    pages: diagnose, report, detective, library, evidence
scripts/eval.mjs           simulated-student evaluation
```

Everything runs in the browser. No student data leaves the page.

## Earlier work

Executable bugs come from Brown & Burton's BUGGY (1978) and Burton's DEBUGGY (1982). [WRITEUP.md](WRITEUP.md) says what Bugspotter adds.

## AI use

Built with Claude Code as a coding assistant. The product itself uses no language model. Diagnosis is transparent inference over hand-written rules.

## Licence

MIT
