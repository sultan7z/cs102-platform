# Changelog

## Unreleased: Phase 1.1, corrections after the independent review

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

## Unreleased: Phase 1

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
