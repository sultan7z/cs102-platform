# Repository audit

State before Phase 1, checked in the code and by running it on 25 December 2026. "Status" is the state after Phase 1.

## Baseline

| Check | Result |
|---|---|
| `npm test` | PASS, 44 of 44 |
| `npm run build` | PASS, with a warning about a chunk over 500 kB |
| `npm run verify` | PASS, 1501 programs on JDK 8, 0 failures |
| Content | 10 topics, 59 lesson sections, 103 questions, 51 traces, 42 bugs, 83 problems, 10 collection questions, 5 exam presets |

## Blocker

None.

## High

**H1. A topic counts as ready although no code was written.**
Evidence: `WEIGHTS` and `READY` in `src/lib/progress.ts`. Lesson 1, questions 3, traces 4, bugs 2 and problems 6 make 16. Everything except problems is 10 of 16, which is 62.5%, and `READY` is 60%.
Behaviour: the dashboard then recommends the next topic.
Impact: the exams ask for written code. The student is told to move on without that skill.
Correction: Phase 2, see [mastery-engine.md](mastery-engine.md).
Verification: `src/lib/progress.test.ts`, "progress without writing any code", documents all 10 topics.
Status: **open on purpose**. The screens now say "finished work, not an expected grade" and show the five parts separately, so empty code bars are visible.

## Medium

| Id | Finding and evidence | Impact | Correction | Status |
|---|---|---|---|---|
| M1 | Import replaced everything after one question, without mentioning a backup (`SettingsPage.tsx`) | Progress can be lost by mistake | The question now names the risk. Automatic copy: Phase 2 | Partly fixed |
| M2 | Interface only in English and only dark | Harder for an Arabic reader, hard to read in sunlight | Arabic, right-to-left, light theme | Fixed, `npm run ui` |
| M3 | Answer groups had `radio` roles without arrow keys (`Question.tsx`) | Unexpected with keyboard and screen reader | Arrow keys | Fixed, `npm run ui` |
| M4 | Arabic explanations use Arabic terms (الكائن، الصنف، الدالة) in 353 of 1120 texts, while the rule is Arabic with English terms | The words on the exam are different from the words in the explanation | Review with java2-teaching-explainer: Phase 2 | Open |
| M5 | Quiz 1 topics have gaps, see [curriculum-map.md](curriculum-map.md) | Missing practice | Content work, before 6 January if approved | Open |
| M6 | One 1.09 MB main file | Every change downloads the whole course again | Course content is its own file | Fixed. Loading by topic: open |
| M7 | The new interface was not opened in Safari. The Java runner itself worked on a phone before, see [java-execution.md](java-execution.md) | Layout or keyboard problems could stay unseen | Open the main screens on a real phone | NOT TESTED |

## Low

| Id | Finding | Status |
|---|---|---|
| L1 | Exam page showed an empty "Later" sentence, because every topic exists | Fixed |
| L2 | Class diagram arrows had fixed colours | Fixed |
| L3 | Every page had the same browser title | Fixed |
| L4 | Two open tabs do not see each other's changes. Each answer is still saved | Open |
| L5 | IndexedDB `blocked` events are not handled. It matters only when the version changes | Open, before the first migration |
| L6 | Import does not check `kind` of an answer. An unknown one is ignored | Open |

## Recommendations

- Browser checks in CI. `npm run ui` needs Playwright, a new development dependency that needs approval.
- An Arabic web font. Now the system font of the device is used.

## What was good and stayed

Real `javac 8` with explained errors, recorded output from a real JDK 8 for every program, the exam timer that survives a reload, a deployment that stops when a program differs, and progress that is calculated from saved answers and not stored as a number.
