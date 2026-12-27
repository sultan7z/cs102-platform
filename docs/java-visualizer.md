# Java visualizer

Page `#/visualizer`. A student opens one of 16 small programs and moves through it event by event: the code, the calls on the stack, the objects on the heap, the references between them, the console and an explanation.

**What it is:** a player for *verified educational traces*. Each trace was recorded on a real JDK 8 during development and is part of the website. **What it is not:** it does not run Java in the browser, it does not show a live JVM, and it does not take the student's own code. The page says this under "Verified educational trace".

The older trace pages of the topics (`#/t/<topic>/trace/<id>`, line and output only) stay as they are. They belong to the scored exercises.

## Parts

```
development, on JDK 8                          browser, no Java
java/recorder/*.java                           content/visualizer/examples/<id>.ts   program, notes, questions
   runs the program under the debugger         content/visualizer/recorded/<id>.json events
scripts/traces.ts                                 |
   compares, plants mistakes, writes  ----->   src/visualizer/
                                                  validate   refuses a trace that cannot be true
                                                  engine     event + state = next state
                                                  playback   which step, timer, questions
                                                  memory     places, references, changes, columns
                                                  explain    what happened and why
                                                  layout     paths of the arrows
                                                  *.tsx      draws the result
```

| Concern | File | Knows nothing about |
|---|---|---|
| Trace generation | `java/recorder/`, `scripts/traces.ts` | The website. Never part of the build |
| Trace validation | `validate.ts`, and `scripts/traces.ts` against Java | The screen |
| Events and values | `content/visualizer/types.ts` | How they are drawn |
| Execution state | `engine.ts` | React, time |
| Playback | `playback.ts` | Java, React |
| Memory: places, references, reachable objects | `memory.ts` | Pixels |
| Explanations | `describe.ts`, `explain.ts`, notes in the examples | The screen |
| Questions | `questions.ts` | The screen |
| Source mapping | `SourceMap.java` gives exact columns, `Code.tsx` marks them | Meaning of the code |
| Rendering | `Player`, `Memory`, `Inspector`, `Controls`, `Talk`, `layout.ts` | Java rules. They only draw the state |

Names asked for in the specification: `ExecutionTrace`, `ExecutionEvent`, `StackFrame`, `HeapObject`, `JavaValue`, `Variable`, `ObjectReference`, `SourceLocation` are in `types.ts`, `ExecutionState` and `ConsoleEvent` in `engine.ts`, `PlaybackState` in `playback.ts`, `ExecutionExplanation` in `explain.ts`.

**Replay is a documented hybrid.** `apply(state, event)` is a pure function. The timeline keeps the state after every 32nd event and calculates the ones between. States are never changed, and equal parts are shared. So going back shows exactly the earlier state, and nothing is executed again.

## Events

Every event is **complete** when its state is shown. The marked code is what has *just* run, not what runs next. One line can give many events: `Dog d = new Dog("Rex")` gives more than ten. An event can also belong to a line that is not the next one in the file. Nothing assumes that one line is one step.

| Event | Shown when | What changes |
|---|---|---|
| `program-start`, `program-end` | Before `main` is called, after it ended | - |
| `class-init` | The class is used for the first time | The static fields appear, outside of frames and objects |
| `method-call` | The method is chosen, before its frame | Nothing yet. Has `compiled` (chosen from declared types) and `runs` (chosen from the object) |
| `constructor-enter` | The constructor is chosen | Nothing yet. Says whether `new`, `super(...)` or `this(...)` called it |
| `frame-push` | The call has a frame | A new, empty frame |
| `bind` | One parameter has its value | A variable in the new frame |
| `declare`, `assign` | The value is in the variable | One variable |
| `allocate` | The object exists, no constructor has run | An object with default values |
| `allocate-array` | The array exists | An array with default values |
| `field-init` | The value written at the declaration of a field is stored | One field |
| `field-write` | An assignment to a field is done | One field of an object or a class |
| `element-write` | An assignment to an element is done | One element |
| `collection` | A method of `ArrayList` or `LinkedList` ended | The list and its nodes |
| `branch` | The condition of an `if` is known | - |
| `loop` | One check of a loop condition is done, also the last one, which is `false` | Variables of a loop that ended disappear |
| `output` | The text is printed | Console. If the block ends right after it, its variables disappear too, and the text says that this is not because of the printing |
| `method-return` | The result is known, the frame is still there | The result appears in the frame |
| `constructor-exit` | The constructor is done | - |
| `frame-pop` | The call is over, normally or because of an exception | The frame disappears |
| `throw` | The exception is thrown | The exception looks for a handler |
| `propagate` | This call has no handler for it | - |
| `finally` | A `finally` block starts while an exception passes | - |
| `catch` | A handler took it | It no longer looks for a handler. The running call holds it until the next event |

