# Architecture

One rule comes before every other: **JavaLab is a static website that runs completely in the student's browser.** No backend, no account, no cloud database, no analytics, no API key, no paid service. Student answers and code never leave the device. A feature that breaks this rule is redesigned to work locally, or listed as a limitation.

## Overview

```
GitHub Pages (static files)
  index.html, JS, CSS, icons         cached by src/sw.js, works offline
  java/launcher.jar, javac8.jar      loaded only when code is run

Browser
  src/App.tsx          hash router, layout, theme and language
   |- src/ui/Shell     side bar, tabs, top bar, search
   |- src/pages/*      one file for each screen
   |- src/ui/*         parts used by several screens
   |- src/lib/store    state in memory, saved to IndexedDB
   |- src/lib/*        pure functions: learning engine, exam, stats, search
   |- src/visualizer/* plays recorded programs: state, playback, picture
   |- content/*        the course: lessons, questions, programs, recorded output
   '- src/java/*       talks to CheerpJ (Java in WebAssembly, from its own CDN)
```

The only outside server is CheerpJ's CDN. It delivers the Java runtime and receives no student code. See [java-execution.md](java-execution.md).

## Layers

| Layer | May use | Must not |
|---|---|---|
| `content/` | `content/types.ts` | Import from `src/` |
| `src/lib/` | `content/` | Render, except the small `i18n` provider |
| `src/java/` | `src/lib/`, `content/` | Turn a failure of Java into an answer |
| `src/ui/` | `src/lib/`, `src/java/` | Know about routes other than links |
| `src/visualizer/` | `content/`, `src/ui/`, `i18n` | Save anything, use `src/java/` or the learning engine |
| `src/pages/` | Everything above | Be imported by `src/ui/` |

Calculations live in `src/lib` as pure functions with tests. Pages only show them.

## Learning engine

```
attempts (IndexedDB)
  evidence    answers become observations, with the help they had
  mastery     concepts and topics: number, confidence, word
  review      repeats, with a limit for each day
  recommend   what comes next, and why
  learn       puts it together once for all pages
  session, readiness     used by their pages
```

Nothing of this is saved. `learn` remembers its last result, so pages share one calculation until an answer is added or a new day starts.

| About | Document |
|---|---|
| Concepts | [concept-taxonomy.md](concept-taxonomy.md) |
| What is saved | [learning-events.md](learning-events.md) |
| Mastery | [mastery-engine.md](mastery-engine.md) |
| Advice | [recommendation-engine.md](recommendation-engine.md) |
| Repeats | [spaced-repetition.md](spaced-repetition.md) |
| Sessions | [study-planner.md](study-planner.md) |
| Exams | [exam-readiness.md](exam-readiness.md) |

## Visualizer

Recorded events of real JDK 8 runs, and an engine that turns them into states. Loaded only when its page opens. Rules, events and how to add an example: [java-visualizer.md](java-visualizer.md).

**Live tracing (prototype, not published).** `prototype/live-tracing/` gets the same events from a program that runs in the browser. Only `npm run dev` serves it, and `src/` may not use it: [live-tracing-architecture.md](live-tracing-architecture.md).

`java/recorder/` and `scripts/traces.ts` make and check the recordings. They run only in development and are never part of the site.

## Routes

`#/` Today, `#/topics` Path, `#/t/<topic>` topic, `#/t/<topic>/<lesson|question|trace|bug|problem|play|guide>/<item>`, `#/review`, `#/review/today`, `#/exam`, `#/exam/<id>`, `#/skills`, `#/skills/<concept>`, `#/study`, `#/study/new/<concept>`, `#/study/run`, `#/study/<id>`, `#/visualizer`, `#/visualizer/<example>`, `#/project`, `#/diagrams`, `#/settings`. The part after `lesson` is a section number, so search can open one section. Old links still work.

## Layouts

| Width | Layout |
|---|---|
| Below 64rem (1024 px) | Tabs at the bottom. Exercises hide them and show their own action bar |
| From 64rem | Side bar (can be small), top bar with path and search |
| From 64rem with a mouse | Code workspace with three resizable panes |
| Visualizer from 64rem | Code and console beside memory and explanation, controls below. From 100rem three columns |
| Visualizer below 64rem | One view at a time: Code, Stack, Heap, Console, Explanation. The controls stay |
| Exam and focus mode | No side bar, no top bar |

## Languages

`src/lib/i18n.tsx` works like gettext: `t('English text {n}', { n })`. The English text is the key. Arabic is in `src/lib/ar.ts` (interface) and `content/arabic.ts` (course titles). `src/lib/i18n.test.ts` reads all source files and fails when a text has no Arabic, so a new text cannot be forgotten. Exercises, questions, code and the exam stay in English and left to right.

## Where the other documents are

The specification asks for some documents under names that already existed here in another form. They were kept, not copied.

| Asked for | Here |
|---|---|
| project-vision | [PROJECT_VISION.md](PROJECT_VISION.md) |
| skills-inventory, skills-validation | [SKILLS_INVENTORY.md](SKILLS_INVENTORY.md), [SKILLS_VALIDATION.md](SKILLS_VALIDATION.md) |
| educational-methodology | [EDUCATIONAL_PRINCIPLES.md](EDUCATIONAL_PRINCIPLES.md) |
| security | [SECURITY_AUDIT.md](SECURITY_AUDIT.md) |
| data-migration | [data-migration.md](data-migration.md), and the rules in [data-model.md](data-model.md) |
