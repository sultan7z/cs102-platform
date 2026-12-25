# cs102-platform

A mobile-first study app for CS102: Computer Programming II (Java OOP).

**[Open the app](https://sultan7z.github.io/cs102-platform/)**

- [Architecture and all documents](docs/architecture.md)
- [Roadmap](docs/development-roadmap.md)
- [How Java runs in the browser](docs/java-execution.md)

## What is in it

- All 10 course topics. Each has a lesson, a quiz, output traces, find-the-bug questions and 8 to 10 code problems with tests, hints and a solution that stays locked until you have tried.
- Real Java 8 in the browser, with every compiler error explained in simple words.
- A timed preset for each of the five assessments, with a report about weak topics. Coverage and question counts can be edited.
- A mistakes notebook that brings each mistake back after 1, 3, 7 and 14 days.
- Class diagrams, a guide to choosing a collection, a grade calculator and a planner for the team project.
- Interface and explanations in English and simple Arabic, light and dark. Exercises and exams stay in English.
- No account and no tracking. Progress stays in the browser and can be exported.

Lessons, questions, traces and bugs work offline. Running Java needs a connection.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app locally |
| `npm run verify` | Run every program in `content/` on JDK 8 and compare it with the recorded output |
| `npm run record` | Same, but save the new output. Read the diff before you commit it |
| `npm run record -- inheritance-1` | Only the named topics, which is quicker while writing content |
| `npm test` | Unit tests |
| `npm run ui` | Check every screen in a real browser |
| `npm run browser` | Compare Java in the browser with JDK 8 |

`verify` and `record` need a full JDK 8. Set `JDK8_HOME` if it is not in the default Ubuntu folder.
