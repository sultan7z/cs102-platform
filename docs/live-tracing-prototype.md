# Live tracing: the prototype

## Run it

```sh
npm run dev
# then open the address that Vite prints, plus prototype/live-tracing/index.html
```

Choose a program, press "Run both and compare", then "Open in the player". `?id=factorial&lang=ar&theme=dark` chooses in the address. The first run needs a connection to the CheerpJ host.

| Command | Does | Needs |
|---|---|---|
| `sh prototype/live-tracing/java/build.sh` | Builds `tracer.jar` and `probes.jar` | JDK 8 |
| `node prototype/live-tracing/verify.ts` | The whole proof, about 80 seconds | JDK 8, Playwright, network |
| `SEED=7 RANDOM=60 node prototype/live-tracing/verify.ts` | The same with other random programs | same |
| `PROBES=1 node prototype/live-tracing/verify.ts` | Also prints what Java can do here and there | same |
| `BROWSER=firefox node prototype/live-tracing/verify.ts` | Another browser, if Playwright has it | same |
| `node prototype/live-tracing/measure.ts` | The numbers in [live-tracing-performance.md](live-tracing-performance.md) | Playwright, network |
| `npx vitest run prototype` | The rules for an answer, without Java. Part of `npm test` | Nothing |

## What works

Three families with changed values, names and expressions: copies of primitive values (9 programs), shared references (6) and recursion (5). Eleven more programs test order, overloads, blocks, equal objects, chains of constructors, arrays, two files, Unicode and calls to `String` and `Math`. No result is written next to a program.

Supported: classes without inheritance, fields, constructors with `this(...)`, instance and static methods, overloads, recursion, all primitive types, strings, one-dimensional arrays, `if`, `for`, `while`, `do`, arithmetic, comparisons, `++`, `--`, `+=` and its relatives, casts, `System.out.print` and `println`, methods of `String` and `Math`.

`int b = a++;` and `int x = f() + g();` are supported. Both are proved below, with nested calls as arguments, indexes and operands.

## How it is proved

| | Way | What it gives |
|---|---|---|
| A | The original on JDK 8, without any code of ours | Output |
| J | The original on JDK 8 under the debugger interface | Events, and separately the real memory after them |
| V | The tracer on JDK 8, where the class verifier is strict | Events, output |
| B | The original in the browser, as the app runs it | Output |
| C | The tracer in the browser | Events, output |
| D | The memory that the engine of the app builds from C | Compared with the memory in J |

For every program: all five outputs are equal, C, V and J have the same events with the same values, order and places, D equals the real memory at every stop, and the lines run in the order that a third tool sees (`LineRecorder`). Then mistakes are planted into the live trace, such as a wrong value or arrow, and each one must be found.

Three sources of programs: the fixtures, 9 of the 16 programs of the site (the browser gives exactly the recorded trace, while the recordings are blocked for that browser), and random programs that nobody has read. The other 7 programs of the site are refused by name.

Also checked: 8 limits, 9 errors, 23 refused programs, a request that asks for higher limits, five requests at once, 25 runs one after the other, stopping, leaving the page during a run, forged messages, the page, every step in the player forward and back, stored progress, and every request that left the browser.

## What the proof found

Three mistakes were found by it, not by reading the code:

1. **An object looked lost for a moment.** In `new Item(a--)` the new object waits while `a` changes. The engine forgets waiting values when a variable changes. The live events and the debugger agreed, but the picture was wrong. Such programs are now refused (`value-in-transit`), and `readRun` refuses any trace in which something happens to an object that nothing leads to. The same limit exists for new recordings. The 16 published ones are not affected.
2. **CheerpJ does not finish a write to a field of `null`.** See [live-tracing-limitations.md](live-tracing-limitations.md). The tracer checks first and throws the exception of Java. The launcher of the app does the same since Phase 3.2A.1.
3. **A planted mistake was none.** The test replaced an output by the text that was already there. It uses another text now. No other rule of `scripts/traces.ts` changed when its comparison moved to `scripts/trace-check.ts`.

## Example

The live events of the shared reference, shortened:

```
 2 allocate          line 11  Student#1, name = null
 3 constructor-enter line 11  Student#1, Student(String)
 4 frame-push        line 4   Student(String), this = Student#1
 5 bind              line 4   name = "Sara"
 6 field-write       line 5   Student#1.name = "Sara"
 8 frame-pop         line 6
 9 declare           line 11  s1 = Student#1
10 declare           line 12  s2 = Student#1, copied from s1
11 field-write       line 13  Student#1.name = "Omar"
12 output            line 14  "Omar\n"
```
