# Plan

## Phases

1. **Java execution proof** (this phase). See [java-execution.md](java-execution.md).
2. **Quiz 1, 6 January 2027.** App shell, topics 1 to 4, tracing, find-the-bug, editor, Quiz 1 preset, dashboard countdown, export and import. Deploy to GitHub Pages.
3. **Major Exam 1, 16 January 2027.** Topic 5, Major 1 preset, mistakes notebook with spaced repetition.
4. **The rest.** Topics 6 to 10, collection chooser, class diagrams, project checklist, grade calculator, remaining presets.

## Structure

- React, TypeScript and Vite, installable as a PWA. Progress in IndexedDB.
- `content/topics.json` sets topic order, weeks and exam coverage. One folder per topic holds lessons, problems, traces and bugs as data, each explanation in English and simple Arabic.
- Every Java example, solution, test and trace is a real `.java` file. `npm run verify:java` compiles and runs all of them with JDK 8 and records trace output, so answers cannot be typed by hand.
- Lessons, tracing and quizzes are cached for offline use. Running code needs a connection, and the app says so.

## Assumptions, editable in the app

- Exam formats and coverage are not in the syllabus. Presets start from the topics scheduled before each date.
- Exceptions, file I/O and lambdas are labelled "confirm timing with instructor".
