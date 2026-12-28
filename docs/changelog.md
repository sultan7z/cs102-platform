# Changelog

## Unreleased: Phase 3.2A.2, memory after many compiles

**Fixed**
- Every run of a program left 1 to 2 MB in the page, so a long session could fill the memory of a phone. After 249 compiles the page held 478 MB, now it is 86 MB.

**Behind it**
- `launcher.jar` has four classes of `javac` with a normal map in place of a weak one, 61 kB in place of 19 kB. What `javac` makes is the same, to the byte.
- `npm run browser` checks the memory. `npm run verify` compares the changed `javac` with the original.

**Data**
- Nothing changes in storage, points or the learning engine.

# On the site since 28 December 2026

## Phase 3.2A.1, `null` in the browser

**Fixed**
- Writing to a field of `null` mostly gave no answer, and the app reported that Java was lost. With a private field of a nested class it did nothing. It is now a `NullPointerException`, as in NetBeans.
- Writing an object into a `null` array did nothing, threw a wrong exception or gave no answer. A class that forgot `new` for its array could pass every test. It is now a `NullPointerException`.
- Calling a private method on `null` ran the method, so a wrong program could pass. `throw` with `null` gave no answer. Both are now a `NullPointerException`.
- An exception in the first statement after an `if`, `else`, loop or `case` named the line before it. A caught exception named the line of its `catch`. Both name the right line now.

**Behind it**
- `java/launcher` has new checks for `null` and a corrected order of its calls. `launcher.jar` is the only changed file of the site.
- 798 small programs compare assignments and other uses of `null` with JDK 8, and three new checks look at the marks they lead to.
- Two small differences in stack traces are known and not corrected, see [development-roadmap.md](development-roadmap.md).

**Data**
- Nothing new is stored. Points, mastery, readiness and the rules for exams are unchanged. Answers that were wrongly saved as right in the past look like all others and stay.

## Phase 3.2A, a prototype for live events

**Changed**
- The visualizer explains the end of a block apart from the printing, and says that a value is worked out before it is printed.

**Behind it**
- A prototype in `prototype/live-tracing/`, for development only. Programs report their own steps while they run in the browser. It is not part of the site.
- Found on the way: writing to a field of `null` gives no answer in the browser, and writing into an array of objects that is `null` is ignored. Corrected in Phase 3.2A.1.

**Data**
- Nothing new is stored. The way Java runs, exercises, mastery, readiness and exams are unchanged.

## Phase 3.1.1, a caught exception

**Fixed**
- "The path of an exception" said for one step that nothing leads to the exception any more, between `catch` and its variable. It now shows that the running call holds it, and the details say why this is not a variable.
- A long class name covered the name of its variable, and left the details on a phone.

**Behind it**
- A new check for every example: an object that nothing leads to is never reached again.
- The tests of the playback control the clock and no longer depend on the speed of the computer.

**Data**
- Nothing new is stored. The programs and their recordings are unchanged.

## Phase 3.1, the visualizer

**New**
- A page "Visualizer" with 16 small programs: copies and references, arguments, constructors, static fields, overriding and overloading, arrays, lists, recursion, exceptions.
- It shows the code, the open calls, the objects, the references between them, the output and why each step happens. Play, pause, forward, back, jump and five speeds. Every variable and object can be opened.
- Before important steps it asks what will happen. Answers are not saved and count for nothing.
- An own layout for phones, both languages, both themes, keyboard, offline.

**Behind it**
- Every step is recorded on a real JDK 8 and compared with its memory: `npm run traces`, also part of `npm run verify`.

**Data**
- Nothing new is stored. Exercises, mastery, readiness and exams are unchanged.

## Phase 2.1.3, tabs that open during an import

**Fixed**
- A tab that was opening or refreshing while another tab imported or restored something could show and export a mix of the old and the new progress. It now reads everything in one transaction.
- A tab can no longer miss the message about an import while it starts, and a slow load no longer forgets it.
- A backup file always has what is saved now. A tab with old progress gives no file and loads again, also in a browser without messages between tabs.
- A slow refresh can no longer hide an answer or code that came after it had started. They were saved, but not shown.
- Two tabs that open together after an update prepare the old data once and make one recovery copy.

**Data**
- Nothing new is stored.

## Phase 2.1.2, imports while Java works

