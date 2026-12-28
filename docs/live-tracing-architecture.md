# Live tracing: architecture

Phase 3.2A, a prototype. The folder `prototype/live-tracing/` is served only by `npm run dev`. The published site does not contain it and no page leads to it.

Related: [why this way](instrumentation-comparison.md), [the prototype and how to run it](live-tracing-prototype.md), [what it cannot do](live-tracing-limitations.md), [measurements](live-tracing-performance.md).

## How Java runs in the app today

Documented before the prototype was designed, and not changed by it.

```
JavaRunner (src/java)  ->  iframe /java/frame.html  ->  CheerpJ 4.3, Java 8
                                                          Launcher.compile   javac 8 in memory
                                                          Launcher.run       Loader
                                                                               Instrumenter  rewrites each class when it is loaded
                                                                               Guard         time, depth, exit, exceptions that CheerpJ leaves out
                                                          emit               output goes to the page while the program runs
```

- `Launcher` keeps the compiled classes in a private static map. `run` creates a class loader over it.
- Every student class goes through `Instrumenter`. It adds calls to `Guard` at the start of methods, at jumps back and where CheerpJ differs from Java.
- The console travels through `emit`, one message for each write. The answer of a call is another message.

## The way of a live trace

```
source files
  1  javac parses        -> Meaning reads the syntax: syntax outside the supported list is refused, with its line (gap: library methods that return arrays)
  2  javac attributes    -> Meaning reads the types: names, conditions, fields, constructors
  3  javac generates     -> class files, with a table that says from which characters each instruction came (-Xjcov)
  4  Weaver              -> adds report calls between the instructions. No instruction is removed or changed
  5  Launcher.run        -> the launcher of the app, unchanged, so Loader, Instrumenter and Guard treat these classes like any others
  6  Live                -> collects events while the program runs, counts them, stops at a limit
  7  the answer of the call -> one text with the number of the run, how it ended and the events
  8  readRun             -> run number, count, validateTrace, engine, reachability. Then a trace, or a reason
  9  Player              -> the player of the site, unchanged
```

| File | Job |
|---|---|
| `java/tracer/cs102run/Meaning.java` | What the program means and whether it is supported. Only reads the syntax tree |
| `java/tracer/cs102run/Weaver.java` | Where to report. Only adds instructions |
| `java/tracer/cs102run/Live.java` | What happened. Labels, events, limits |
| `java/tracer/cs102run/Tracer.java` | `prepare` and `run`, the two calls from the page |
| `types.ts` | The interface below |
| `source.ts` | The protocol. Turns an answer into a trace or a reason |
| `browser.ts`, `frame.html` | A Java of its own in an iframe of its own |

## Interface

| Asked for | Type | Note |
|---|---|---|
| Trace source | `TraceSource` | `check` says if a program is supported, `trace` runs it |
| Request, result | `TraceRequest`, `TraceResult` | A result is either `ok` with a trace, or has diagnostics and incomplete events. Never both |
| Capability | `TraceCapability` | Known before the program runs |
| Diagnostic | `TraceDiagnostic` | Kind, code, message, place |
| Limits | `ExecutionLimits` | A request can only lower them. Java enforces that |
| Origin | `TraceOrigin` | `recorded`, `live`, `verification` |
| Source mapping | `SourceLocation` | The type that the 16 recordings already use |
| Identity | `ObjectReference.id` | The same |
| Validation result | The diagnostics of kind `invalid` | A separate type had no second use |

The player still knows only `ExecutionTrace`. It got one optional text, `proof`, because its own text says that the trace was recorded and that Java does not run.

## Transport

- One answer for each run. While a program runs, nothing but its console travels.
- The console takes the way of the app (`emit`) and the events take another one, the return value. Text that looks like an event is a string inside an output event.
- The console is compared with the output events afterwards. Two ways must tell the same story.
- Every run has a number. An answer with another number is refused. Requests wait for each other, because Java holds one prepared program.
- Messages are accepted only from the own iframe and the own origin.

## Object identity

- `Live` keeps up to 50 weak references and finds an object with `==`. It never calls `equals`, `hashCode` or `toString` of the program.
- The first object of a class is `Student#1`. Labels start again in every run and are not addresses.
- Weak references keep nothing alive. The object that is being built is recognised by the constructor that runs, because the verifier forbids to pass it on before `super()`.
- The heap in the picture is a model: what the program can still reach. It says nothing about the memory of the JVM or about garbage collection. Whether an object is really gone cannot be seen, and in CheerpJ even `System.gc()` does not clear a weak reference.

## Source mapping

- The compiler writes for each instruction from which characters it came. Positions are never guessed from text.
- An event names the same file, line and columns as the recordings. All places were compared with the recorder in 63 programs.
- Compile errors come from the compile call of the app, so messages and places are those that students know.
- Added calls have no place of their own, so they never appear in a trace or in a stack trace of the program.
- Where the place of a condition or a value is not clear, the program is refused.

## Limits

| Limit | Value | Why |
|---|---|---|
| Time | 2 s | Supported programs need under 0.1 s. The app allows 5 s |
| Events | 1500 | About 40 times the largest recording (35). Nobody steps through more |
| Open calls | 40 | More frames do not fit a screen. The launcher stops at 1000 |
| Objects | 50 | The same reason. Also bounds the search for a label |
| Elements of one array | 50 | An array is drawn completely or not at all |
| Characters of a string | 400 | Same |
| Output | 4000 bytes | Same |
| All events together | 600,000 characters | Bounds memory. No fixture comes near it |

They are checked before the thing happens: `new int[2000000000]` is never created. The program is stopped with the error that `Guard` uses, which a program cannot catch in the supported subset. A stopped run has no end event and is never `ok`. If Java does not answer in 15 seconds, its iframe is removed.

Memory of the Java heap cannot be measured in CheerpJ, so there is no limit in bytes. The other limits bound it.

## Privacy and storage

- Source, output and events stay in the page and its iframe. Nothing is stored, also not in IndexedDB.
- Only requests that read were seen, without a body, to the own site and to the CheerpJ host that the app already uses.
- The database of the app was compared before and after hundreds of runs. It was the same.

## Protections

`Guard`, `Instrumenter`, `Launcher`, `frame.html` and the jars in `public/java` are unchanged. The tracer reaches the map of the launcher by reflection, because the launcher has no way in for prepared classes. That is acceptable for a prototype. For students, the launcher should get a small entry of its own (Phase 3.2B, needs approval).
