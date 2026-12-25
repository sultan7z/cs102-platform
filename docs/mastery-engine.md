# Progress and mastery

Part 1 is what the app does now. Part 2 is a proposal for Phase 2 and is **not built**.

## 1. Now

**Finished work of a topic** (`topicProgress` in `src/lib/progress.ts`): each part counts by its share of correct latest answers.

`(1 × lesson + 3 × quiz + 4 × tracing + 2 × bugs + 6 × code) / 16`

**Known defect.** Without any code the result is 10/16 = 62.5%, above the limit of 60% that lets the app recommend the next topic. A test in `src/lib/progress.test.ts` proves it for all 10 topics. It was kept unchanged in Phase 1, because changing it changes the numbers a student already sees. Until then the interface calls it finished work, not mastery.

### Every number on the dashboard

| Number | Calculation | Source |
|---|---|---|
| Days until an exam | Calendar days in Riyadh | `daysUntil` |
| Exercises today | Different exercises answered today. Lessons do not count | `recentDays` |
| Last 7 days | Same, for each day. The last answer of the day decides right or missed | `recentDays` |
| Days in a row | Days with an answer. An empty today does not end it yet | `streak` |
| Code problems solved | Problems whose tests all passed at least once | `solvedProblems` |
| Solved before seeing the solution | Of these, first success earlier than opening the solution | `solvedProblems` |
| Most open mistakes | Items in the notebook for each topic | `weakSpots` |
| Minutes of work left | Lesson 5 + 2 for each part, question 1, trace 4, bug 3, problem 8, 12 or 20. **These minutes are assumptions**, rounded up to 5 | `minutesLeft` |
| Next step | First topic below 60% before the next exam, otherwise the lowest one | `suggest` |
| Grade needed | Remaining points against the goal the student typed | `gradeSummary` |

Not shown, because no data supports it: study time, retention, exam readiness.

**Notebook.** A mistake returns after 1, 3, 7 and 14 days. Early answers do not count, a wrong answer starts again. For code, the last test run of a day counts (`src/lib/review.ts`).

## 2. Proposal for Phase 2

Weights from the specification: understanding 15%, tracing 20%, debugging 15%, independent code 40%, retention 10%.

A topic is mastered when all of this is true: total of 80% or more, independent code of 60% or more, and enough evidence. Without a review after some days the label is "provisional", and the 10% is spread over the other parts instead of being invented.

Already stored and usable for old progress: every answer with its time, hints opened for each problem, when the solution was opened, exam answers. Missing: which hint was open at the moment of an answer, and the concept of each exercise.

Needed decisions:

1. Does a problem solved after three hints count as half or as assisted only? Suggestion: assisted, until the same problem is solved again later without help.
2. Old progress is calculated again, so a number can go down. Suggestion: show finished work and mastery as two numbers, so nothing the student did disappears.

When this is built, the regression test must be turned around: a student without code must *not* be ready.