**Fixed**
- An import or a restore while Java was still grading an exam or testing a problem: the late result no longer changes the new progress. Before, it could put a grade, an answer and old code into it.
- An exam that is not finished can not get a grade.

**Data**
- Nothing new is stored.

## Phase 2.1.1, exams that are graded later

**Fixed**
- When Java was not available at the end of an exam, the later grade used the help and the day of the grading. Now the help and the time of the end of the exam count. A solution opened after the end changes nothing, and one opened before it is not forgotten.
- Two tabs, or a crash between two steps, can no longer save an answer of an exam twice. A page that was left open can no longer open a closed exam again.

**Data**
- Two new optional fields: `help` in the problems of an exam, `graded` in answers. No migration.

## Phase 2.1, corrections after the independent review

**Fixed**
- A solution or hints that were open shortly before an exam no longer count as code without help. The marks of the exam stay, and the report explains it. The same rule holds in practice, sessions and repeats, also across midnight.
- Class design II and Inheritance II can be mastered without exercises from later topics.
- One exercise no longer makes a whole concept mastered or weak. Such a concept is "right, but few exercises", and the page says that this is a limit of the app.
- A recommended question opens exactly this question, also from a lesson or a guide, and also after a reload.
- Practising a solved problem again starts from an empty file, so it can count.

**New**
- Every open condition of a topic has a next step or a date. A topic on the way says what is missing.
- A page for links to exercises that do not exist.

**Data**
- One new optional field, `hinted`, in answers and drafts. No migration.

## Phase 2, learning engine

**New**
- Mastery for 90 concepts and 10 topics, separate from finished work, with the reason for every number and how sure it is. Page "Skills".
- One next step with a reason, other good steps, and "Not today".
- Study sessions for the time you have. Pause, skip, end, go on later, summary.
- Readiness for every assessment, with what is missing. It is not an expected grade.
- Own assessments, such as a lab test.
- Mistakes show what happened on each day, their kind and their concepts. Solved mistakes stay visible.
- Repeats of what went well, and of problems that were solved with help.
- Two open tabs see each other's answers.

**Changed**
- A topic no longer counts as ready without own code. The finished percentage is the same as before.
- Repeats come sooner after three misses, do not advance with help, and have a limit for each day.

**Fixed**
- A recovery copy is also saved when only settings were changed.
- An old tab can no longer write over restored progress.

**Data**
- Same database version and backup format. The first start saves a recovery copy. Backups of all earlier versions still work.

## Phase 1.1, corrections after the independent review

**New**
- Preview before an import or a restore, with the numbers of both sides and the date of the backup.
- Up to three recovery copies on the device, and "Restore previous progress" in Settings.
- Own messages for no connection, failed download, failed start, lost Java and internal errors, each with a button that runs the code again.

**Fixed**
- A damaged backup is refused completely, with the place of the error. Damaged settings from an earlier import no longer break a page.
- A failure of Java is no longer a wrong answer and no longer lowers an exam grade.
- A run no longer waits forever when Java is started again.
- Long topic titles in the side bar are complete.

**Changed**
- Arabic: larger small text and more room between lines. Each paragraph follows its own language.

**Not changed**
- Course content, ids, database version and backup format. Backups of all earlier versions still work.

## Phase 1

**New**
- JavaLab design: the course as a program with a pointer, in light and dark.
- Arabic interface with right-to-left layout. Exercises, code and exams stay English.
- Side bar and top bar on large screens, search (Ctrl K) for every topic, lesson part and exercise, shortcuts (?).
- Today: daily goal, last 7 days, solved problems, most open mistakes, last answers.
- Path: all topics and assessments in order, with learning goals and what each topic builds on.
- Code workspace: panes you can resize, focus mode, text size, Ctrl Enter.
- Lessons with a table of contents, mistakes by topic, progress in the exam bar.
- `npm run ui`, tests for backups, search, statistics, translations and contrast.

**Changed**
- Text says "finished work" and no longer suggests readiness for an exam.
- Import explains that it replaces everything.
- Course content is a separate file, so updates are smaller.

**Fixed**
- Empty sentence on the exam page, arrow keys in answers, fixed colours in diagrams, missing page titles.

**Not changed**
- Course content, ids, database and backup format, Java runner.

## Phase 0

Eight project skills, security audit, course documents, repository audit.
