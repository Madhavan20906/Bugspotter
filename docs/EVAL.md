# Evaluation

Generated 2026-12-24 by `npm run eval` (seed 2027, 20 simulated students per rule per slip rate; slip rates 0, 0.05, 0.1). A session names a rule when it reaches 0.95 posterior after at least 3 problems, says “No misconception found” only after at least 5 problems, and otherwise stops after 15 problems. The app uses the same rule.

The 5-problem minimum for “No misconception found” was chosen to reduce false all-clears for inconsistent students, after looking at seed 2026 results. To avoid tuning on the numbers being reported, every number here comes from a fresh run on seed 2027.

These are **simulated** students: each one follows a known rule, apart from random slips (or, in the inconsistency section, applies it only some of the time). This measures whether the engine can recover a rule it already knows. It does not measure how often real students hold these rules. That needs a classroom study (see the write-up's evaluation plan).

Strategies: **fixed** is the topic's hand-written worksheet. **Optimised fixed** is a worksheet ordered greedily by information gain, the same for every student. **Random** draws from the problem pool. **Adaptive** picks each next problem from the student's answers so far.

## Multi-digit subtraction

53 wrong rules (13 single bugs and 40 two-bug combinations), plus the correct procedure.

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| Fixed worksheet | 91.6% | 10.8 | 38.7% | 64.1% |
| Optimised fixed worksheet | 99.6% | 4.4 | 98.0% | 99.8% |
| Random problems | 74.4% | 10.8 | 49.8% | 68.5% |
| Adaptive | 99.8% | 3.3 | 99.4% | 99.9% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 99.8%, 0.1: 99.6%.

Optimised fixed worksheet order: 2101 − 503; 1095 − 207; 3005 − 68; 716 − 598; 7100 − 5704; 2027 − 740; 117 − 58; 4004 − 3495; 16 − 4; 5051 − 956; 9007 − 6880; 102 − 39; 344 − 68; 1031 − 160; 6615 − 228.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Correct procedure | 100.0% | 6.2 |
| Smaller from larger | 100.0% | 3.0 |
| Borrows but forgets to pay back | 100.0% | 3.0 |
| Borrows past the zero | 100.0% | 3.0 |
| Borrow stops at the zero | 100.0% | 3.0 |
| Zero becomes ten | 100.0% | 3.0 |
| 0 − N = N | 100.0% | 3.1 |
| 0 − N = 0 | 100.0% | 3.1 |
| N − 0 = 0 | 100.0% | 3.0 |
| Can’t take, write 0 | 100.0% | 3.0 |
| Stops when the bottom number runs out | 100.0% | 3.1 |
| Always borrows from the far left | 100.0% | 3.0 |
| Adds instead of subtracting | 100.0% | 3.0 |
| Forgets to pay back once | 100.0% | 3.2 |
| Any two-bug combination | 99.8% | 3.3 |

Inconsistent students (adaptive, single wrong rules applied only some of the time, otherwise correct). The comparison is paired: each session is run once and scored under both stopping rules, so both rules see the same students and the same answers:

| Applies rule | Stopping rule | Right | Wrong | Unknown | Wrong at ≥95% confidence | of which “No misconception found” | Mean problems |
|---|---|---|---|---|---|---|---|
| 90% | earlier rule: 3 before “No misconception found” | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 3.4 |
| 90% | app rule: 5 before “No misconception found” | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 3.4 |
| 70% | earlier rule: 3 before “No misconception found” | 85.8% | 4.6% | 9.6% | 3.5% | 4.6% | 5.0 |
| 70% | app rule: 5 before “No misconception found” | 85.8% | 4.6% | 9.6% | 3.5% | 4.6% | 5.0 |
| 50% | earlier rule: 3 before “No misconception found” | 48.5% | 19.6% | 31.9% | 16.2% | 19.6% | 7.0 |
| 50% | app rule: 5 before “No misconception found” | 48.5% | 19.6% | 31.9% | 16.2% | 19.6% | 7.0 |

Indistinguishable on the fixed worksheet: borrow-no-decrement-once = borrow-skip-zero+borrow-no-decrement-once; borrow-no-decrement-once = borrow-stop-at-zero+borrow-no-decrement-once; borrow-no-decrement-once = zero-is-ten+borrow-no-decrement-once; borrow-skip-zero+borrow-no-decrement-once = borrow-stop-at-zero+borrow-no-decrement-once; borrow-skip-zero+borrow-no-decrement-once = zero-is-ten+borrow-no-decrement-once; borrow-stop-at-zero+borrow-no-decrement-once = zero-is-ten+borrow-no-decrement-once.

Same mark, different misconception (fixed worksheet): 3/15: smaller-from-larger, borrow-no-decrement, cant-take-write-zero, borrow-no-decrement-once; 13/15: borrow-skip-zero, borrow-stop-at-zero, zero-is-ten; 9/15: zero-minus-n-is-n, zero-minus-n-is-zero.

## Adding and multiplying fractions

6 wrong rules, plus the correct procedure.

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| Fixed worksheet | 99.3% | 4.5 | 70.0% | 99.8% |
| Optimised fixed worksheet | 98.8% | 3.4 | 98.3% | 99.8% |
| Random problems | 100.0% | 4.1 | 93.6% | 99.3% |
| Adaptive | 99.3% | 3.5 | 98.6% | 99.5% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 100.0%, 0.1: 97.9%.

Optimised fixed worksheet order: 3/4 + 1/6; 1/2 × 1/2; 3/6 + 1/4; 1/2 × 1/3; 5/6 + 1/4; 1/2 × 2/3; 2/6 + 2/4; 1/3 × 2/3; 1/6 + 3/8; 2/3 × 2/3; 3/8 + 4/6; 2/3 × 3/4; 2/6 + 5/8; 3/5 × 1/2; 2/9 + 2/6.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Correct procedure | 96.7% | 6.0 |
| Adds tops and adds bottoms | 100.0% | 3.0 |
| Adds tops, keeps the larger bottom | 100.0% | 3.0 |
| Adds tops, multiplies bottoms | 100.0% | 3.0 |
| Common bottom, unchanged tops | 100.0% | 3.0 |
| Common bottom before multiplying | 98.3% | 3.0 |
| Cross-multiplies | 100.0% | 3.1 |

Inconsistent students (adaptive, single wrong rules applied only some of the time, otherwise correct). The comparison is paired: each session is run once and scored under both stopping rules, so both rules see the same students and the same answers:

| Applies rule | Stopping rule | Right | Wrong | Unknown | Wrong at ≥95% confidence | of which “No misconception found” | Mean problems |
|---|---|---|---|---|---|---|---|
| 90% | earlier rule: 3 before “No misconception found” | 99.2% | 0.8% | 0.0% | 0.8% | 0.8% | 3.3 |
| 90% | app rule: 5 before “No misconception found” | 99.2% | 0.8% | 0.0% | 0.8% | 0.8% | 3.3 |
| 70% | earlier rule: 3 before “No misconception found” | 80.8% | 19.2% | 0.0% | 19.2% | 19.2% | 4.3 |
| 70% | app rule: 5 before “No misconception found” | 83.3% | 16.7% | 0.0% | 16.7% | 16.7% | 4.5 |
| 50% | earlier rule: 3 before “No misconception found” | 58.3% | 40.8% | 0.8% | 39.2% | 40.8% | 5.0 |
| 50% | app rule: 5 before “No misconception found” | 60.8% | 38.3% | 0.8% | 36.7% | 38.3% | 5.4 |

Every pair of rules answers the fixed worksheet differently.

Same mark, different misconception (fixed worksheet): 4/10: add-across, add-tops-multiply-bottoms; 5/10: keep-larger-denominator, lcd-no-scale; 6/10: multiply-common-denominator, multiply-cross.

## Comparing decimals

5 wrong rules, plus the correct procedure.

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| Fixed worksheet | 95.8% | 6.6 | 94.4% | 95.0% |
| Optimised fixed worksheet | 98.3% | 5.9 | 95.0% | 97.8% |
| Random problems | 90.0% | 9.5 | 67.2% | 83.1% |
| Adaptive | 99.2% | 4.3 | 97.2% | 100.0% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 100.0%, 0.1: 97.5%.

Optimised fixed worksheet order: 1.3  or  1.303; 0.45  or  0.6; 0.3  or  0.4; 0.07  or  0.5; 0.453  or  0.45; 0.8  or  0.75; 0.5  or  0.8; 0.09  or  0.1; 0.867  or  0.869; 1.35  or  1.4; 0.2  or  0.25; 0.6  or  0.07; 0.809  or  0.808; 0.9  or  0.69; 0.7  or  0.75.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Understands place value | 96.7% | 5.6 |
| Longer is larger | 98.3% | 4.4 |
| Shorter is larger | 100.0% | 4.2 |
| Reciprocal thinking | 100.0% | 3.2 |
| Zero makes it small | 100.0% | 4.6 |
| Money thinking | 100.0% | 3.6 |

Inconsistent students (adaptive, single wrong rules applied only some of the time, otherwise correct). The comparison is paired: each session is run once and scored under both stopping rules, so both rules see the same students and the same answers:

| Applies rule | Stopping rule | Right | Wrong | Unknown | Wrong at ≥95% confidence | of which “No misconception found” | Mean problems |
|---|---|---|---|---|---|---|---|
| 90% | earlier rule: 3 before “No misconception found” | 97.0% | 3.0% | 0.0% | 3.0% | 0.0% | 4.6 |
| 90% | app rule: 5 before “No misconception found” | 97.0% | 3.0% | 0.0% | 3.0% | 0.0% | 4.6 |
| 70% | earlier rule: 3 before “No misconception found” | 67.0% | 30.0% | 3.0% | 28.0% | 20.0% | 5.8 |
| 70% | app rule: 5 before “No misconception found” | 69.0% | 27.0% | 4.0% | 25.0% | 17.0% | 6.2 |
| 50% | earlier rule: 3 before “No misconception found” | 38.0% | 54.0% | 8.0% | 50.0% | 49.0% | 6.8 |
| 50% | app rule: 5 before “No misconception found” | 38.0% | 54.0% | 8.0% | 50.0% | 49.0% | 7.1 |

Every pair of rules answers the fixed worksheet differently.

## Outside the model: three subtraction bugs at once

The model contains single bugs and pairs, not triples. Of 56 three-bug students whose answers match nothing modelled (no slips), the engine said "unknown pattern" for 4, named a subset of the real bugs for 45, and named something unrelated for 7.
