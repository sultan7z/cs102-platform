# Model

The app calculates this in `src/lib`. The rules, with reasons and limits, are in `docs/mastery-engine.md`. Use the same rules when you calculate by hand, so that your numbers and those of the app agree. The constants are design decisions.

## Credit of a right answer

| Answer | Credit |
|---|---|
| No help | 1.0 |
| Help not recorded (old answers) | 0.8 |
| First hints | 0.7 |
| Third hint or more | 0.5 |
| Solution opened on that day or less than 12 hours before | 0.2 |
| Solution opened on one of the 2 days before | 0.7 |
| Right within 3 days after a miss | at most 0.7 |
| Wrong | 0 |

One observation for each exercise and day. For code, failed runs before a success on the same day do not count. Failures of Java never count. Help before an exam counts like help before practice. The marks of the exam stay.

## Strength, mastery, confidence

- **Strength of an exercise**: last three observations, weighted 3, 2, 1.
- **Mastery of a concept**: `0.9 × Σ(share × quality × enough) / Σ(share) + 0.1 × kept × enough`, with the shares question 15, trace 20, bug 15, own code 40, kept 10. Enough is 2 questions, 1 trace, 1 bug, 2 problems, 2 answers after a pause, or all that the own topic has. Under three different exercises say "right, but few exercises" or "too early to say" and no percentage.
- **Mastery of a topic**: average of its main concepts. Mastered needs 80%, 60% of the code alone (out of at least 5 problems), no main concept with too little evidence while its topic has open exercises, no weak prerequisite, and answers after a pause.
- **Confidence**: none, little, some, strong. Say it next to the number.
- **Missing is not wrong**: say "not tried yet".

## Readiness

`docs/exam-readiness.md`. Under 40% "at the beginning", under 70% "building up", from 70% "well prepared", but only with own code, no untouched topic and some evidence for each. Never call it a grade.

## Difficulty

One level above what was solved, never two. After misses, go one level down and look at the prerequisite.

## Recurring mistake

The same concept missed in at least two exercises. Questions of the same misconception are a better group than the same topic.

## Worked example

Concept "Method overriding", with 2 questions, 1 trace, 1 bug and 2 problems needed. Observations:

| Exercise | Observations | Strength |
|---|---|---|
| Question | wrong, then right without help 4 days later | (1×3 + 0×2) / 5 = 0.60 |
| Trace | right | 1.00 |
| Problem, easy | right after the first hint | 0.70 |

- Question: 0.15 × 0.60 × 1/2 = 0.045
- Trace: 0.20 × 1.00 × 1 = 0.200
- Bug: not tried = 0
- Problem: 0.40 × 0.70 × 1/2 = 0.140
- Mastery = 0.9 × 0.385 / 0.9 = 0.385. No exercise was right before a pause, so nothing is known about memory yet.

In words: "39% shown so far. What you tried goes mostly well. Missing: a bug, and a problem without hints."
