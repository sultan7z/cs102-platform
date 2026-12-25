# Skills inventory

State on 25 December 2026, Claude Code 2.1.358.

## Custom skills, in the repository

All in `.claude/skills/<name>/`, Markdown only, written for this project.

| Skill | Purpose | Files |
|---|---|---|
| `java2-tutor` | Live teaching with a hint ladder | `SKILL.md`, 2 references, `evals.md` |
| `java2-exam-generator` | Questions, mock exams, rubrics, past paper analysis | `SKILL.md`, 2 references, `evals.md` |
| `java2-code-reviewer` | Assessment of student Java code | `SKILL.md`, 2 references, `evals.md` |
| `java2-visualizer` | Program execution and memory pictures | `SKILL.md`, 2 references, `evals.md` |
| `java2-adaptive-learning` | Mastery estimates, plans, recommendations | `SKILL.md`, 2 references, `evals.md` |
| `java2-course-builder` | Curriculum and coverage | `SKILL.md`, 1 reference, `evals.md` |
| `java2-teaching-explainer` | Interactive lessons and pages | `SKILL.md`, 2 references, `evals.md` |
| `java2-testing-engineer` | Test cases, app tests, JUnit 5 | `SKILL.md`, 2 references, `evals.md` |

The last three replace the external skills Course Builder, Teaching Explainer and Java Unit Testing. They were written from scratch. See [SECURITY_AUDIT.md](SECURITY_AUDIT.md).

## Official Anthropic skills

Source: <https://github.com/anthropics/skills>, commit `719bc4d770751e89b8937629f83a2f87bcdef070`. Installed as two plugins at project scope.

| Skill | Plugin | Use here |
|---|---|---|
| `frontend-design` | example-skills | Look and layout |
| `theme-factory` | example-skills | Colours and type for light and dark mode |
| `webapp-testing` | example-skills | Browser checks |
| `web-artifacts-builder` | example-skills | Prototypes outside the repository only |
| `skill-creator` | example-skills | Creating and testing skills |
| `pdf`, `pptx`, `docx`, `xlsx` | document-skills | Course files and question banks |

The `example-skills` plugin also contains `algorithmic-art`, `brand-guidelines`, `canvas-design`, `doc-coauthoring`, `internal-comms`, `mcp-builder` and `slack-gif-creator`. A plugin installs as a whole. This project does not need them.

## Not installed

| Skill | Reason |
|---|---|
| `johnbr0phy/course-builder` | No third-party skills. It also has no licence, and tells Claude never to show code |
| `rlfordon/teaching-explainer` | No third-party skills |
| `mavka-ai/unit-tests-skills` | No third-party skills |
