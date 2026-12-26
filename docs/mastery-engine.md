# Mastery engine

The app works out what a student knows from saved answers only. It is arithmetic with fixed rules: no server, no AI, no random numbers. The same answers at the same time always give the same result.

**All numbers on this page are design decisions.** They were chosen for this app and checked with invented students. They are not scientifically validated and they do not predict a grade.

## Seven indicators that are never mixed

| | Indicator | Question | Calculation |
|---|---|---|---|
| A | Finished | How much is done? | `(1 × lesson + 3 × quiz + 4 × tracing + 2 × bugs + 6 × code) / 16`, as before |
| B | Accuracy | How much of what I tried is right? | Exercises whose newest answer is right / tried exercises |
| C | Code alone | Can I solve it without help? | Problems solved without help / the larger of 5 and tried problems |
| D | With help | What did help lead to? | Average credit of problems whose newest solution had help |
| E | Kept | Do I still know it after a pause? | Average credit of the newest answers after 3 days or more, one for each exercise, at most 8 |
| F | Mastery | What have I shown so far? | Below |
| G | Readiness | How prepared is my practice for one exam? | [exam-readiness.md](exam-readiness.md) |

Finished work no longer decides anything about mastery. A student who does everything except code is 62.5% finished, as before. The mastery stays under 80%, the condition "code alone" is not met, and the topic is "on the way". `src/lib/progress.test.ts` checks this for all ten topics. Until Phase 1.1 this student counted as ready.

## From an answer to evidence

`src/lib/evidence.ts` first turns answers into observations: one for each exercise and day.

| Right answer | Credit |
|---|---|
| No help | 1.0 |
| Old answer, nobody recorded the help | 0.8 |
| First hints of a problem (the idea) | 0.7 |
| Third hint or more (the steps) | 0.5 |
| Solution opened on the same day | 0.2 |
| Right within 3 days after a wrong answer or after reading the solution | at most 0.7 |
| Wrong | 0 |

**Strength of an exercise**: the last three observations, with the weights 3, 2 and 1, newest first.

Example: wrong on Monday, right without help on Friday. `(3 × 1 + 2 × 0) / 5 = 0.6`. Right again a week later: `(3 × 1 + 2 × 1 + 1 × 0) / 6 = 0.83`.

Fair rules for writing code:

- Runs that fail before the first success cost nothing. Trying is how programs are written.
- A failure counts in an exam, in a repeat, or when the day ends and the problem was never solved. Several unsolved days are one unsolved problem.
- A failure of Java is not an answer and never reaches the engine.
- The tests decide, not the text of the solution. A different valid solution is worth the same.

What does not raise anything:

- Right again within 3 days. It is the same knowledge.
- A new run of code that already passed.
- Copying a solution: 0.2 on that day.
- Repeating one exercise for weeks. It stays one exercise and one answer after a pause.

Help is no permanent mark. The way back is the same problem from an empty file after some days, another problem of the same concept, or the concept in a later topic.

## Mastery of a concept

`readConcept` in `src/lib/mastery.ts`. The 90 concepts are in [concept-taxonomy.md](concept-taxonomy.md).

| Evidence | Share | Enough, in different exercises |
|---|---|---|
| Questions | 15% | 2 |
| Tracing | 20% | 1 |
| Find the bug | 15% | 1 |
| Own code | 40% | 2 |
| Kept after a pause | 10% | 2 |

`mastery = 0.9 × Σ(share × quality × enough) / Σ(share) + 0.1 × kept × enough`

- **quality**: average strength. Levels count 1, 1.5 and 2 (easy, medium, exam).
- **enough**: tried exercises / needed exercises, at most 1. An exercise that only uses the concept counts 0.35, and all of these fill at most half.
- If a concept has fewer exercises of a kind than needed, all of them are enough. If it has none, the other kinds share its part. **If exercises exist and were not tried, the part counts as 0.** So missing code always keeps the number low, but it is shown as "not tried" and never as a mistake.

