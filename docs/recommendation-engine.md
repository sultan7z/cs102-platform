# Recommendations

`src/lib/recommend.ts`. A fixed list of rules decides what comes next. No AI, no chance. Every recommendation says what to do, why with the student's own numbers, how long it takes, how hard it is, what it is good for, and has one button that goes there. "Not today, show something else" hides it until tomorrow. Everything else in the app stays open all the time.

## Rules

| Rule | When | Rank |
|---|---|---|
| Repeat what is due | Mistakes or solutions with help are due today | 100 |
| First lesson | Fewer than 5 answers | 95 |
| Prerequisite | A concept from an earlier topic is weak, and the current topic needs it | 90 |
| Weak concept | At most three, the one with most mistakes first | 80, 72, 64 |
| Practice exam | The assessment is at most 14 days away, half of its topics have evidence, none was taken in the last 4 days | 56, or 78 in the last 4 days |
| Write code | Theory of 70% or more in 8 or more exercises, and too little code alone | 74 |
| Code without help | Same, and most solutions had help | 74 |
| Forgotten | Answers after a pause are under 60% | 70 |
| Next lesson | The lesson of the current topic was not read | 66 |
| Go on | The kind of exercise with the smallest finished share | 62 |
| Check | A concept went well some time ago, and no repeats are due | 50 to 70, more with every overdue day |
| Harder exercise | Nothing else is left | 10 |

The ranks are design decisions. The first three advices never have the same reason or concept twice if there is another choice, so new work, corrections, repeats and code mix.

**Current topic**: where the student worked last while it is unfinished, otherwise the first topic of the next assessment that still needs work. When no assessment is left, all topics.

## Which exercise

`nextFor` takes the kind that has the least evidence, then:

- never something answered in the last 3 days,
- something new before something old,
- at most one level above what was solved. Easy, medium, exam,
- nothing from a later topic that the student has not opened.

If a concept has nothing suitable, its part of the lesson is recommended.

## The same day, different students

Calculated by the engine for the invented students of the tests, 28 December 2026, 9 days before Quiz 1:

| Student | First | Second | Third |
|---|---|---|---|
| A, new | Lesson of CS101 review: a good place to begin | - | - |
| B, no code | Write code: everything tried is right, 0 solved alone | Go on with 2D arrays | Check integer division |
| C, weak code | Repeat 6 | Working through an array, because Class design I needs it | Weak: classes and objects |
| E, opens solutions | Repeat 12 | Working through an array, because 2D arrays need it | Weak: creating a two-dimensional array |
| G, forgets | Repeat 12 | Weak: local variable or field | Forgotten: references to objects |
| I, back after 30 days | Check after 33 days | Next lesson | Practice exam |
| J, broken Java | Write code. Lost runs are not mentioned, because they are not mistakes | Go on | - |

## Limits

- Minutes are rough estimates from `MINUTES` in `src/lib/stats.ts`.
- Which topics an assessment covers is an assumption, see [exam-readiness.md](exam-readiness.md).
- The rules do not know what happens in class. The student can choose another topic at any time.
