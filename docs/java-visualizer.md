# Java visualizer

## Now

A trace page asks for the output first. Then the student moves through the program line by line, with buttons or the arrow keys, and sees the output so far and an explanation. The class diagrams are drawn from compiled classes. Steps are checked against real JDK 8 output by `npm run verify`.

It does not show variables, stack or heap, and has no Run, speed or restart control. The interface does not pretend to.

## Phase 3 proposal, not built

1. **Record, do not guess.** A development tool runs each trace on JDK 8 through the Java debugger interface and writes one event for each line: line, frames, variables, objects with an id, output. No parsing of Java with regular expressions.
2. **Snapshots.** Events become small fixed states. Going back shows an earlier snapshot, so it is always exact. Works offline.
3. **Rendering is separate.** The player only receives snapshots: code, frames, heap, references, output.
4. **First scenarios**: two variables with one object, passing by value, constructor order, overriding, array changes.
5. **Student code** later and only for a supported set of Java. Everything else says clearly that it is not supported.

Object ids and heap positions are a model for learning, not real memory addresses. The page must say this.