`from` names the variable that a value was copied from. So the page can say whether a value was copied or calculated, and for a copy whether it was a primitive value or a reference.

## Memory model

| Drawn | Meaning |
|---|---|
| Frame | One call that is not over. The newest is on top. Locals and parameters live only here |
| "Classes" | Static fields. One set for a class, not in a frame and not in an object |
| Card on the heap | One object. Its label, such as `Student#1`, is made by this page: class and order of creation. **It is not an address** |
| Arrow | The value of one variable, field or element. A reference is a value, not an object of its own |
| `null` | A value without an arrow. It is not an object |
| "new object, not stored yet", "result of the call", "caught exception, not stored yet" | A value between two events, for example after `new` and before `=`. Java has it on the operand stack of the call. It is not a variable |
| Dashed card | Nothing leads to the object any more. It *may* be removed by the garbage collector, and the page never says when |

The page always shows the sentence that this is a model. Simplifications, all on purpose:

- **Strings stand in their variable.** A string is an object, but it never changes, so its identity rarely matters here. No example depends on `==` between strings. In the types this is the only value that stands for an object without a card, and `value.kind === 'string'` says so.
- `args` of `main` is not drawn. Nor are the `StringBuilder` behind `+`, the constructor of `Object`, and the preparation of the class `Main`.
- A variable without a first value appears when it gets one. Until then Java does not let the program read it.
- `ArrayList` is drawn with `size` and its elements. Its inner array with spare room is left out and mentioned. `LinkedList` nodes are how Java 8 does it, not something that the language promises.
- Of an exception only `message` is shown.
- A normal end of `try` gives no `finally` event. The lines in the block simply run.

**Who holds an exception.** While it looks for a handler, the state names it as `flying`. `catch` gives it to the running call as a value on its way (`from: 'caught'`), because the JVM puts the reference on the operand stack and the first instruction of the handler, such as `astore_1`, stores it. The event `declare` then gives it to the variable. Any other event ends the holding too: when the block of `catch` is empty, `javac` names no variable, so no `declare` comes. After the block, the exception is held only if the program stored it somewhere.

**An object never comes back.** Without a reference, a program has no way to get one. So an object that nothing leads to must stay so until the end. `comeBack` in `validate.ts` checks this for every state, in `npm test` and in `npm run traces`. It holds for what the recorder accepts. Weak references and `finalize`, which could break it, are not supported.

**Passing arguments.** Java passes by value. For an object, the reference is the value that is copied. Every text says it this way, and a test reads all of them.

## Connections

`layout.ts` calculates the arrows from the real position of the cards. They are drawn under the cards, start at a dot in the row that holds the reference, and end at the title of the object. An arrow that would cross a card goes around it. Several arrows to one object end side by side. The column of an object is chosen once for the whole trace, so cards do not jump. Arrows are only drawn on the wide layout. On a phone the label of the object is the connection: pressing it shows the object.

## Add an example

No change of the engine or the player is needed.

1. Add `content/visualizer/examples/<id>.ts` with `files`, `notes` and `checkpoints`. Copy a small one, such as `primitive-copy.ts`. About 25 lines of Java 8, no input, no random values, at most 72 characters in a line, one surprise.
2. Add an entry in `content/visualizer/catalog.ts`: title, objective, lesson. The Arabic title goes into `src/lib/ar.ts`.
3. `npm run traces -- --write <id>`. It records, compares and saves. **Read the events in the diff.**
4. Write notes only where the standard text of the event is not enough. A note finds its event by kind, text of the line and number, never by step.
5. A question names what is asked (`variable`, `objects`, `changed`, `method`, `output`, `frame`) and the options. The right answer is taken from the trace. Every wrong option should be a real misconception.
6. Add what a teacher would check by hand, with typed values, to `src/visualizer/traces.test.ts`.
7. `npm run traces`, `npm test`, and look at the page at phone and desktop width in both languages.

Never edit a file in `recorded/`.

## How the traces are verified

`npm run traces` (also part of `npm run verify`) does this for each program:

