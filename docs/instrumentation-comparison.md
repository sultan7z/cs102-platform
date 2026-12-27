# Live tracing: which way to get the events

Decision of Phase 3.2A: **a hybrid. The syntax tree of `javac` is only read, and the report calls are added to the bytecode.** Every experiment is code in `prototype/live-tracing/java/probes/` and ran on JDK 8 and in CheerpJ. Command: `PROBES=1 node prototype/live-tracing/verify.ts`.

## The candidates

- **A. Change the syntax tree.** Put a report call around values, then compile.
- **B. Change the bytecode.** Add report calls to the class files, as `Instrumenter` does.
- **C. Hybrid.** Read the tree for meaning and names, change only the bytecode.
- **D. Others.** Debugger interface, agent, source text with regular expressions, an interpreter of our own.

## What the experiments showed

| Experiment | JDK 8 | CheerpJ | State |
|---|---|---|---|
| Debugger interface, JVMTI, `java.lang.instrument` | Classes exist | Class or native part missing | Unsupported in the browser |
| `javac` gives a tree with types and places | Yes | The same | Verified |
| Tree changed, `int a = 10; int b = a; b = 20;` | 10, 10, 20 | The same | Verified |
| Tree changed, `int b = a++;` | Reports `b = 1`, loses the change of `a` | The same | Verified, wrong |
| Tree changed, `byte small = 10;` | Does not compile any more | The same | Verified, wrong |
| Tree changed, `while (true)` before a missing `return` | Does not compile any more | The same | Verified, wrong |
| Bytecode, `int b = a++;` | 1, then `a = 2`, then `b = 1` | The same | Verified, right |
| Bytecode, `if` or `while`, text of a condition | Look the same, text is gone | The same | Verified, not possible alone |
| Bytecode, variable that is never read | Missing in the class | The same | Verified, not possible alone |
| `-Xjcov` table of source ranges | 12 of 12 instructions | The same | Verified |
| The table does not change the instructions | Yes | The same | Verified |
| `==` on 1000 objects, `equals` never called | Yes | The same | Verified |
| Weak reference after `System.gc()` | Cleared | Still there | Verified difference |
| Line numbers in stack traces | Yes | 0 | Verified difference. The launcher solves it |
| Used memory of the Java heap | Grows | Always 0 | Unsupported in the browser |
| One reported value | 0.1 µs | 0.2 µs | Verified |

Verified beside it: `javac` 21 writes the same table, so the switch is not tied to version 8. It is a hidden switch without a promise, but the site ships its own compiler.
Documented: in CheerpJ, Java objects are JavaScript objects, the browser frees them, and weak references use the mechanism of the browser ([CheerpJ architecture](https://cheerpj.com/docs/explanation/architecture)). That explains why `System.gc()` clears nothing at once, and why the used memory is always 0.
Hypothesis: inheritance, static fields and `throw` fit the same way, because their instructions are as clear as those that work.
Untested: Firefox, Safari, real phones.

## Matrix

++ good, + acceptable, - weak, -- fails. "Shown" means that an experiment or the prototype shows it.

| Criterion | A tree | B bytecode | C hybrid | Reason |
|---|---|---|---|---|
| Meaning stays correct | - | ++ | ++ | Shown. A changed expression can change its type, its constant value and whether code is reachable |
| Works in CheerpJ | ++ | ++ | ++ | Shown |
| Order of evaluation | - | ++ | ++ | B and C add calls between instructions that the compiler has already ordered |
| Object identity | + | ++ | ++ | A cannot see an object before its constructor has finished |
| Places in the source | ++ | - | ++ | Bytecode has lines only. The table adds the characters |
| Fits the launcher | + | ++ | ++ | It takes class files |
| Fits the protections | + | ++ | ++ | They run after the change, on the same classes |
| Time | + | ++ | + | C adds 2 to 3 ms after compiling |
| Memory | + | + | + | No difference was measured |
| Download | + | ++ | + | C 47 kB. The compiler and ASM are there already |
| Simple to build | + | + | - | C needs both |
| Simple to maintain | - | + | + | A needs a rule against each change of meaning |
| Right for teaching | - | - | ++ | Names, conditions and ends of blocks need the tree. Values need the bytecode |
| Later: programs of students | - | - | ++ | Only a tree can say "line 12: a lambda is not supported" |
| Fails safely | - | - | ++ | Refuses by the tree and again by the bytecode |
| Can be proved against JDK 8 | + | + | ++ | The recorder reads the same class files, so events can be compared one by one |

## Why the extra complexity is justified

A alone changes programs, and each correction needs another rule about Java. B alone cannot give what the player already shows, such as the text of a condition, and cannot name what it refuses. C uses each part only for what it knows for certain. The cost is one reader (490 lines) and one writer (580 lines).

A was not rejected because it is impossible. A careful version could handle `a++` and constants with many special cases. The point is that a forgotten case gives a **wrong** program, while a forgotten case in C gives an instruction that is not on the list, and a refusal.

## Other ways

- Debugger interface or agent: not in CheerpJ. It stays the independent witness on JDK 8.
- Regular expressions on the source, or an interpreter of our own: not faithful to Java. Excluded by the owner, rightly.
- Another Java in the browser: compared in [java-execution.md](java-execution.md). None was faithful.
