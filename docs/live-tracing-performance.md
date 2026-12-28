# Live tracing: measurements

27 December 2026, Chromium 159 in a 4-core Linux container, through a proxy, development server. `node prototype/live-tracing/measure.ts`. Medians, 15 runs for each program, 3 starts of each kind. A phone was not measured and will be slower.

## Start

| | Empty cache | Second visit |
|---|---|---|
| Java is ready | 5.0 s | 1.5 s |
| First compile, with the reports | 3.7 s | 2.8 s |
| First run with events | 66 ms | 39 ms |
| From opening the page to the first trace | 8.4 s (8.1 to 9.8) | 4.3 s (4.2 to 4.3) |

Nearly all of it is CheerpJ and `javac`, as in ordinary exercises.

## One program, when Java is warm

| Program | Original: compile, run | Live: compile, add reports, run | Events | Size | Objects | Open calls | Class files |
|---|---|---|---|---|---|---|---|
| Primitive | 41, 5.6 ms | 54, 2, 6.5 ms | 10 | 1.1 kB | 0 | 1 | 728 → 795 bytes |
| Shared reference | 57, 6.4 ms | 53, 3, 8.4 ms | 16 | 2.0 kB | 1 | 2 | 1281 → 1656 |
| `factorial(4)` | 48, 4.8 ms | 53, 3, 9.3 ms | 30 | 3.7 kB | 0 | 5 | 860 → 951 |
| `factorial(6)` | 41, 4.6 ms | 44, 2, 7.0 ms | 42 | 5.2 kB | 0 | 7 | 861 → 952 |
| 450 rounds of a loop | 42, 6.5 ms | 42, 2, 28 ms | 1359 | 190 kB | 0 | 1 | 824 → 872 |

- Most of the difference in "compile" is noise. Three measurements gave different signs.
- Capturing costs about 16 µs for each event, from the last row, including the text and the check in the page. Reporting one value without an event costs 0.2 µs.
- Memory that stays in the page after each run: original 0.62 MB, live 0.63 MB. It comes from compiling in CheerpJ, not from running, and grows in a straight line. These numbers are from before Phase 3.2A.2, which corrected it, see [java-execution.md](java-execution.md#memory).
- The memory of the Java heap cannot be measured in CheerpJ.

## Player

| | |
|---|---|
| All 1359 states, calculated | 1.1 ms |
| Open the player with a finished trace | 14 ms |
| One step until the next picture | 17 ms, one frame |

## The published site

| | Before (`18fafde`) | After |
|---|---|---|
| Page of the visualizer, gzip | 21.7 kB | 22.1 kB: the longer explanation and one optional text |
| Main file, course content, styles | | Same size |
| Java files, frame, service worker list | | Unchanged |
| Added Java for students | | 0. `tracer.jar` (47.8 kB) is not published |

Ordinary practice and exams use the old way, without any report. They cost nothing more.
