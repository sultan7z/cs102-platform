# Model

Simple on purpose: a student can check it with a calculator. The constants are starting values to tune with real use.

## Score of one attempt

| Attempt | Score |
|---|---|
| Right, no help | 1.0 |
| Right after 1 or 2 hints | 0.7 |
| Right after 3 hints | 0.5 |
| Right after the solution was opened | 0.2 |
| Wrong | 0 |

If hints are not recorded, use 1.0 for right answers and write "without hint data".

## Item, topic, readiness

- **Item strength** = average of the last three attempts, weighted 3 for the newest, 2 and 1. With fewer attempts, use the weights that exist: two attempts use 3 and 2.
- **Topic estimate** = average strength of attempted items, weighted by the kind weights in `src/lib/progress.ts`.
- **Coverage** = attempted items divided by all items of the topic.
- **Confidence** = low under 5 attempted items, medium from 5 to 11, high from 12, if they are spread over at least 2 days (otherwise one step lower).
- **Need** = 1 − estimate × coverage.
- **Relevance** = 1 if the next assessment covers the topic, 0.5 if it is a prerequisite of a covered topic, 0.1 otherwise.
- **Priority** = need × relevance. For equal values the earlier topic wins.
- **Prerequisite rule**: if a prerequisite has an estimate under 0.6 with at least medium confidence, it goes first.
- **Readiness band** for an assessment, from the average of estimate × coverage over its topics: under 0.4 "starting", under 0.7 "building", from 0.7 "on track". Always show coverage and confidence with it. If a preset exam was taken, show its score separately.

This topic estimate is not `topicProgress` in the app, which counts items that were never tried as not done. Name the one you use.

## Difficulty

Look at the last 5 different items at the current level in the topic:

- 4 or 5 right without hints: one level up.
- 2 or 3 right: stay.
- 0 or 1 right: one level down, and look at the prerequisite.

## Recurring mistake

The same misconception in at least 2 different items, or the same item wrong on at least 2 days. It is solved after 2 right answers without help on different days, one of them on a new item.

## Retention

Of the items that were right once, the share that was right again after at least 7 days. With fewer than 5 such items write "not enough data".

## Worked example

Topic with 25 items. Attempts, oldest first (question weight 3, trace 4, bug 2, problem 6):

| Item | Kind | Scores | Strength |
|---|---|---|---|
| q1 | question | 0, 1 | (1×3 + 0×2) / 5 = 0.60 |
| q2 | question | 1 | 1.00 |
| t1 | trace | 0, 0, 1 | (1×3 + 0×2 + 0×1) / 6 = 0.50 |
| b1 | bug | 0 | 0.00 |
| p1 | problem | 0.7 | 0.70 |

- Estimate = (3×0.60 + 3×1.00 + 4×0.50 + 2×0 + 6×0.70) / (3+3+4+2+6) = 11.0 / 18 = 0.61
- Coverage = 5 / 25 = 0.20, confidence medium (5 items, if on 2 days)
- Need = 1 − 0.61 × 0.20 = 0.88

In words: "What you tried is going fairly well, but you have seen only a fifth of the topic."

## Data the app does not save yet

Proposals that need approval: `seconds` and `hints` on `Attempt`, and a `belief` tag on questions and bugs for grouping mistakes. New fields must be optional, so that old backups still import (`readBackup` in `src/lib/store.ts`). Everything stays on the device.
