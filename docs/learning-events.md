# Learning events

Every answer is saved once, in the store `attempts` of IndexedDB on the student's device. All numbers are calculated from these answers again and again. No result is stored, so a better formula also corrects the past.

## What is saved

| Field | Since | Content |
|---|---|---|
| `at`, `kind`, `topic`, `item`, `correct` | Start | When, which exercise, right or not |
| `given` | Start | The chosen option or the typed output. Never the program |
| `exam` | Start | Id of the practice exam |
| `id` | Phase 2 | Marks an answer with full details |
| `hints` | Phase 2 | How many hints of a problem were open |
| `hinted` | Phase 2.1 | The hints were not open during the answer, for example in an exam. This is when one was opened last |
| `graded` | Phase 2.1.1 | When the answer was saved, if that was after `at`. Only in exams |
| `shown` | Phase 2 | When the solution was last open before the answer |
| `again` | Phase 2 | The same code had already passed |
| `seconds` | Phase 2 | Active time on this exercise, an estimate |
| `error` | Phase 2 | Kind of mistake |
| `review`, `session` | Phase 2 | Answered as a repeat, or in a study session |

`learningEvents` in `src/lib/evidence.ts` adds the rest when it is needed: concepts, difficulty, number of the try, first answer or not, kind of help, day in Riyadh. This follows from the exercise and the order of the answers, so saving it would only create a second truth.

The format of what Phase 2 saves beside the answers has its own version (`LEARNING_VERSION`, now 2).

## What is not saved

No name, no email, no key strokes, no mouse positions, no list of opened pages, no copy of a program inside an answer. The current code of a problem is in `drafts`, as before.

## Missing is not zero

Old answers have none of the new fields. The app never fills them with guesses:

- Unknown help is "unknown". It counts 0.8 and is left out of the part "code alone".
- The update adds two things that the saved code proves, also to old answers in exams. A draft without opened hints proves 0 hints. A draft whose solution was opened before the answer proves when.

## Exams that wait for Java

Java can come days after the end of an exam. Three times are kept apart:

| Time | Field | Used for |
|---|---|---|
| End of the exam, at most start plus minutes | `finishedAt` of the exam, `at` of its answers | Help, days, mastery, repeats, history |
| Grading | `graded` of the answer | Only to know how old the first detailed answer is |
| Opening help | `seen`, `looked`, `hinted` of the draft | Compared with the end of the exam |

- `submitExam` in `src/lib/submit.ts` closes the exam and notes for each problem what was known about help (`help`, with `hints`, `hinted`, `shown`). Reloads, failures of Java and backups keep it, and nothing changes it later.
- If the time ends while no page of the exam is open, `keepExamHelp` writes the note before the next hint or solution opens.
- The grade and its answer are saved in one transaction, which first looks at the saved exam. So another tab or a second try adds nothing.
- Answers are always in the order of `at`, also when one is added late.
- An import or a restore ends every run of Java that has not answered yet. `progressId` in `src/lib/store.ts` changes with each of them. Grading and practice remember it when they start, and a result for another progress is dropped. It is no answer, no mistake and no failure of Java. If the new progress has an exam that waits, its report grades it again.
- A grade also needs the exam it was made for: ended at the same moment, with the same problem and the same code in that place, and without a grade. This is checked on the page and again in the transaction.

An exam that an older version closed has no note. Then the drafts decide:

| Known | Help |
|---|---|
| Solution or hint opened before the end, with a time | Counts as always |
| First look after the end | None |
| First look long before, newest look after the end | Unknown |
| Several hints, the newest after the end | Unknown |
| No saved code, or a look without a second time from before the first detailed answer | Unknown |
- Time, kind of help and sessions of old answers stay unknown.

## Active time

`src/lib/clock.ts`. Time runs while the page is visible. It stops when the page is hidden, while Java loads or runs, and in a pause: a gap without touch, key or scroll counts for 2 minutes at most. It is an estimate, because nobody can know whether a quiet page is being read. The app says so next to every time.

## Kinds of mistakes

`src/lib/errors.ts`. A kind is saved only when a fact shows it.

| Kind | Fact |
|---|---|
| Did not compile | `javac` reports an error without a better match |
| Method header | Only the test file fails to compile |
| Constructor, inheritance, overriding, exception handling | The error code of `javac` |
| Cast | `ClassCastException` |
| Use of a collection | `NoSuchElementException`, `ConcurrentModificationException` and similar |
| Crashed while running | Any other exception |
| Output or its format | Same letters and digits, different signs or spaces. Also a wrong prediction |
| Special case | At most half of the tests fail |
| Logic | More fail, or the program never ends |
| Concept | A wrong answer to a question |
| Unknown | Everything else, for example a wrong line in "find the bug" |

These describe the answer, not the student. The app never guesses a reason such as "not concentrated".

Failures of Java itself, such as no connection or a lost runtime, are not answers. They are not saved anywhere.
