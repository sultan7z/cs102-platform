# Performance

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
