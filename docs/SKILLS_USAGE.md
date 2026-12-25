# Using the skills

Claude picks a skill from your request. You can also name it: `/java2-tutor`.

| You say | Skill | You get |
|---|---|---|
| «اشرح لي الفرق بين overloading و overriding» | `java2-tutor` | A short explanation, a program and a question |
| «عطني تلميح» | `java2-tutor` | The next hint level only |
| «عطني الحل كامل» | `java2-tutor` | The full solution, explained |
| «صحح لي هذا الكود» with the task and the code | `java2-code-reviewer` | Score, failing tests, causes, hints |
| «سو لي اختبار تجريبي لـ Major Exam 1» | `java2-exam-generator` | Paper, key and rubric |
| «وش أذاكر هذا الأسبوع؟» with exported progress | `java2-adaptive-learning` | A plan with reasons |
| "Show me what happens in memory" | `java2-visualizer` | A step-by-step picture |
| "Make the generics lesson clearer" | `java2-teaching-explainer` | A changed lesson in both languages |
| "Add these slides to the course" | `java2-course-builder` | A coverage table and a plan to approve |
| "What cases am I missing?" | `java2-testing-engineer` | A list of cases |

## Who does what

| If the task is | Use | Not |
|---|---|---|
| Teaching you now | `java2-tutor` | `java2-teaching-explainer`, which writes content |
| Deciding what the course contains | `java2-course-builder` | `java2-teaching-explainer`, which writes one lesson |
| Tests for an exercise | `java2-testing-engineer` | `java2-code-reviewer`, which uses tests to assess you |
| How a program runs | `java2-visualizer` | `dataviz`, which draws charts of numbers |
| How a page looks | `frontend-design` | The `java2` skills, which decide what it teaches |

## Better results

- For a code review, include the exact task text. Without it Claude cannot tell wrong from different.
- For exam style, give at least two or three past papers. Do not commit them, because the repository is public.
- For a study plan, export your progress in the app under Settings, and say how many minutes you have each day.

## Changing a skill

1. Use `skill-creator`. Keep the skill in Markdown, without scripts and without `allowed-tools`.
2. Run the scenarios in the skill's `evals.md` in a new session.
3. Repeat the checks in [SKILLS_VALIDATION.md](SKILLS_VALIDATION.md), and update the inventory.
