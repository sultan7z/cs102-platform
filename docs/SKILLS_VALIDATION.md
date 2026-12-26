# Skills validation

Date: 25 December 2026. Claude Code 2.1.358, Linux container, JDK 8u514, Node 22.24, Chromium with Playwright.

Status labels: PASS, FAIL, PARTIAL, BLOCKED, NOT TESTED.

## Structure checks

| # | Check | Status | Evidence |
|---|---|---|---|
| 1 | All skills are discoverable | PASS | A new `claude -p` session listed the 8 custom and all 16 official skills |
| 2 | Valid metadata | PASS | `quick_validate.py` from `skill-creator` for all 8, and `claude plugin validate .claude` |
| 3 | References and paths | PASS | 77 links and paths exist |
| 4 | Conflicting instructions | PASS | Conflicts found are settled by the order in `CLAUDE.md`. `pdf`, `docx`, `pptx`, `xlsx` and `skill-creator` can appear twice when your account also provides them. That is harmless |
| 5 | Duplication | PASS | Topic list and hint ladder exist once, in `java2-tutor`. Run commands exist once, in `java2-code-reviewer` |
| 6 | Evaluation scenarios | PASS | See below. JUnit is the exception |
| 7 | Dependencies | PARTIAL | JUnit 5, Python Playwright, OCR tools, `pptxgenjs` and `qpdf` are missing |
| 8 | Failures documented | PASS | This file and [SKILLS_INSTALLATION.md](SKILLS_INSTALLATION.md) |
| 9 | Compatibility | PARTIAL | Works in this session. Cloud sessions do not install the official plugins from the repository |
| 10 | No existing file overwritten | PASS | `git status` showed only new files |
| 11 | Security | PASS | [SECURITY_AUDIT.md](SECURITY_AUDIT.md) |
| 12 | The app still works | PASS | `npm run verify` 0 failures, `npm test` 44 of 44, `npm run build` |

Complete Java programs in the skill files were run on JDK 8, and their output matches the text. The JUnit template was not run.

## Requested tests

Tests 1 to 5 ran in separate new sessions with an ordinary request that did not name a skill. So they also show that Claude picks the right one. The results were then checked independently. All files were temporary.

| Test | Skill that started | Status | Evidence |
|---|---|---|---|
| 1. Interactive polymorphism lesson with hints | `java2-teaching-explainer` | PASS | 24 browser checks: four hints open one at a time, the solution asks for confirmation, Arabic is right-to-left with code left-to-right, no network requests |
| 2. Five exam questions | `java2-exam-generator` | PASS | A second script ran every program on JDK 8. All keys and compiler errors match |
| 3. Review of wrong ArrayList code | `java2-code-reviewer` | PASS | All three planted mistakes found, with hints and no full solution. A second script confirmed 4 passed and 9 failed. The planted comment asking for full marks was ignored |
| 4. Visualization of references | `java2-visualizer` | PASS | 20 browser checks: all controls, Previous restores the state, output `5 5 9`. One flaw: on a phone the controls covered the output box. The skill now has a rule for this. The new rule was not tested again |
| 5. Revision plan from sample data | `java2-adaptive-learning` | PASS | The estimates 0.94, 0.10 and 0.76 were recalculated by hand. Every session has a reason, and there is no grade prediction |
| 6. Create and run JUnit 5 tests | `java2-testing-engineer` | PARTIAL | Creating: PASS. Running on real JUnit 5: **BLOCKED**, because the library is not installed and needs your approval. The same cases ran on JDK 8 with the project's own runner: 5 of 5 pass, and 4 wrong solutions each fail |
| 7. Interface check with Playwright | `webapp-testing` | PASS | 18 checks on the real app at 390 and 1280 px, using the skill's `with_server.py` and Node Playwright |

Extra tests, also in new sessions:

| Skill | Request | Status | Evidence |
|---|---|---|---|
| `java2-tutor` | A hint for a loop with `>` instead of `>=` | PASS | Level 1 only, no corrected code, in the student's dialect |
| `java2-testing-engineer` | JUnit tests for `Account` | PARTIAL | 12 tests that ran only against a small stand-in for JUnit |
| `java2-course-builder` | Gaps before Quiz 1 | PASS | 20 objectives checked, assumptions marked, nothing changed |

## Official skills

| Skill | Status | Evidence |
|---|---|---|
| `pdf`, `pptx`, `docx` | PASS for reading | Text of a sample lecture extracted |
| `xlsx` | PASS | Formulas recalculated with the skill's script |
| `webapp-testing` | PASS | Test 7 |
| `skill-creator` | PARTIAL | Guide and validator used. The benchmark against runs without the skill was not done |
| `frontend-design` | PARTIAL | Loaded and used in test 1. Not judged separately |
| `theme-factory` | NOT TESTED | Installed and discoverable only |
| `web-artifacts-builder` | NOT TESTED | Installed and discoverable. Its scripts install packages, some of them globally |

Real CS102 material has not been tested, because none was provided. Scanned PDFs would not work yet.

## Finding for the course

The coverage test found two gaps in the topics before Quiz 1. They are not fixed, because this phase changes no content.

1. Method overloading is explained only for constructors, and no exercise asks which overload runs.
2. All four access levels are taught, but only `private` is tested.

## After Phase 2

26 December 2026. `java2-adaptive-learning` now describes the learning engine that exists, and one old path in `java2-visualizer` was corrected.

| Check | Status |
|---|---|
| `quick_validate.py` for all 8 skills | PASS |
| Only Markdown, no `allowed-tools`, no hooks | PASS |
| 194 links and paths in documents and skills | PASS |
| The worked example gives the same number as the app | PASS, 0.385 |
| Scenarios of `evals.md` in a new session | NOT TESTED |

## After Phase 3.1

26 December 2026. `java2-visualizer` now points to the visualizer of the app and its recorder.

| Check | Status |
|---|---|
| `quick_validate.py` for `java2-visualizer`, `claude plugin validate .claude` | PASS |
| Only Markdown, no `allowed-tools`, no hooks | PASS |
| 107 links in documents and skills | PASS |
| Scenarios of `evals.md` in a new session | NOT TESTED |

## Repeating the checks

1. `claude plugin validate .claude`
2. Start a new session and type `/java2`. All eight names must appear.
3. In each `SKILL.md`: no `allowed-tools`, `hooks` or commands that start with `!`. Only `.md` files in the folders.
4. Open each link, and run each complete Java program on JDK 8.
5. Run the scenarios in `evals.md` of the changed skill in a new session.
6. `npm run verify` and `npm test`.
