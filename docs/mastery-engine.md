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
| Solution opened on the same day, or less than 12 hours before | 0.2 |
| Solution opened on one of the 2 days before | 0.7 |
| Right within 3 days after a wrong answer | at most 0.7 |
| Wrong | 0 |

**Strength of an exercise**: the last three observations, with the weights 3, 2 and 1, newest first.

**Help is read in the same way everywhere**: practice, study sessions, repeats and exams.

- The newest look at the solution counts, from any draft of the problem or any earlier answer to it. After 3 calendar days it no longer matters.
- Hints that are on the screen count. Hints that were opened elsewhere, for example before an exam, count for 3 calendar days.
- Midnight changes nothing: a solution read at 23:50 is still fresh at 00:10.
- An exam keeps its marks and its right answers. Only "code alone" and the credit change, and the report says so. The way back is the same problem or another one, 3 days later or without help.
- What counts for an exam is its end, also when Java grades the code days later. See [learning-events.md](learning-events.md).
- If nobody recorded the help, it is unknown. Hints that were opened before Phase 2.1 have no time. They are older than the first detailed answer, and without one they are unknown.
- Several answers to one problem on a day, in whatever places, are one observation: the first success. A failed exam adds its own.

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

`shown = 0.9 × Σ(share × quality × enough) / Σ(share) + 0.1 × kept × enough`

`mastery` is the same number, but only from "some evidence" on, which needs three different exercises. Below that there is no mastery number, because nobody can say it.

- **quality**: average strength. Levels count 1, 1.5 and 2 (easy, medium, exam).
- **enough**: tried exercises / needed exercises, at most 1. An exercise that only uses the concept counts 0.35, and all of these fill at most half.
- Only exercises of the concept's own topic are needed. Those of other topics count when they are done and are never missed when they are not.
- If a concept has fewer exercises of a kind than needed, all of them are enough. If it has none, the other kinds share its part. **If exercises exist and were not tried, the part counts as 0.** So missing code always keeps the number low, but it is shown as "not tried" and never as a mistake.

Example, "Method overriding" with one question right (two are needed), tracing right, bug not tried, one easy problem solved alone, no pause yet: `0.9 × (0.15 × 1 × 0.5 + 0.20 × 1 × 1 + 0 + 0.40 × 1 × 0.5) / 0.9 = 0.475`, so 48%. Performance on what was tried is 100%.

## Words

| Word | Rule |
|---|---|
| New | Nothing tried |
| Too early to say | Fewer than 2 exercises, for a topic fewer than 3. Also after one wrong answer |
| Needs work | More than that, and performance under 60% |
| On the way | Everything between |
| Right, but few exercises | Only for concepts. Everything of the topic was tried and goes well, and it is still fewer than three different exercises |
| Mastered for now | All conditions except that nobody knows whether it stays |
| Mastered | Also right after a pause |

A concept is mastered from 80%, with at least some evidence, 60% of its code alone, one success above the easy level when its topic has one, and nothing forgotten.

**Too little evidence has a reason** (`gap`), and the page says which one:

| Reason | Meaning | Whose turn |
|---|---|---|
| `activity` | The topic has exercises that were not tried | The student |
| `later` | Everything of the topic was tried, a later topic has more | Nobody now |
| `content` | The app has no more | The app |

Repeating one exercise fills "kept" and never the number of different exercises. `wants` lists what helps a concept now: wrong exercises, code alone, something harder, open exercises, a pause.

## Mastery of a topic

The number is the average of `shown` of its main concepts, so a concept with little content does not lower it. The word needs all five conditions, and the topic page lists each one:

1. Mastery of 80% or more.
2. 60% of the code alone, measured against at least 5 problems. So 3 solved problems are the minimum.
3. No main concept with too little evidence while this topic still has open exercises about it. Later topics are never needed.
4. No weak concept in an earlier topic that this one needs.
5. At least 2 answers after a pause, with 60% or more. Without them the topic is "mastered for now".

Every open condition has a next step: an exercise, a part of a lesson, or the day from which it is possible (`stepFor` in `src/lib/recommend.ts`). A topic on the way always names the first open condition next to the word. Concepts with too little content are listed below the conditions.

All ten topics reach "mastered for now" after one perfect pass and "mastered" with 100% after a second one 6 days later, without any later topic. Every assessment can reach the highest readiness. `src/lib/coverage.test.ts` and `src/lib/learn.test.ts` check this.

## How sure the app is

Separate from how good the answers are.

| Confidence | Concept | Topic |
|---|---|---|
| No evidence | Nothing | Nothing |
| Little | Fewer than 3 exercises or only one kind | Under half of the main concepts have some evidence |
| Some | 3 exercises of 2 kinds | Half or more |
| Strong | 5 exercises, or all when there are 3 or 4, on 2 days, with code and after a pause | 70% of the main concepts have strong evidence |

## Decisions after testing with invented students

| First idea | Problem | Now |
|---|---|---|
| Spread missing kinds over the others | A student without code reached 90% | Only kinds that do not exist are spread |
| Count every answer after a pause | One easy exercise, repeated for weeks, looked like strong memory | One answer for each exercise |
| Unknown old help counts as help | An old backup had 0% code alone | It is left out of this number, and credit is 0.8 |
| Code alone out of tried problems | One solved problem was 100% | Out of at least 5 |
| Exams count as work without help | 8 solutions read on the same day gave 100% code alone | The same rule for help everywhere |
| All exercises of a concept are needed, also later ones | Class design II and Inheritance II stayed "on the way" at 100% | Only the own topic is needed |
| All of one exercise is everything | One question, right twice, was a mastered concept | Fewer than three different exercises give no mastery |
| One wrong answer of one exercise is weak | One question decided about a concept | Weak needs two different exercises |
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
- 16 concepts have fewer than three exercises in the whole app. The best word for 15 of them is "right, but few exercises". "Methods get copies" can reach more, because three other exercises use it.
- Three exercises without code can make a concept such as "The class Object" mastered. The page says then that it shows reading and not writing.
- One of these concepts can fill its share of a topic with a single exercise. So one right answer can show about 10% of a topic. The word stays "too early to say".
