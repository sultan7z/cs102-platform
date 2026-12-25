# Project vision

JavaLab is a personal Java II learning platform for CS102. It should take the student from reading code to designing classes with confidence, and prepare for each assessment without promising a grade.

The app in this repository is the starting point. JavaLab grows from it, because the course content, the Java runner, the exam mode and the revision system already exist and are verified against JDK 8.

## Requirements and current state

Checked in the code on 25 December 2026.

| Requirement | State | Now | Gap |
|---|---|---|---|
| Personalized dashboard | Have | Countdown, next step with a reason, grades | - |
| Interactive chapters | Partly | Lesson, checkpoints and practice for 10 topics | Sections are mostly for reading |
| Java editor | Have | CodeMirror with Java | - |
| Real compilation and execution | Have | OpenJDK 8 `javac` on CheerpJ, in the browser | Needs a connection |
| Isolated execution | Have | Runs in the student's own browser, with a time limit | - |
| Automated grading | Have | Output tests, part marks | No score for design or readability |
| Hidden test cases | Missing | All tests are visible | On a static site they can be unshown, not secret |
| Java visualizer | Partly | Line by line with output, generated class diagrams | Variables, stack, heap, Run, Restart, speed |
| Practice problems | Have | 8 to 10 for each topic | - |
| Exam simulator | Have | Five timed presets with reports | Formats are assumptions |
| Revision system, mistake notebook | Have | 1, 3, 7, 14 days | Grouping by misconception |
| Progress analytics | Partly | Topic progress, exam reports | Time, hint use, retention |
| Daily goals, achievements | Missing | - | Must reward learning, not clicks |
| Optional AI tutor | Missing | - | Separate module, off by default |
| Dark and light mode | Partly | Dark only | Light theme |
| Arabic and English, RTL and LTR | Partly | Explanations in both | The interface is English only |
| Local-first storage | Have | IndexedDB, export and import | - |
| Offline | Partly | Lessons, questions, traces | The CheerpJ licence does not allow self-hosting for free |

## Ideas to learn from

These are principles, not designs to copy. JavaLab keeps its own look and wording.

| Source | Idea | Here |
|---|---|---|
| LeetCode | Clear task, immediate test results | Problems |
| Duolingo | Short daily sessions, spaced review | Today page and notebook |
| Codecademy | Learn and type in the same place | Editor inside lessons |
| Brilliant | Predict and discover before the rule | Traces and lesson checkpoints |
| JetBrains Academy | Larger work in steps | Course project planner |

## Fixed decisions

- The core needs no account, no server and no paid AI.
- AI features are optional modules. Without them nothing breaks.
- Claude Code skills are development tools and never a runtime dependency.
- Progress stays on the device, unless the student exports it.

## Recommended stack

Keep React, TypeScript, Vite, CodeMirror, IndexedDB and CheerpJ. A framework change would cost weeks and give the student nothing. Possible additions, each needing approval:

| Addition | Why | When |
|---|---|---|
| `@playwright/test` | Repeatable browser tests of the main journeys | Before larger interface changes |
| JUnit 5 console jar (development only) | Classic unit tests, as in many Java courses | When JUnit exercises are wanted |
| An axe accessibility check (development only) | Finds contrast and label errors | With the light theme |

## Suggested order for Phase 1

This is a proposal and needs approval.

1. **Before Quiz 1 on 6 January 2027**: small and safe improvements only, such as more practice for topics 1 to 4.
2. Visualizer: record variables, stack and heap on JDK 8, then a player with Run, speed and inspection.
3. Light theme, and an Arabic interface with right-to-left layout.
4. Better analytics: hint use, misconception groups, explained recommendations.
5. Daily goals and achievements.
6. Optional AI tutor.
