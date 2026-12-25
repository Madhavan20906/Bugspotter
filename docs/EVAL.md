# Evaluation

Generated 2026-12-25 by `npm run eval` (seed 2028, 20 simulated students per rule per slip rate; slip rates 0, 0.05, 0.1). A session names a rule when it reaches 0.95 posterior after at least 3 problems, says “No misconception found” only after at least 5 problems, and otherwise stops after 15 problems. The app uses the same rule.

Settings were chosen on earlier seeds: the 5-problem minimum on seed 2026, and the model of students who use a rule only some of the time on seed 2027. Every number here comes from a fresh run on seed 2028.

These are **simulated** students: each one follows a known rule, apart from random slips (or, in the inconsistency section, applies it only some of the time). This measures whether the engine can recover a rule it already knows. It does not measure how often real students hold these rules. That needs a classroom study (see the write-up's evaluation plan).

Strategies: **fixed** is the topic's hand-written worksheet. **Optimised fixed** is a worksheet ordered greedily by information gain, the same for every student. **Random** draws from the problem pool. **Adaptive** picks each next problem from the student's answers so far.

## Multi-digit subtraction

53 wrong rules (13 single bugs and 40 two-bug combinations), plus the correct procedure.

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| Fixed worksheet | 93.2% | 11.0 | 38.1% | 64.0% |
| Optimised fixed worksheet | 99.9% | 4.5 | 97.9% | 99.8% |
| Random problems | 76.8% | 11.5 | 49.5% | 68.0% |
| Adaptive | 99.8% | 3.3 | 99.8% | 99.9% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 100.0%, 0.1: 99.3%.

Optimised fixed worksheet order: 2101 − 503; 1095 − 207; 3005 − 68; 716 − 598; 7100 − 5704; 2027 − 740; 117 − 58; 4004 − 3495; 16 − 4; 5051 − 956; 9007 − 6880; 102 − 39; 344 − 68; 1031 − 160; 6615 − 228.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Correct procedure | 95.0% | 8.1 |
| Smaller from larger | 100.0% | 3.0 |
| Borrows but forgets to pay back | 100.0% | 3.0 |
| Borrows past the zero | 100.0% | 3.0 |
| Borrow stops at the zero | 100.0% | 3.0 |
| Zero becomes ten | 100.0% | 3.0 |
| 0 − N = N | 100.0% | 3.1 |
| 0 − N = 0 | 100.0% | 3.1 |
| N − 0 = 0 | 100.0% | 3.0 |
| Can’t take, write 0 | 100.0% | 3.0 |
| Stops when the bottom number runs out | 100.0% | 3.0 |
| Always borrows from the far left | 100.0% | 3.0 |
| Adds instead of subtracting | 100.0% | 3.0 |
| Forgets to pay back once | 100.0% | 3.1 |
| Any two-bug combination | 99.8% | 3.3 |

Inconsistent students (adaptive, single wrong rules applied only some of the time, otherwise correct). The comparison is paired: both engines meet the same simulated students. “Before” assumes a student always follows their rule. “Now” is the engine in the app, which also considers students who use a rule only sometimes:

| Uses the rule | Engine | Right | Wrong | Unknown | Wrong at ≥95% confidence | Called “No misconception found” | Mean problems |
|---|---|---|---|---|---|---|---|
| 90% | before | 99.6% | 0.4% | 0.0% | 0.4% | 0.4% | 3.4 |
| 90% | **now** | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 3.1 |
| 70% | before | 85.8% | 4.6% | 9.6% | 4.2% | 4.6% | 5.0 |
| 70% | **now** | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 3.5 |
| 50% | before | 48.8% | 21.5% | 29.6% | 19.2% | 21.5% | 6.8 |
| 50% | **now** | 98.8% | 1.2% | 0.0% | 1.2% | 1.2% | 4.6 |

False alarms (adaptive, students who hold no wrong rule):

| Student | “No misconception found” | Unknown pattern | A wrong rule named | Named at ≥95% confidence |
|---|---|---|---|---|
| Knows the method, slips on 20% | 65.0% | 35.0% | 0.0% | 0.0% |
| Guesses every answer | 0.0% | 100.0% | 0.0% | 0.0% |

Indistinguishable on the fixed worksheet: borrow-no-decrement-once = borrow-skip-zero+borrow-no-decrement-once; borrow-no-decrement-once = borrow-stop-at-zero+borrow-no-decrement-once; borrow-no-decrement-once = zero-is-ten+borrow-no-decrement-once; borrow-skip-zero+borrow-no-decrement-once = borrow-stop-at-zero+borrow-no-decrement-once; borrow-skip-zero+borrow-no-decrement-once = zero-is-ten+borrow-no-decrement-once; borrow-stop-at-zero+borrow-no-decrement-once = zero-is-ten+borrow-no-decrement-once.

Same mark, different misconception (fixed worksheet): 3/15: smaller-from-larger, borrow-no-decrement, cant-take-write-zero, borrow-no-decrement-once; 13/15: borrow-skip-zero, borrow-stop-at-zero, zero-is-ten; 9/15: zero-minus-n-is-n, zero-minus-n-is-zero.

## Adding and multiplying fractions

6 wrong rules, plus the correct procedure.

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| Fixed worksheet | 99.5% | 4.9 | 71.2% | 100.0% |
| Optimised fixed worksheet | 99.3% | 4.0 | 98.8% | 99.5% |
| Random problems | 99.5% | 5.0 | 92.9% | 98.8% |
| Adaptive | 99.8% | 4.0 | 99.0% | 99.8% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 99.3%, 0.1: 100.0%.

Optimised fixed worksheet order: 3/4 + 1/6; 1/2 × 1/2; 3/6 + 1/4; 1/2 × 1/3; 5/6 + 1/4; 1/2 × 2/3; 2/6 + 2/4; 1/3 × 2/3; 1/6 + 3/8; 2/3 × 2/3; 3/8 + 4/6; 2/3 × 3/4; 2/6 + 5/8; 3/5 × 1/2; 2/9 + 2/6.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Correct procedure | 98.3% | 9.6 |
| Adds tops and adds bottoms | 100.0% | 3.0 |
| Adds tops, keeps the larger bottom | 100.0% | 3.0 |
| Adds tops, multiplies bottoms | 100.0% | 3.0 |
| Common bottom, unchanged tops | 100.0% | 3.1 |
| Common bottom before multiplying | 100.0% | 3.1 |
| Cross-multiplies | 100.0% | 3.0 |

Inconsistent students (adaptive, single wrong rules applied only some of the time, otherwise correct). The comparison is paired: both engines meet the same simulated students. “Before” assumes a student always follows their rule. “Now” is the engine in the app, which also considers students who use a rule only sometimes:

| Uses the rule | Engine | Right | Wrong | Unknown | Wrong at ≥95% confidence | Called “No misconception found” | Mean problems |
|---|---|---|---|---|---|---|---|
| 90% | before | 97.5% | 2.5% | 0.0% | 2.5% | 2.5% | 3.4 |
| 90% | **now** | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 3.4 |
| 70% | before | 90.8% | 8.3% | 0.8% | 8.3% | 8.3% | 4.3 |
| 70% | **now** | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 4.0 |
| 50% | before | 58.3% | 40.8% | 0.8% | 39.2% | 40.8% | 5.0 |
| 50% | **now** | 95.0% | 5.0% | 0.0% | 5.0% | 5.0% | 5.4 |

False alarms (adaptive, students who hold no wrong rule):

| Student | “No misconception found” | Unknown pattern | A wrong rule named | Named at ≥95% confidence |
|---|---|---|---|---|
| Knows the method, slips on 20% | 81.0% | 16.0% | 3.0% | 3.0% |
| Guesses every answer | 0.0% | 100.0% | 0.0% | 0.0% |

Every pair of rules answers the fixed worksheet differently.

Same mark, different misconception (fixed worksheet): 4/10: add-across, add-tops-multiply-bottoms; 5/10: keep-larger-denominator, lcd-no-scale; 6/10: multiply-common-denominator, multiply-cross.

## Comparing decimals

5 wrong rules, plus the correct procedure.

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| Fixed worksheet | 97.5% | 9.4 | 93.3% | 96.4% |
| Optimised fixed worksheet | 96.9% | 7.9 | 90.8% | 95.8% |
| Random problems | 90.3% | 10.4 | 63.6% | 81.9% |
| Adaptive | 99.7% | 5.3 | 96.7% | 99.4% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 100.0%, 0.1: 99.2%.

Optimised fixed worksheet order: 1.3  or  1.303; 0.45  or  0.6; 0.3  or  0.4; 0.07  or  0.5; 0.453  or  0.45; 0.8  or  0.75; 0.5  or  0.8; 0.09  or  0.1; 0.867  or  0.869; 1.35  or  1.4; 0.2  or  0.25; 0.6  or  0.07; 0.809  or  0.808; 0.9  or  0.69; 0.7  or  0.75.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Understands place value | 100.0% | 10.3 |
| Longer is larger | 98.3% | 4.3 |
| Shorter is larger | 100.0% | 4.5 |
| Reciprocal thinking | 100.0% | 3.2 |
| Zero makes it small | 100.0% | 6.0 |
| Money thinking | 100.0% | 3.4 |

Inconsistent students (adaptive, single wrong rules applied only some of the time, otherwise correct). The comparison is paired: both engines meet the same simulated students. “Before” assumes a student always follows their rule. “Now” is the engine in the app, which also considers students who use a rule only sometimes:

| Uses the rule | Engine | Right | Wrong | Unknown | Wrong at ≥95% confidence | Called “No misconception found” | Mean problems |
|---|---|---|---|---|---|---|---|
| 90% | before | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 4.5 |
| 90% | **now** | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% | 4.7 |
| 70% | before | 72.0% | 25.0% | 3.0% | 25.0% | 19.0% | 6.9 |
| 70% | **now** | 94.0% | 6.0% | 0.0% | 6.0% | 3.0% | 8.0 |
| 50% | before | 37.0% | 56.0% | 7.0% | 52.0% | 45.0% | 7.0 |
| 50% | **now** | 83.0% | 17.0% | 0.0% | 12.0% | 6.0% | 10.3 |

False alarms (adaptive, students who hold no wrong rule):

| Student | “No misconception found” | Unknown pattern | A wrong rule named | Named at ≥95% confidence |
|---|---|---|---|---|
| Knows the method, slips on 20% | 87.0% | 6.0% | 7.0% | 1.5% |
| Guesses every answer | 1.0% | 8.5% | 90.5% | 65.0% |

Every pair of rules answers the fixed worksheet differently.

## Outside the model: three subtraction bugs at once

The model contains single bugs and pairs, not triples. Of 56 three-bug students whose answers match nothing modelled (no slips), the engine said "unknown pattern" for 4, named a subset of the real bugs for 45, and named something unrelated for 7.
