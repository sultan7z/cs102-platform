# Project vision

JavaLab is a free, independent Java II learning platform for students of CS102. Everybody opens the same website and has an own progress on the own device, without an account. It should take a student from reading code to designing classes with confidence, and prepare for each assessment without promising a grade. It is not an official product of a university.

The app in this repository is the starting point. JavaLab grows from it, because the course content, the Java runner, the exam mode and the revision system already exist and are verified against JDK 8.

## Requirements and current state

Checked in the code on 25 December 2026, after Phase 2. The row about the visualizer was updated after Phase 3.1.

| Requirement | State | Now | Gap |
|---|---|---|---|
| Personalized dashboard | Have | Countdown, next step with a reason, mastery and finished work, study sessions, last 7 days, mistakes, grades | - |
| Interactive chapters | Partly | Lesson, checkpoints and practice for 10 topics | Sections are mostly for reading |
| Java editor | Have | CodeMirror with Java | - |
| Real compilation and execution | Have | OpenJDK 8 `javac` on CheerpJ, in the browser | Needs a connection |
| Isolated execution | Have | Runs in the student's own browser, with a time limit | - |
| Automated grading | Have | Output tests, part marks | No score for design or readability |
| Hidden test cases | Missing | All tests are visible | On a static site they can be unshown, not secret |
| Java visualizer | Partly | 16 recorded programs with stack, heap, references, console, explanations and predictions. Line by line with output in the exercises, generated class diagrams | Programs of the student |
| Practice problems | Have | 8 to 10 for each topic | - |
| Exam simulator | Have | Five timed presets with reports | Formats are assumptions |
| Revision system, mistake notebook | Have | Waits that follow the student, kinds of mistakes, grouping by concept | - |
| Progress analytics | Partly | Mastery of 90 concepts, readiness, exam reports | Trends over time |
| Daily goals, achievements | Partly | Daily goal | Must reward learning, not clicks |
| Optional AI tutor | Missing | - | Separate module, off by default |
| Dark and light mode | Have | Both, or as on the device | - |
| Arabic and English, RTL and LTR | Have | Interface and explanations in both. Exercises stay English | Explanations use many Arabic terms |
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
| `playwright` | Run `npm run ui` in CI. The script exists and uses the installed Playwright | When approved |
| JUnit 5 console jar (development only) | Classic unit tests, as in many Java courses | When JUnit exercises are wanted |
| An axe accessibility check (development only) | Finds contrast and label errors | When approved |

## Order

See [development-roadmap.md](development-roadmap.md).
