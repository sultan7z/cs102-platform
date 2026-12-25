# cs102-platform

A mobile-first study app for CS102: Computer Programming II (Java OOP).

- [Plan](docs/plan.md)
- [How Java runs in the browser](docs/java-execution.md)

## What works now

Topics 1 to 5 (CS101 review, 2D arrays, class design I and II, inheritance I), each with a lesson, 10 questions, 5 output traces, 4 bugs and 8 code problems. Real Java 8 in the browser, timed Quiz 1 and Major Exam 1 presets with a weak topics report, and a mistakes notebook that brings each mistake back after 1, 3, 7 and 14 days. Later topics and exams follow the [plan](docs/plan.md).

Lessons, questions, traces and bugs work offline. Running Java needs a connection.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app locally |
| `npm run verify` | Run every program in `content/` on JDK 8 and compare it with the recorded output |
| `npm run record` | Same, but save the new output. Read the diff before you commit it |
| `npm run record -- inheritance-1` | Only the named topics, which is quicker while writing content |
| `npm test` | Unit tests |
| `npm run browser` | Compare Java in the browser with JDK 8 |

`verify` and `record` need a full JDK 8. Set `JDK8_HOME` if it is not in the default Ubuntu folder.
