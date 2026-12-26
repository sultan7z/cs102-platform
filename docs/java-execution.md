# Running Java in the browser

Tested on 25 December 2026, failures of Java on 26 December. Each option was called or run; nothing below is taken from marketing pages alone.

## Decision

Use **CheerpJ 4.3 (Java 8 runtime) with OpenJDK 8's own `javac`**, loaded in an iframe and driven by a small launcher (`java/launcher`).

## Options compared

| Option | Works? | Java level | Offline | Licence and limits |
|---|---|---|---|---|
| **CheerpJ 4.3 + javac 8** | Yes, on an iPhone, in Chromium and WebKitGTK | Real Java 8 | No | Free for personal and educational use with a "Built with CheerpJ" credit. Must load from the CheerpJ CDN; self-hosting needs a paid licence. No request quota stated. |
| TeaVM + javac compiled to WebAssembly (`@live-codes/java-wasm` 0.1.0) | Runs, but not faithfully | Accepts Java 25 syntax | Yes | Apache-2.0 plus GPLv2 with Classpath Exception. Rejected: wrong static initialiser order, bad casts, nulls and array indexes not catchable, different `HashSet` order, no `PrintWriter(File)`. |
| `@project516/java-web` 0.1.3 | Not tested | Java 25 library | Yes, by design | AGPL-3.0. |
| Judge0 CE public API | No. Language list loads, but every submission returned an error page (HTTP 502 where the status was recorded) | 13 or 17 | No | No key needed; 5 s default CPU limit. |
| Piston public API | No. HTTP 401 | n/a | No | Whitelist only since 15 February 2026; individual projects are excluded. |

## Proof

`scripts/verify-browser.mjs` compiles and runs each program in `java/cases` with a real JDK 8 (1.8.0_514), then in the browser, and compares standard output, compile errors and whether the program failed.

Chromium 159 and WebKitGTK 2.52.6: **14 of 14 match**, including exception messages and the stack trace lines inside your own files. A real iPhone in Safari (25 December 2026) matched 12 of the 13 programs that existed then. The one that differed, appending to a file, was fixed afterwards and has not been run on the iPhone again.

CheerpJ alone matches 10. `java/launcher` changes the compiled classes just before they run, which adds:

- exception details that CheerpJ leaves out (`/ by zero`, the bad index, the types in a bad cast), plus `NegativeArraySizeException` and `ArrayStoreException`
- line numbers in stack traces
- `FileWriter` and `FileOutputStream` that really append
- a real `StackOverflowError`, `System.exit`, and a 5 second limit for endless loops

`npm run verify` runs every program in the course with and without these changes on JDK 8, and fails if the output, exception or trace differs.

Differences that remain, each shown in the app next to the result:

| Difference | What the app does |
|---|---|
| Recursion stops at 1,000 nested calls. Real Java allows many more. Heavier methods overflow Chromium's own stack below 2,000. | Shows a note with the `StackOverflowError` |
| Library lines in a stack trace have no line numbers | Shows a note |
| Endless loops stop after 5 seconds. NetBeans keeps running. | Says that the program was stopped |
| `StandardOpenOption.APPEND` overwrites the start of the file | Shows a note and suggests `new FileWriter(name, true)`, which works |
| Every run starts with an empty folder. NetBeans keeps the files. | Shows a note when a program uses files |

Course answers come from the real JDK, never from the browser.

## When Java itself fails

Only a result that Java really gave counts as an answer. `JavaRunner` turns everything else into a `JavaFailure` with a reason, and `check.ts` returns it as `broken`.

| What happened | How it is recognised | Counts? |
|---|---|---|
| Compilation error | Diagnostics from `javac` | Yes |
| Exception in the student's program | `exception` from the launcher | Yes |
| Endless loop | `timeout` from the launcher, which stopped the program after 5 s | Yes |
| `offline` | A failure while the browser has no connection | No |
| `network` | CheerpJ or the compiler could not be downloaded, or not within 180 s | No |
| `start` | CheerpJ was loaded but did not start | No |
| `lost` | No answer: 15 s for a run, 60 s for a compile | No |
| `internal` | CheerpJ reports its own error, or an error that compiled code can't cause, such as a missing library class | No |

A failure saves no answer, does not count as a tried version and leaves an exam item without a grade, so mastery, accuracy, notebook and exam score stay the same. The code stays, and one button repeats the same action. A run that waits while Java is started again continues by itself.

Limits: on a very slow connection a program may still load library classes during its 5 seconds, and is then reported as an endless loop. Wrong answers that a lost Java caused before this change look like all others and can't be found afterwards.

## Speed

Measured on a 4-core Linux container with an empty cache, partly while running several browsers at once:

- Runtime ready: 9 to 12 s
- First compile: 5 to 11 s
- Later compiles: 0.2 to 3 s
- Infinite loop: stopped after 5 s; longest page pause about 0.1 s

On the iPhone, a two-class program took 4.7 s to compile and 0.04 s to run. The time to load the runtime there was not measured.

The page at `/java-test/` runs the same programs on any phone and gives a report to copy.

## Reproduce

Needs Node, Playwright with Chromium, JDK 8, and for WebKit `webkit2gtk-driver` and `xvfb`.

```sh
npm run java
npm run build
BROWSER=chromium node scripts/verify-browser.mjs
BROWSER=webkit node scripts/verify-browser.mjs
```

## Third-party code

`public/java/javac8.jar` is `javac` extracted unmodified from OpenJDK 8 `tools.jar` (GPLv2 with Classpath Exception; see `public/java/LICENSE-openjdk.txt`). Source: <https://github.com/openjdk/jdk8u>.
