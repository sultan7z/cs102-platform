# Plan of the first version

History of the app before JavaLab. Current structure: [architecture.md](architecture.md). Next phases: [development-roadmap.md](development-roadmap.md).

## Phases

1. **Java execution proof** (done). See [java-execution.md](java-execution.md).
2. **Quiz 1, 6 January 2027** (done). App shell, topics 1 to 4, tracing, find-the-bug, editor, Quiz 1 preset, dashboard countdown, export and import. Deploy to GitHub Pages.
3. **Major Exam 1, 16 January 2027** (done). Topic 5, Major 1 preset, mistakes notebook with spaced repetition.
4. **The rest** (done). Topics 6 to 10, collection chooser, class diagrams, project checklist, grade calculator, Quiz 2, Major Exam 2 and final presets.

## Structure

- React, TypeScript and Vite. A small service worker (`src/sw.js`) caches the app. Progress is in IndexedDB.
- `content/course.ts` sets topic order, weeks, dates, weights and exam defaults. Each topic has its own folder with lessons, questions, traces, bugs and problems, explained in English and simple Arabic.
- `npm run record` compiles and runs every Java program on JDK 8 and writes the results to `content/recorded`. It fails if a quiz answer, trace step, bug or solution disagrees with real Java. `npm run verify` checks the same thing without writing, and runs before every deployment.
- Class diagrams are never drawn by hand. `java/diagram/ClassInfo.java` reads the compiled classes, and the recorder saves the result.
- Lessons, tracing and quizzes work offline. Running code needs a connection, and the app says so.

## Assumptions, editable in the app

- Exam formats and coverage are not in the syllabus. Presets start from the topics scheduled before each date. Points are also an assumption: 1 for a question or bug, 2 for a trace, 4 for a code problem, with part marks for traces and tests passed.
- The syllabus gives the two quizzes 10% and the two major exams 30% together. The grade calculator splits both equally.
- Exceptions, file I/O and lambdas are labelled "confirm timing with instructor".
- The layout is designed for a phone first. From 1024 px the tabs become a side bar. With a mouse, code pages show the task, the code and the result together. Tablets keep the phone editor, because their keyboard covers half the screen.
- The mistakes notebook is worked out from the saved answers in `src/lib/review.ts`, so it needs no storage of its own and older answers count too.
