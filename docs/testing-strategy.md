# Tests

| Command | Checks | Needs |
|---|---|---|
| `npm test` | Pure functions, the learning engine with twelve invented students, the update of old data and its failure, two tabs, backups and recovery copies, failures of Java with a stand-in for its iframe, search, every Arabic text, contrast of both themes | Nothing |
| `npm run build` | Types and build | Nothing |
| `npm run verify` | 1505 programs of the course against their recorded output, 798 programs with assignments and other uses of `null`, with and without the launcher, `launcher.jar` against its sources, 778 programs compiled with the changed and the original `javac`, then `npm run traces` | JDK 8 |
| `npm run traces` | 16 programs of the visualizer: every state against the memory of JDK 8, and mistakes planted into every trace | JDK 8 |
| `npm run ui` | The built app in Chromium: 19 screens and a study session in 8 sizes, both languages, both themes, empty and with progress. Then keyboard, exam after a reload, study sessions, advice, links to exercises, an exam after an open solution, own assessments, the update from Phase 1.1, two tabs, export and import, backups in the real IndexedDB, damaged settings, lost Java, failed download, offline, panes, the visualizer in 11 sizes, and real Java | Playwright, network for Java |
| `npm run browser` | The same 798 programs and the 16 in `java/cases`, `javac` and Java in the browser against JDK 8, and the memory that a compile leaves | JDK 8, Playwright, network |

`npm run ui` looks for sideways scrolling, controls outside the screen, cut button text and topic titles, controls without a name, targets below 24 px, wrong direction and errors in the console. `ONLY=panes npm run ui` runs one part, `PART=1/3` a third of all checks, so that three can run at the same time, `JAVA=0` skips the CheerpJ download, `SHOTS=<folder>` saves a picture of every screen.

These checks do not see whether a page is *good*. After a visible change, look at the pictures at 390 and 1440 px, in both languages.

`src/lib/store.test.ts` and `src/lib/backup.test.ts` contain the damaged backup of the independent review. The browser check repeats it and compares the whole database before and after.

## The learning engine

`src/lib/profiles.fixture.ts` builds twelve invented students (A to L), from a new one to one whose Java always fails. For each one `src/lib/learn.test.ts` checks finished work, mastery, confidence, code alone, repeats, advice, sessions and readiness. It also checks rules that must hold for everybody: every value from 0 to 1 and a real number, the same result twice, no gain from repeating one exercise, no loss from a broken Java, and missing work that is never shown as wrong. The results are in [mastery-engine.md](mastery-engine.md).

Six more files came from the independent reviews of Phase 2:

- `exposure.test.ts`: solutions and hints before practice, sessions, repeats and exams, midnight, the way back, marks that stay, unknown help.
- `submit.test.ts`: exams that wait for Java, with controlled times and a small database in memory (`idb.fixture.ts`): help before and after the end, midnight, time over, restarts, failures, two tabs, backups, exams of older versions, practice in between. `npm run ui` repeats the most important ones in a browser.
- `restore.test.ts`: imports and restores while Java grades, at every moment of the import, with a Java that answers only when the test says so. `npm run ui` repeats it with the real IndexedDB, two tabs and a practice run.
- `tabs.test.ts`: several tabs with one database. Imports, recovery copies and failed imports at every moment while another tab starts, refreshes, updates old data or imports too. It compares every id and value. `npm run ui` repeats it with two real tabs and the real IndexedDB, where the order of the transactions is fixed.
- `coverage.test.ts`: every topic alone, with and without code, a weak prerequisite and later topics, every concept with one or two exercises, a next step for every open condition, and words that never contradict numbers.
- `routes.test.ts`: the address of all 289 exercises, and addresses that do not exist. `npm run ui` opens all 113 questions in the browser.

## The visualizer

- `engine.test.ts`: every kind of event, events that cannot be true, states that never change, the same state from every direction, objects that can still be reached, who holds a caught exception, a trace with thousands of events.
- In every example, no object that nothing leads to is reached again later.
- `playback.test.ts`: one timer at most, stop at the end, by hand and on leaving, questions, speed.
- `layout.test.ts`: arrows start and end at the right place and go around cards.
- `traces.test.ts`: the rules above for every step of every example, texts in both languages, and typed values that a teacher would expect: copies, constructor order, dispatch, static fields, lists, recursion, exceptions, and the right answer of every question.
- `scripts/ui-visualizer.mjs`, part of `npm run ui`: every program in 11 sizes from 320 to 2560 px (overlaps, cut text, arrows that miss), every step forward, backward and by jump, playback, keyboard, details, questions, saved progress unchanged, no other server, offline, broken files, reduced motion. `ONLY=visualizer` runs only these.
- Tests of time stop the clock of the page with `freeze` before they press Play, and then move it themselves. A clock that is only installed goes on by itself, so a slow computer would change the result. Each step is checked one millisecond before its time and at its time.

How a trace is proved, and what only a person can check: [java-visualizer.md](java-visualizer.md).

## Assignments

`scripts/assignments.ts` makes small programs, and `scripts/verify-assignments.ts` compares them with JDK 8. No program says what it should print. JDK 8 decides that.

- Every type of field and array, with and without an object: simple, nested, chained, inherited, `+=`, `++`, the value of an assignment, a right side that prints or throws, bad indexes, wrong kinds, constructors, inner and anonymous classes, static fields through `null`.
- Calls of private, final and normal methods through `null`, method references, and `throw` with and without an exception.
- Each program does its work twice: inside `try`, `catch` and `finally`, where it prints the exception and its line, and then without them.
- `SEED=7 RANDOM=300` adds other random programs, `ONLY=<text>` picks some, `LIST=1` names every difference. A difference is "no answer", "wrong result" or "wrong line".
- With the launcher before Phase 3.2A.1, the first 764 programs had 512 wrong lines on JDK 8. What it reports in the browser: [java-execution.md](java-execution.md#null).

`npm run ui` has three checks with real Java about marks: a class that forgets `new` for its array, a write to a field of `null`, a private method of `null`, a `throw` of `null`, and right code. In practice, in a study session and in an exam, graded at once and later, each wrong program is one wrong answer and right code stays right.

## The prototype for live events

- `prototype/live-tracing/source.test.ts`, part of `npm test`: which answers of Java become a trace, and that the app does not use the prototype.
- `node prototype/live-tracing/verify.ts`: every supported program on JDK 8, under the debugger and in the browser, with planted mistakes and random programs. What it compares: [live-tracing-prototype.md](live-tracing-prototype.md). Needs JDK 8, Playwright and the network, so it is not in CI.

## Rules

- Do not weaken or delete a test to get a green result.
- A known defect gets a test that describes it, with the phase that will fix it.
- A new interface text without Arabic fails `npm test`.
- Report PASS, FAIL, PARTIAL, BLOCKED or NOT TESTED, and only what really ran.

## Not covered

Safari and Firefox, real phones, screen readers, printing. CI runs `verify`, `test` and `build`. It does not run the browser checks, because Playwright is not a dependency of the project.
