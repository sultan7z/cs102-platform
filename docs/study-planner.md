# Study sessions

"Study now" builds a session for 10, 15, 30, 45, 60 or 90 minutes, or any time from 5 to 180. `src/lib/session.ts`, screens in `src/pages/StudyPage.tsx`.

## The plan

1. **Repeat what is due**, at most 35% of the time.
2. For the most useful concepts, in the order of the [recommendations](recommendation-engine.md): a weak prerequisite, the part of the lesson if it was not read or goes badly, one trace, one bug, one problem.
3. **Final check**: two questions, from different topics if possible.

A problem is planned only when its time fits. All steps are real exercises of the course. The plan is shown before the start. A session can also start from one concept on the Skills page.

The minutes are estimates (question 1, trace 4, bug 3, lesson part 3, problem 8, 12 or 20). The app never promises that a session ends in time.

## During a session

- Skip, pause and end are always visible. Pause only leaves the page.
- Every answer and every step is saved at once. After a reload, or on another day, the session goes on at the first open step. An answered step is not asked again.
- Only one session is open. A new one ends the old one.
- A problem that was solved before starts from an empty file. The old code stays.
- Answers count like all others, for mastery and for repeats.

## The end

The summary counts only what was answered: exercises, right, code alone, code with help, active time, concepts, what still needs work, and the next step. Skipped steps are listed as skipped. The last 40 sessions are kept.

Tested in `src/lib/learn.test.ts` (plans for all invented students and lengths) and `npm run ui` (pause, reload, skip, end, empty session, answers).
