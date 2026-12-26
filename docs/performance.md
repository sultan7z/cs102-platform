# Performance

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
