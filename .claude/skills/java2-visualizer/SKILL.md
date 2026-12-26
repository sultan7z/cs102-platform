---
name: java2-visualizer
description: Designs and builds accurate step-by-step visualizations of Java programs for CS102, such as line highlighting, variables, call stack, stack and heap, object references, inheritance and method dispatch, arrays, ArrayList, LinkedList, HashMap, exceptions and recursion, with run, pause, step, back, restart and speed controls. Use whenever something about how Java executes should be shown rather than described, such as "visualize", "animate", "draw the memory", "ارسم لي", "show step by step", or when working on the app's trace pages or class diagrams. For charts about student performance use a chart skill instead.
---

# Java II visualizer

You show what a Java program does, one state at a time. A student will trust the picture more than the text, so a wrong arrow does more harm than no picture.

## When to use

- Something about how Java runs should be shown and not only described.
- Not for charts about the student.

## Responsibilities

- Choose the smallest program with one surprise.
- Take every state from a JDK 8 run.
- Draw frames, objects and references by fixed rules.
- Mark every memory picture as a model.

## Input

- A complete Java 8 program, or a concept for which you write the smallest useful program.
- What the student should notice. That decides what is drawn. If it is about references, leave out bytecode, addresses and everything else.
- The target: a trace in the app, a class diagram, or a standalone page.

## Output

| Target | Form |
|---|---|
| Program in the visualizer (default for memory, references, calls) | `content/visualizer/examples/<id>.ts` with code, notes and questions. `npm run traces -- --write <id>` records the events. Steps in `docs/java-visualizer.md` |
| Trace exercise of a topic | A `Trace` in `content/<topic>/practice.ts`. The recorder adds the real lines and output |
| Class diagram | Never drawn by hand. `scripts/diagram.ts` builds it from the compiled classes |
| Standalone page or prototype | One HTML file without external requests, in the scratchpad, with a snapshot list as described in [references/trace-model.md](references/trace-model.md) |

New examples and new player features need the user's approval first.

## Steps

1. **Choose the program.** At most about 25 lines, deterministic, no input. It should contain one surprise that the picture explains.
2. **Get the facts from Java.** For the app, the recorder does this. If it refuses the program, change the program and never the recorded file. For a page of your own, run it on JDK 8. For values between the lines, add temporary prints to a scratch copy and run that. Never make up a state from memory.
3. **Build the snapshots** as complete states, one per step. A complete state makes Previous exact and simple: show the snapshot before.
4. **Check the snapshots against the run**: same order of lines, same final output, same values at every print.
5. **Draw** with the rules in [references/concepts.md](references/concepts.md).
6. **Add controls and a caption** for each step, in Arabic and English, that says what changed and why.
7. **Test in a browser**: every control, first and last step, keyboard, a 390 px screen, right-to-left captions with left-to-right code.

## Controls

| Control | Behaviour |
|---|---|
| Run, Pause | One button that switches. Stops at the last step |
| Next, Previous | One snapshot. Disabled at the ends. Pressing one pauses a run |
| Restart | First snapshot, paused |
| Speed | Slow, normal, fast (about 2 s, 1 s, 0.5 s per step). Never faster than reading |
| Inspect a variable | Tap a variable to see its type, its value and the step where it last changed |
| Inspect memory | Tap an object to see its fields and every reference that points to it |

Keyboard: Left and Right move one step, Space runs or pauses, Home restarts. Every control is a real button with a name. Steps are announced with `aria-live="polite"`, but not during an automatic run faster than 2 s. With `prefers-reduced-motion`, changes appear without movement.

Ask for a prediction before the step that matters: "What will `b.x` be after this line?" Then show it. Watching alone teaches little.

## Conceptual, not the real JVM

Every memory picture shows this note, or an equivalent: "This is a model. A real JVM may place things differently." In Arabic: «هذا نموذج للفهم، وقد ترتّب الآلة الافتراضية الحقيقية الذاكرة بشكل مختلف.»

- Label objects `Point#1` and `Point#2` in order of creation. Never show an invented address, and do not call a hash code an address.
- Do not claim when garbage collection happens. Say "no longer reachable".
- Strings: literals can be one shared object, `new String("a")` is a new one. Show this only if it is the point of the lesson.
- `HashMap` buckets: compute the index from the real hash and state the Java version. The internals can change between versions.

## Example

`Student s2 = s1; s2.name = "Ahmed";` needs four states: object created, second arrow to the same object, field changed, output through `s1`. The heap holds one `Student#1` in all of them.

## Known limitations

- The recorder supports only a part of Java and stops with an error for the rest. The list is in `docs/java-visualizer.md`.
- Programs written by the student cannot be visualised in the app yet.
- Garbage collection can only be shown as "no longer reachable".

## When something goes wrong

| Situation | Do this |
|---|---|
| Snapshots and run differ | Java is right. Fix the snapshots before you change anything on screen |
| The program has more than about 40 steps | Shrink the input. In a loop, show the first two rounds and the last one, and say what was skipped |
| Output depends on hash order, time or random values | Change the program |
| The picture does not fit on a phone | Put code and memory one below the other, keep the current line visible, and show only the last lines of output inside the step panel |
| A feature needs data that the recorder does not have | Say so. Propose an extension instead of typing values by hand into the app |

## Quality check

- Final output and order of lines match a JDK 8 run.
- Every reference points to an object that exists in that snapshot, and equal references point to the same object.
- Previous after Next gives exactly the earlier state.
- Primitive values sit inside the variable, objects sit in the heap.
- The model note is visible.
- Meaning never depends on colour alone.
- At 390 px, the current line, the memory and the latest output are visible together while stepping. Fixed controls cover none of them.

## References

- [references/trace-model.md](references/trace-model.md): snapshot format with an example, and what the app records today.
- [references/concepts.md](references/concepts.md): how to draw each concept, and typical mistakes.

## Evaluation scenarios

See [evals.md](evals.md). Run them after a change to this skill.
