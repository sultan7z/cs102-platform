# Educational principles

These rules apply to everything a student sees. The skills say how to apply them.

| Principle | Rule | Where in the app | Skill |
|---|---|---|---|
| Active recall | Answer first, then see the solution | Quiz, traces, bugs | `java2-teaching-explainer` |
| Retrieval practice | Each lesson brings back an earlier idea | `check`, `quiz` | `java2-teaching-explainer`, `java2-exam-generator` |
| Spaced repetition | Mistakes return after 1, 3, 7 and 14 days | `src/lib/review.ts` | `java2-adaptive-learning` |
| Mastery learning | Prerequisites first | `suggest` in `src/lib/progress.ts` | `java2-adaptive-learning`, `java2-course-builder` |
| Interleaving | Mix topics that are easy to confuse | Exam mode | `java2-adaptive-learning` |
| Adaptive difficulty | One level up or down | Planned | `java2-adaptive-learning` |
| Error-based learning | Every wrong option stands for a real misconception | `why`, `mistakes`, `bugs` | `java2-exam-generator` |
| Deliberate practice | One narrow skill with immediate feedback | Problems with tests | `java2-testing-engineer` |
| Cognitive load | One new idea at a time, no decoration | `sections` | `java2-teaching-explainer` |
| Worked examples, then less support | Example, gap, blank task | `example`, `starter` | `java2-teaching-explainer` |

## Hints

Five levels: concept, Java feature, algorithm, partial code, full solution. The app stores three hints and a solution, so `hints[0]` covers levels 1 and 2, `hints[1]` level 3, `hints[2]` level 4, and `solution` level 5. The solution is always the student's decision.

## Language

Explanations are in simple Arabic and English with the same meaning. Technical terms, code, exercise text and output stay in English, because the course and its exams use them.

## Feedback

Feedback names what happened, the cause and the next step. It judges code, never the person. Praise is specific or left out.

## Honesty

- Mastery, readiness and code scores are estimates from practice, not predicted grades.
- Memory pictures are models. Real JVM behaviour can differ.
- Exam formats are assumptions until course material shows them.
- The thresholds and intervals are design choices that can be tuned. They are not proven optimal values.
- We do not sort students by "learning style". Everyone gets text, code and activity.
