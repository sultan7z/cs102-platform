# Running Java in the browser

Tested on 25 December 2026, failures of Java on 26 December, assignments through `null` on 28 December. Each option was called or run; nothing below is taken from marketing pages alone.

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

Chromium 159: **16 of 16 match**, including exception messages and the stack trace lines inside your own files. WebKitGTK 2.52.6 matched the 14 that existed on 25 December. The two newer ones, `null-field` and `null-array`, have not run there. A real iPhone in Safari (25 December 2026) matched 12 of the 13 programs that existed then. The one that differed, appending to a file, was fixed afterwards and has not been run on the iPhone again.

CheerpJ alone matches 10. `java/launcher` changes the compiled classes just before they run, which adds:

- exception details that CheerpJ leaves out (`/ by zero`, the bad index, the types in a bad cast), plus `NegativeArraySizeException` and `ArrayStoreException`
- line numbers in stack traces
- the `NullPointerException` when a field of `null` or an element of a `null` array is written, when a private method of `null` is called and when `null` is thrown, see below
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

Two small differences in stack traces are known and not shown in the app. See [development-roadmap.md](development-roadmap.md#known-differences-of-java-in-the-browser).

## `null`

| Program, with `null` on the left | JDK 8 | CheerpJ 4.3 without the launcher | Launcher until 28 December | Launcher now |
|---|---|---|---|---|
| `x.name = "a"`, any type of field | `NullPointerException` | No answer | Mostly no answer, `lost` after 15 s. Sometimes it went on, for example with a private field of a nested class | `NullPointerException` |
| `names[0] = "a"`, an array of objects | `NullPointerException` | No answer | Went on, or a wrong `ArrayIndexOutOfBoundsException`, or no answer | `NullPointerException` |
| `numbers[0] = 1`, an array of primitive values | `NullPointerException` | `NullPointerException` | `NullPointerException` | `NullPointerException` |
| `x.i++`, `x.i += 1`, `names[0] += "a"` | `NullPointerException`, from the read | Not tested alone | `NullPointerException` | `NullPointerException` |
| `x.hidden()`, a private method | `NullPointerException` | Not tested alone | The method ran | `NullPointerException` |
| `throw e;` | `NullPointerException` | Not tested alone | No answer, `lost` after 15 s | `NullPointerException` |

The first two columns and the last two were observed. The launcher replaces a write into an array by a method of its own, and CheerpJ failed inside that method. Which result came out depended on the code around it, and was the same when the program ran again. So both faults could let a wrong program pass its tests. That compiled code without a check for `null` is the reason is an **inference**: nobody here has read the code that CheerpJ makes.

What the launcher does:

- **Fields.** Before `PUTFIELD` it calls `Guard.receiver` with the object. At that moment the object and the new value are both on the stack, so the right side has already run, once, as in Java. `x.i += f()` reads `x.i` first and fails there, before `f()` runs. That needs no change.
- **Constructors.** Before `super(...)`, `javac` writes `this$0` and `val$x` to an object that is not ready, and the verifier allows no call with it. These fields are synthetic, always belong to `this`, and source code can't name them, so they get no check.
- **Arrays.** `Guard.store` checks in the order of Java: `null`, then the index, then the kind of value.
- **Private methods.** The check stands at the start of every private method that is not static, before the call is noted. The arguments have run by then, and the exception belongs to the line of the call. A check at the call would miss `Main::hidden`, because that call is not in the code of the student. Other methods need no check: CheerpJ looks at the object to find them.
- **`throw`.** `Guard.thrown`, which notes the line of an exception, throws the `NullPointerException` itself.
- **Lines.** The calls that note the line, and the call at the start of a `catch`, stood in reverse order. The first statement after an `if`, `else`, loop or `case` was reported with the line before it, and a caught exception with the line of its `catch`. This was wrong for every exception that has no `throw` in the student's code, not only for `null`.

`scripts/verify-assignments.ts` compares 798 programs, 100 of them random, with JDK 8. `npm run verify` runs them with the launcher on JDK 8 under the strict verifier, which proves that valid programs keep their meaning. Only `npm run browser` proves the exceptions, because a real JDK throws them also without the launcher.

| The 764 programs about assignments, Chromium 159 | No answer | Wrong result | Only a wrong line | Same as JDK 8 |
|---|---:|---:|---:|---:|
| Launcher until 28 December | 174 | 104 | 239 | 247 |
| With the checks for assignments | 1 | 1 | 0 | 762 |
| Launcher now | 0 | 0 | 0 | 764 |

The two that were left are the private method and the `throw`. 34 more programs look only at these: before their correction 13 ran a private method of `null` and 6 gave no answer. A program counted as "no answer" here after 4 s, to save time. The app waits 15 s.

Cost, 200,000 rounds of a loop, medians in Chromium: writing an `int` field 4.4 ms before and 7.7 ms now, `String` 4.4 and 5.6, `double` 4.2 and 3.6, an element of `String[]` 86 and 83, an empty loop 2.3 and 1.5. So the check costs a few milliseconds for hundreds of thousands of writes, close to what cannot be told from chance. Compiling is unchanged. A call of a private method took 7.3 ms before and 10.8 ms after its check. A normal method, which did not change, took 5.6 and 8.7 ms in the same test, so that difference is chance.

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

## Memory

Every compile used to leave 1 to 2 MB in the page that nothing gave back, until the student closed it. Measured in Chromium 159 by compiling the 83 problems of the course again and again, after a forced garbage collection. JavaScript and the arrays of Java together:

| Compiles | Before | Now |
|---:|---:|---:|
| 1 | 53 MB | 52 MB |
| 83 | 208 MB | 78 MB |
| 249 | 478 MB | 86 MB |
| 996 | Not measured | 93 MB |

A picture of the memory showed what held it:

1. **`WeakHashMap`.** CheerpJ keeps every entry of a `WeakHashMap` in a list of its own, for as long as the key lives. In `javac` the value of such an entry leads back to its key, so the entry and everything from its compile stayed. Four classes of `javac` use such a map, always for one compile only, so a `HashMap` does the same. `java/patch/PlainMaps.java` changes this name in the four class files and nothing else. They are in `launcher.jar`, which comes first in the class path. `javac8.jar` stays as it is.
2. **Tables of names.** `javac` 8 puts the table of every compile into a list for the next one, but never takes one out. A normal Java clears the list when memory is short, CheerpJ does not. `Launcher.compile` takes the table out.

Compiling takes as long as before. Running a program leaves about 0.04 MB, which was so before.

Checks: `npm run verify` compiles 778 programs, with all sample errors, with the changed and the original `javac`. All classes and messages must be the same, to the byte. `npm run browser` compiles one program 90 times and fails when a compile leaves more than 0.25 MB. The old launcher left 1.96 MB there, now it is 0.10 MB.

Starting Java again from time to time would also give the memory back. It was not chosen: it needs the network, so a student without a connection would lose a Java that works.

**Not tested:** how much memory a phone allows, and Safari. The numbers there can differ, but the two causes are in Java code that is the same everywhere.

## Reproduce

Needs Node, Playwright with Chromium, JDK 8, and for WebKit `webkit2gtk-driver` and `xvfb`.

```sh
npm run java
npm run build
node scripts/verify-assignments.ts --browser
BROWSER=chromium node scripts/verify-browser.mjs
BROWSER=webkit node scripts/verify-browser.mjs
```

`npm run java` gives the same `launcher.jar` for the same sources, byte for byte. `npm run verify` fails when the file does not match them.

## Third-party code

`public/java/javac8.jar` is `javac` extracted unmodified from OpenJDK 8 `tools.jar` (GPLv2 with Classpath Exception; see `public/java/LICENSE-openjdk.txt`). Source: <https://github.com/openjdk/jdk8u>. `launcher.jar` contains changed copies of four of its classes, see [Memory](#memory). `public/java/CHANGES-openjdk.txt` says so next to the files.
