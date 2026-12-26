# Trace model

## What the app records today

There are two kinds.

**Visualizer** (`content/visualizer/`): typed events with variables, frames, objects, references and output, recorded from a real run and compared with the memory of JDK 8. Format in `content/visualizer/types.ts`, meaning of each event in `docs/java-visualizer.md`. Use it for everything about memory and calls.

**Trace exercises** of the topics: `Trace.steps` names a line and explains it. `java/harness/LineRecorder.java` records which lines ran and how much was printed. `content/recorded/<topic>.json` stores `{ file, line, output }` for each step. Variables, stack and heap are **not** recorded there.

## Snapshot format for prototypes

Only for a standalone page outside the app. The app has its own types, see above.

```ts
type Value = { is: 'primitive'; text: string } | { is: 'ref'; to: string } | { is: 'null' }
interface Frame { method: string; line: number; vars: { name: string; type: string; value: Value }[] }
interface HeapObject { id: string; type: string; fields: { name: string; value: Value }[] }
interface Snapshot {
  line: number            // the line that has just run
  event: 'line' | 'call' | 'return' | 'throw' | 'catch'
  stack: Frame[]          // first is main, last is the running method
  heap: HeapObject[]
  output: string          // everything printed so far
  say: { en: string; ar: string }
}
```

- `line` is the line that **has just run**. Say this on screen, because debuggers show the line that runs next.
- Each snapshot is complete, with no "changes since the last one".
- Highlight changes by comparing two neighbouring snapshots.

## Example

```java
class Point {
    int x;

    Point(int x) {
        this.x = x;
    }
}

public class Main {
    public static void main(String[] args) {
        Point a = new Point(1);
        Point b = a;
        b.x = 5;
        System.out.println(a.x);
    }
}
```

Output:

```text
5
```

| Step | Line | Stack (`main`) | Heap | Output |
|---|---|---|---|---|
| 1 | 11 | a → Point#1 | Point#1 { x = 1 } | |
| 2 | 12 | a → Point#1, b → Point#1 | Point#1 { x = 1 } | |
| 3 | 13 | a → Point#1, b → Point#1 | Point#1 { x = 5 } | |
| 4 | 14 | a → Point#1, b → Point#1 | Point#1 { x = 5 } | 5 |

Step 2 is the one that matters: a second arrow appears, not a second object. Ask for the prediction there.

## Checking snapshots

In a scratch copy, print the values after each line, together with `a == b` for references. Compare the prints with the snapshots. Two variables have the same `to` exactly when `==` prints `true`.
