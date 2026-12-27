# Roadmap

Each phase starts only after the owner approves it. Details of every phase: [SPECIFICATION.md](SPECIFICATION.md), section 26.

| Phase | Content | State |
|---|---|---|
| 0 | Audit, skills, architecture | Done |
| 1 | Design, navigation, both languages and themes, workspace, all screens | Done, reviewed |
| 1.1 | Corrections after the review: safe backups, failures of Java | Done, reviewed |
| 2 | Mastery, advice, study sessions, repeats, readiness | Done, reviewed |
| 3.1 | Visualizer with variables, stack and heap, for 16 recorded programs | Done, reviewed |
| 3.2A | Prototype: events from programs that run in the browser, and the choice of the way | Done, waits for review. Feasible with limits |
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

## Proposal for Phase 3.2B

Needs approval. In this order, each with the proof of `verify.ts`:

1. Two checks for `null` in `Guard`, because the published app has this fault too ([live-tracing-limitations.md](live-tracing-limitations.md)). Alone and first, with `npm run browser`.
2. A small entry in the launcher for prepared classes, instead of reflection.
3. Values that wait in a call: `new Item(a++)`. Needs a change in the engine of the player.
4. More Java, one group at a time: static fields, inheritance and dispatch, `throw` and `try`, `&&` and `||`, for-each. Goal: all 16 examples of the site give their recorded trace.
5. Safari and Firefox, and one real phone. Before anything is shown to students.
6. Then a page for prepared examples with values that the student can change. Still no free code. That is Phase 3.3.

## Moved out of Phase 1 on purpose

Attempt history with old code versions, own notes in lessons, a page with all problems and filters, marking exam questions, Run and speed in the trace player of the exercises. The visualizer has them.
