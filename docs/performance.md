# Performance

Phase 3.2A, live events in a prototype: [live-tracing-performance.md](live-tracing-performance.md). The published site grew by 0.4 kB.

## Phase 3.1, visualizer

26 December 2026, Chromium in a container. "Before" is the last commit of Phase 2 (`83cda91`). Sizes are gzip, measured with one tool for both.

| File | Before | After |
|---|---|---|
| Main JavaScript | 119.0 kB | 121.9 kB |
| Course content, React, editor | 362.4 kB | 362.4 kB |
| Main CSS | 12.3 kB | 12.3 kB |
| Visualizer page, only when opened | - | 21.4 kB, CSS 3.5 kB |
| One example with its recording, only when opened | - | 1.9 kB on average, 30.8 kB for all 16 |

The 2.9 kB in the main file are the Arabic texts, four icons and the route. The service worker stores all files after the first visit, so the visualizer costs 56 kB there.

| | Time |
|---|---|
| Open the first example | 0.33 s, 0.42 s with a processor 4 times slower |
| Open another example | One frame, 15 ms |
| One step, until it is on the screen | One frame, 17 ms. 24 ms when 4 times slower, 95 of 100 under 42 ms |
| Work for a jump to any step | 1 to 3 ms. 9 to 11 ms when 4 times slower |
| Memory of the page | 8 to 9 MB, and 0.3 to 0.4 MB more after 300 jumps and 30 restarts |

**Much longer than any example**, with invented events: 10 000 events open in 0.41 s, a jump takes 1 ms, memory 12 MB. With 60 objects and their arrows a jump takes 4 ms, 95 of 100 under 11 ms. In Node, a program that creates 2 000 objects in 10 000 events runs to its end in 71 ms and keeps 3.6 MB of states.

## Phase 2

26 December 2026, same conditions as below. "Before" is Phase 1.1 (`d3a9e4a`).

| First visit on a slow phone | Before | After |
|---|---|---|
| First and largest text visible | 2.44 s | 2.72 s |
| Layout shift | 0 | 0 |
| Downloaded | 365 kB | 405 kB |
| Elements on Today | 277 | 309 |

The 40 kB are the engine, the new pages, their Arabic, and the concepts in two languages. Later visits come from the service worker.

**The engine**: everything for one page (evidence, mastery, repeats, advice, a session), middle value of 9 runs in Node with invented answers. It runs again after each answer.

| Answers | 100 | 1 000 | 5 000 | 20 000 | 50 000 |
|---|---|---|---|---|---|
| Time | 4 ms | 9 ms | 26 ms | 78 ms | 141 ms |

Somebody who does 30 exercises on each day of a semester has about 3 500 answers.

**The app with 20 000 answers**, in Chromium, middle value of 5:

| | Before | After | Before, 4 times slower | After, 4 times slower |
|---|---|---|---|---|
| Open Today | 849 ms | 844 ms | 1103 ms | 1317 ms |
| Go to Path | 54 ms | 27 ms | 245 ms | 137 ms |
| Answer a question | 5 ms | 13 ms | 15 ms | 8 ms |

Differences of a few milliseconds are noise.

## Phase 1

Measured on 25 December 2026 in Chromium: phone size, processor 4 times slower, 1.6 Mbit/s, 150 ms delay, compressed files, first visit, middle value of 5 runs.

| | Before | After |
|---|---|---|
| First and largest text visible | 2.24 s | 2.42 s |
| Layout shift | 0.023 | 0 |
| Downloaded | 329 kB | 360 kB |
| Elements on Today | 177 | 277 |

The first visit is 0.18 s slower. The reason is 31 kB more: the Arabic interface, the second theme, search and icons. Later visits come from the service worker.

| File (compressed) | Before | After |
|---|---|---|
| Main JavaScript | 311 kB | 85 kB |
| Course content | in the main file | 185 kB, own file |
| React | in the main file | 68 kB, own file |
| Editor, loaded with the first code page | 100 kB | 100 kB |
| CSS | 6 kB | 11 kB |

An update of the interface now changes one 85 kB file instead of 311 kB.

Java stays separate: nothing is loaded from CheerpJ before a code page opens. The first run downloads about 15 MB.

## Next, if needed

Load the course topic by topic. The dashboard and the search need all titles, so this needs a small index file, and the service worker must still store every topic for offline use. Worth it when the content grows much larger.
