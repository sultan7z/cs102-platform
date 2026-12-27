# Live tracing: limits

A program that cannot be shown correctly is refused, with its line and a reason, before it runs. There is no partly wrong picture.

## Refused today

| Code | What | Why |
|---|---|---|
| `syntax` | `&&`, `\|\|`, `?:`, `switch`, for-each, lambda, `try`, `throw`, `break`, `continue`, imports, generics, bit operators, `instanceof`, `assert`, labels | Not proved yet, or no event exists for it |
| `inheritance`, `nested-class`, `static-field`, `initializer` | `extends`, `implements`, inner classes, static fields, blocks that initialise | Needs class preparation and `super` calls as events |
| `object-as-text` | Printing or joining an object | Calls `toString` of the program inside the library |
| `library` | Classes other than `String`, `Math`, `System.out`, also boxing, `new String` and `System.exit` | Their effects are not visible |
| `no-first-value`, `unseen-variable` | `int a;` without a value, a variable that is never read | The compiler leaves it out of the class |
| `constant-condition`, `condition` | `while (true)`, `if ((a > 0) == b)` | The compiler removes or joins the jump |
| `value-in-transit` | `new Item(a++)`, `{a++, a++}` | The player would show the object as lost |
| `array-of-arrays`, `varargs`, `args`, `finalize`, `package`, `throws` | | Not proved yet |

So a beginner's normal program often contains something that is refused. This is a base for the examples of the course, not yet for free code.

## Differences between CheerpJ and JDK 8

| | JDK 8 | CheerpJ 4.3 | Live trace |
|---|---|---|---|
| Write to a field of `null` | `NullPointerException` | **Never ends** | `NullPointerException` |
| Write into an array of objects that is `null` | `NullPointerException` | **Ignored** | `NullPointerException` |
| Stack trace lines | Yes | 0 | Yes, from the launcher |
| Weak reference after `System.gc()` | Cleared | Kept | Not used |
| Memory of the Java heap | Known | Always 0 | Not shown |

The first two are also in the **published app**, in ordinary exercises: `s.name = "x"` with `s == null` gives no answer for 15 seconds, then the app reports that Java was lost and offers another try. No wrong mark is saved, because a lost Java does not count, but the student does not see the exception. The second one is worse: the program goes on and can be judged by a wrong output. Shown with the runner of the app, without the prototype. Not changed here, because this phase must not touch the way Java runs. Proposed correction: two checks in `Guard`, as for array indexes.

## Not known

- **Safari, WebKit, Firefox and real phones: not tested.** This machine has Chromium only.
- Memory after many runs. Every compile in CheerpJ leaves about 0.6 MB, with or without the tracer.
- Whether students understand a live trace better than a recorded one.

## Risks

- `-Xjcov`, the internal tree and ASM inside the JDK are not public interfaces. They come with the compiler that the site ships, so they change only when that file changes. Then `verify.ts` must run again.
- The tracer sets a private field of the launcher. A changed launcher would break it, visibly.
- The proof covers the programs that ran, not all programs. The random programs raise the confidence. They are no mathematical proof.
- Live events are checked in the browser for contradictions, but not against a debugger. That comparison exists only during development.
