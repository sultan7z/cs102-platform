# Live tracing: limits

A program with something from the list below is refused, with its line and a reason, before it runs. That is **not yet true for everything**: some library methods pass this check, and the run then fails with an internal error, see [Gap](#gap-objects-that-the-library-makes). In both cases there is no partly wrong picture.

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

## Gap: objects that the library makes

Found by the independent review on JDK 8 and in Chromium, and repeated here on JDK 8. These programs pass the check of supported Java and then stop with `internal: an unknown object`:

```java
char[] a = "ab".toCharArray();
System.out.println(a[0]);
```

```java
String[] a = "a,b".split(",");
System.out.println(a[0]);
```

The tracer knows an object only when the program made it with `new`. It accepts the methods of `String`, also those that return an array. `getBytes()` fails in the same way. Not corrected. Planned as Phase 3.2A.3 in [development-roadmap.md](development-roadmap.md).

## Differences between CheerpJ and JDK 8

| | JDK 8 | CheerpJ 4.3 alone | Live trace |
|---|---|---|---|
| Write to a field of `null` | `NullPointerException` | **Never ends** | `NullPointerException` |
| Write into an array of objects that is `null` | `NullPointerException` | **Never ends** | `NullPointerException` |
| Stack trace lines | Yes | 0 | Yes, from the launcher |
| Weak reference after `System.gc()` | Cleared | Kept | Not used |
| Memory of the Java heap | Known | Always 0 | Not shown |

An earlier version of this page said "ignored" for the second row. That was the result with the launcher of the app, not of CheerpJ alone. Both faults were in the launcher of the app too. They are corrected there in Phase 3.2A.1, see [java-execution.md](java-execution.md#writing-through-null). The tracer still has its own checks.

## Not known

- **Safari, WebKit, Firefox and real phones: not tested.** This machine has Chromium only.
- A cure for the memory that every compile leaves, see [live-tracing-performance.md](live-tracing-performance.md).
- Whether students understand a live trace better than a recorded one.

## Risks

- `-Xjcov`, the internal tree and ASM inside the JDK are not public interfaces. They come with the compiler that the site ships, so they change only when that file changes. Then `verify.ts` must run again.
- The tracer sets a private field of the launcher. A changed launcher would break it, visibly.
- The proof covers the programs that ran, not all programs. The random programs raise the confidence. They are no mathematical proof.
- Live events are checked in the browser for contradictions, but not against a debugger. That comparison exists only during development.
