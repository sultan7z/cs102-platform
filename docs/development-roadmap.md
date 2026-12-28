# Roadmap

Each phase starts only after the owner approves it. Details of every phase: [SPECIFICATION.md](SPECIFICATION.md), section 26.

| Phase | Content | State |
|---|---|---|
| 0 | Audit, skills, architecture | Done |
| 1 | Design, navigation, both languages and themes, workspace, all screens | Done, reviewed |
| 1.1 | Corrections after the review: safe backups, failures of Java | Done, reviewed |
| 2 | Mastery, advice, study sessions, repeats, readiness | Done, reviewed |
| 3.1 | Visualizer with variables, stack and heap, for 16 recorded programs | Done, reviewed |
| 3.2A | Prototype: events from programs that run in the browser, and the choice of the way | Done, reviewed. Accepted as a proof that it is possible, not for the app |
| 3.2A.1 | Java that runs in the app: `null` in assignments, private calls and `throw`, and the line of an exception | Done, waits for review |
| 3.2A.2 | Memory that every compile leaves in the page. See below | Not started |
| 3.2A.3 | Objects that library methods make, in the tracer. See below | Not started |
| 3.2B | The same for the examples of the site, inside the app | Proposal below, not started |
| 3.3 | Programs written by the student, with a list of supported Java | Not started |
| 4 | Richer lessons, problem bank, Arabic explanations | Not started |
| 5 | Stricter exams and reports | Not started |
| 6 | Trends, heatmaps, achievements | Not started |
| 7 | Optional AI tutor without sending data | Not started |
| 8 | Safari, screen readers, final checks | Not started |

## Dates that matter

Quiz 1 is on 6 January 2027, Major Exam 1 on 16 January. Suggested order:

1. Review and release Phases 1, 1.1 and 2 with enough days before the quiz, or wait until after it. A new look one day before an exam helps nobody.
2. A small content update for the high-priority Quiz 1 gaps in [curriculum-map.md](curriculum-map.md). It is content only and independent of Phase 2.

## Phase 3.2A.2: memory after many compiles

Compiling in CheerpJ leaves memory in the page that nothing gives back. Running a program does not. Measured by the independent review in Chromium, after a forced garbage collection:

| State | Memory |
|---|---:|
| Warm | 31.9 MB |
| 50 more runs without compiling | 33.6 MB |
| 50 more compiles | 74.0 MB |
| 100 more compiles | 108.2 MB |
| Java closed and its frame removed | 1.6 MB |

Own measurements show the same: 0.62 MB for each compile, in a straight line up to 800, with and without the tracer. So a new Java from time to time would be a cure. A plan must answer these questions first:

- When is it safe to start again? Never while something compiles or runs, while an exam is graded, or while requests wait.
- What happens to a program that is compiled already and will run again?
- What does a run see that is cancelled, or that waits during the change?
- How much memory does a phone allow, and how long does the new start take there?

## Phase 3.2A.3: objects that the library makes

`"ab".toCharArray()` and `"a,b".split(",")` pass the check of the tracer and then stop with an internal error ([live-tracing-limitations.md](live-tracing-limitations.md#gap-objects-that-the-library-makes)). Either the tracer learns to follow these objects, or it refuses them before the run with a clear reason. All other accepted library methods need the same review. Until then nobody may say that all Java that is not supported is refused before it runs.

## Known differences of Java in the browser

Found in Phase 3.2A.1 and **not corrected**. Both change only the lines of a stack trace, not what a program does. `scripts/verify-assignments.ts` runs them, and says when one of them is gone.

| Program | JDK 8 | In the app |
|---|---|---|
| An exception that is made on one line and thrown on another | The trace has the place of `new` | The trace has the place of `throw`, also on JDK 8 with the launcher |
| `Main::method` used with `null`, and the first line of the trace is printed | The line of the student | A line of the lambda without a number |

## Proposal for Phase 3.2B

Needs approval. In this order, each with the proof of `verify.ts`:

1. Phases 3.2A.2 and 3.2A.3 first.
2. A small entry in the launcher for prepared classes, instead of reflection.
3. Values that wait in a call: `new Item(a++)`. Needs a change in the engine of the player.
4. More Java, one group at a time: static fields, inheritance and dispatch, `throw` and `try`, `&&` and `||`, for-each. Goal: all 16 examples of the site give their recorded trace.
5. Safari and Firefox, and one real phone. Before anything is shown to students.
6. Then a page for prepared examples with values that the student can change. Still no free code. That is Phase 3.3.

## Moved out of Phase 1 on purpose

Attempt history with old code versions, own notes in lessons, a page with all problems and filters, marking exam questions, Run and speed in the trace player of the exercises. The visualizer has them.