1. **Compile and run** with JDK 8, without any debugger. This output is the reference.
2. **Record**: the same unchanged program runs under JDI, the debugger interface of the JDK, one bytecode instruction at a time. Events come from what the instructions do. Names, types and columns come from the compiler's own tables and syntax tree. No regular expression reads Java.
3. **Second view**: at every line the recorder also reads the stopped machine: all frames, variables, fields, elements, and which object is which. It takes the results of the calls from the machine as well.
4. **Compare**: the engine of the website replays the events. Every state must be equal to the memory of the machine, every result equal, and the output equal to step 1.
5. **Third view**: the order of the lines must fit a separate run with the changed classes of the course harness.
6. **Test the test**: the script puts mistakes into every trace, one after the other (wrong value, variable, field, index, list, method, output). Each one must be found.

A saved trace carries a fingerprint of its program. `npm test` fails when the program changed without a new recording.

| Checked by a machine | Read by a person |
|---|---|
| Compilation, output, order of calls and constructors, parameters, variables, fields, static fields, identity of objects, elements, lists, results, path of exceptions, order of lines, right answers | The words of notes, questions and explanations in both languages, choice of the wrong options |
| | Which values are left out, see "Simplifications" |
| | States in the middle of a line. They come from the recorded instructions, but the comparison with the machine happens at the next line. An object that is not held by anything yet cannot be compared before that |

Steps 2 and 3 share the code that reads values and gives labels. A mistake there could be in both. Steps 1 and 5 and the typed values in the tests do not use that code.

## Supported in a trace

Used by the examples: classes, inheritance, constructors, static and instance fields, overloading, overriding, `if`, `for`, one-dimensional arrays, `ArrayList`, `LinkedList`, recursion, exceptions with `finally`, `System.out.println`. Tried with small programs, but in no example yet: interfaces with default methods, `while`, `do`, for-each over arrays and lists, `print`, `while (true)`. That one gives no loop events, because there is no condition to check.

The recorder **stops with an error** instead of guessing for: `&&`, `||` and `?:` in a condition, `for (;;)`, `switch`, lambdas, arrays of arrays, static fields in `Main`, `Integer` and the other wrapper objects, other library classes such as `HashMap`, `Scanner` or `Thread`, library code that calls back into the program (such as `println(object)` with an own `toString`), an element that gets the value it already had, a program that ends with an exception, and programs that are too long.

An `&&`, `||` or `?:` that only calculates a value shows its result and not its parts.

## Learning rules

- Questions stop the program before an event. The student predicts, sees the event, and then the reason. Every question can be skipped, or all of them turned off.
- **Nothing is saved.** No answer changes mastery, readiness, attempts or exams, and there is no new field in the database.
- Assumptions, not proven with students: 1.8 seconds for an event at normal speed, at most two questions for a program, and that a prediction before the event teaches more than watching.

## Use without a mouse, and other needs

- Left and Right move one event, Space plays, Home restarts, Escape closes the details. The keys do nothing in text fields, lists and dialogs. Every control has a name and a visible focus.
- A live region reads each event with its explanation when the student moves. While it plays, it is quiet.
- A change has a sign in front, words for screen readers, and a colour. Lost objects have a dashed border and a sentence. The running call says "running".
- With reduced motion nothing is animated. The arrows are never animated.
- Code, values, indexes, labels and the whole picture of the memory go left to right in Arabic too. The slider and the order of the panels follow the language.
- Not tested with a real screen reader or a real phone. That is Phase 8.

## Size and speed

See [performance.md](performance.md). The page and each example are loaded only when they are opened. The service worker stores all of them, so they work without a connection. Nothing comes from CheerpJ.

## Later: Phase 3.2, not started

Real events from supported programs that run in the browser. The player needs no change, because it only knows `ExecutionTrace`. Only a new source of events is needed.

- The recorder uses JDI. CheerpJ has no debugger interface, so this way does not exist in the browser.
- Likely way: change the program before it runs, so that it reports its own events. The site already ships `javac` 8, whose syntax tree can be used from Java in the browser. Changing the tree is safer than changing text. `java/harness/LineRecorder.java` already changes classes on the JDK, but reports lines only.
- To solve first: labels for objects without keeping them alive or calling the student's `hashCode`, order of evaluation in nested expressions, limits for events, depth and time, and how a program is stopped.
- The recordings of this phase are the test: the same 16 programs must give the same events in the browser.
- Interface to keep: `validateTrace` runs on every trace, whatever its source, and a trace says where it came from.

## Later: Phase 3.3, not started

Programs written by the student. Needs 3.2 first.

- A list of supported Java, checked on the syntax tree before the run. Everything else is named with its line: "a lambda in line 12 cannot be shown yet". Never a partly wrong picture.
- Programs that are too long are cut with a message, not shortened in silence.
- Honest limits: threads, input during the run, most library classes, very deep recursion and large arrays will stay out. The first run needs the CheerpJ download and a connection.
- Until then there is no button that promises this.
