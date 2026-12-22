# Evaluation

Generated 2026-12-22 by `npm run eval` (seed 2026, 20 simulated students per misconception per slip rate; slip rates 0, 0.05, 0.1). A session stops when the top hypothesis reaches 0.95 posterior after at least 3 problems, or after 15 problems.

These are **simulated** students: each one follows a known rule exactly, apart from random slips. This measures whether the engine can recover a rule it already knows. It does not measure how often real students hold these rules. That needs a classroom study (see the write-up's evaluation plan).

## Multi-digit subtraction

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| fixed | 96.0% | 10.4 | 43.8% | 63.7% |
| random | 77.2% | 10.0 | 54.1% | 72.1% |
| adaptive | 99.9% | 3.2 | 99.7% | 99.9% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 100.0%, 0.1: 99.7%.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Correct procedure | 96.7% | 5.0 |
| Smaller from larger | 100.0% | 3.1 |
| Borrows but forgets to pay back | 100.0% | 3.0 |
| Borrows past the zero | 100.0% | 3.1 |
| Borrow stops at the zero | 100.0% | 3.0 |
| Zero becomes ten | 100.0% | 3.0 |
| 0 − N = N | 100.0% | 3.1 |
| 0 − N = 0 | 100.0% | 3.0 |
| N − 0 = 0 | 100.0% | 3.0 |
| Can’t take, write 0 | 100.0% | 3.0 |
| Stops when the bottom number runs out | 100.0% | 3.0 |
| Always borrows from the far left | 100.0% | 3.0 |
| Any two-bug combination | 99.9% | 3.2 |

Every pair of misconceptions answers the fixed worksheet differently.

Same mark, different misconception (fixed worksheet): 3/15: smaller-from-larger, borrow-no-decrement, cant-take-write-zero; 13/15: borrow-skip-zero, borrow-stop-at-zero, zero-is-ten; 9/15: zero-minus-n-is-n, zero-minus-n-is-zero.

## Adding and multiplying fractions

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| fixed | 99.3% | 4.5 | 70.5% | 100.0% |
| random | 99.8% | 4.2 | 92.1% | 98.8% |
| adaptive | 99.8% | 3.3 | 99.8% | 99.8% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 99.3%, 0.1: 100.0%.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Correct procedure | 98.3% | 4.6 |
| Adds tops and adds bottoms | 100.0% | 3.0 |
| Adds tops, keeps the larger bottom | 100.0% | 3.0 |
| Adds tops, multiplies bottoms | 100.0% | 3.0 |
| Common bottom, unchanged tops | 100.0% | 3.0 |
| Common bottom before multiplying | 100.0% | 3.1 |
| Cross-multiplies | 100.0% | 3.1 |

Every pair of misconceptions answers the fixed worksheet differently.

Same mark, different misconception (fixed worksheet): 4/10: add-across, add-tops-multiply-bottoms; 5/10: keep-larger-denominator, lcd-no-scale; 6/10: multiply-common-denominator, multiply-cross.

## Comparing decimals

| Strategy | Accuracy at stop | Mean problems asked | Accuracy after 5 problems | after 10 |
|---|---|---|---|---|
| fixed | 96.1% | 6.6 | 92.8% | 94.7% |
| random | 91.4% | 9.7 | 64.7% | 82.8% |
| adaptive | 99.2% | 4.0 | 97.5% | 99.7% |

Adaptive accuracy by slip rate: 0: 100.0%, 0.05: 99.2%, 0.1: 98.3%.

Per misconception (adaptive):

| Misconception | Diagnosed correctly | Mean problems |
|---|---|---|
| Understands place value | 100.0% | 4.5 |
| Longer is larger | 98.3% | 4.2 |
| Shorter is larger | 100.0% | 4.5 |
| Reciprocal thinking | 96.7% | 3.4 |
| Zero makes it small | 100.0% | 4.4 |
| Money thinking | 100.0% | 3.3 |

Every pair of misconceptions answers the fixed worksheet differently.

## Outside the model: three subtraction bugs at once

The model contains single bugs and pairs, not triples. Of 44 three-bug students whose answers match nothing modelled (no slips), the engine said "unknown pattern" for 6, named a subset of the real bugs for 33, and named something unrelated for 5.