Example, "Method overriding" with one question right (two are needed), tracing right, bug not tried, one easy problem solved alone, no pause yet: `0.9 × (0.15 × 1 × 0.5 + 0.20 × 1 × 1 + 0 + 0.40 × 1 × 0.5) / 0.9 = 0.475`, so 48%. Performance on what was tried is 100%. The page shows both.

## Words

| Word | Rule |
|---|---|
| New | Nothing tried |
| Not clear yet | Fewer than 2 exercises, for a topic fewer than 3 |
| Needs work | More than that, and performance under 60% |
| On the way | Everything between |
| Mastered for now | All conditions except that nobody knows whether it stays |
| Mastered | Also right after a pause |

A concept is mastered from 80%, with at least some evidence, 60% of its code alone, one success above the easy level when there is one, and nothing forgotten.

## Mastery of a topic

The number is the average of its main concepts. The word needs all five conditions, and the topic page lists each one:

1. Mastery of 80% or more.
2. 60% of the code alone, measured against at least 5 problems. So 3 solved problems are the minimum.
3. Some evidence or more for every main concept, or everything tried where there is little to try.
4. No weak concept in an earlier topic that this one needs.
5. At least 2 answers after a pause, with 60% or more. Without them the topic is "mastered for now".

## How sure the app is

Separate from how good the answers are.

| Confidence | Concept | Topic |
|---|---|---|
| No evidence | Nothing | Nothing |
| Little | Fewer than 3 exercises or only one kind | Under half of the main concepts have some evidence |
| Some | 3 exercises of 2 kinds | Half or more |
| Strong | 5 exercises or all, on 2 days, with code and after a pause | 70% of the main concepts have strong evidence |

## Decisions after testing with invented students

| First idea | Problem | Now |
|---|---|---|
| Spread missing kinds over the others | A student without code reached 90% | Only kinds that do not exist are spread |
| Count every answer after a pause | One easy exercise, repeated for weeks, looked like strong memory | One answer for each exercise |
| Unknown old help counts as help | An old backup had 0% code alone | It is left out of this number, and credit is 0.8 |
| Code alone out of tried problems | One solved problem was 100% | Out of at least 5 |
| Only the average decides | One forgotten concept disappeared in a good topic | A topic that forgot is not mastered |

## Invented students

In `src/lib/profiles.fixture.ts`, only for tests and pictures. The app does not contain them. One topic of each, calculated for 28 December 2026:

| | Student | Topic | Finished | Right | Code alone | Mastery | Confidence | Word |
|---|---|---|---|---|---|---|---|---|
| A | New | - | 0% | - | - | 0% | None | New |
| B | Every question right, no code | CS101 review | 63% | 100% | - | 59% | Little | On the way |
| C | Strong theory, weak code | 2D arrays | 72% | 84% | 0% | 57% | Some | On the way |
| D | Strong code, weak concepts | 2D arrays | 68% | 56% | 100% | 57% | Some | On the way |
| E | Opens solutions | 2D arrays | 86% | 81% | 0% | 38% | Some | Needs work |
| F | Hints first, later alone | 2D arrays | 100% | 100% | 100% | 98% | Strong | Mastered |
| G | Strong start, then forgets | Class design I | 63% | 52% | 100% | 71% | Some | On the way |
| H | One easy exercise again and again | 2D arrays | 2% | 100% | - | 3% | Little | Not clear yet |
| I | Back after 30 days | 2D arrays | 100% | 100% | 100% | 90% | Some | Mastered for now |
| J | Java failed again and again | CS101 review | 63% | 100% | - | 59% | Little | On the way |
| K | Old backup without details | CS101 review | 95% | 89% | 60% | 75% | Some | On the way |
| L | Other valid solutions | Class design I | 100% | 100% | 100% | 100% | Some | Mastered |

Student J has the same numbers as B: a broken Java costs nothing. The tests in `src/lib/learn.test.ts` also check that no value is ever negative, above 100% or not a number, that the order of calculation does not matter, and that repeating changes nothing.

## Limits

- The app sees its own exercises, not what a student does on paper or in class.
- Questions can be guessed. A guess is worth little, but the app can't see it.
- Reading a solution on another device is invisible.
- With few exercises for a concept, "all of them" can still be only two.
