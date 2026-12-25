# Interaction patterns

Pick the pattern from what the student must do, not for variety.

| Pattern | The student | Use for | In the app |
|---|---|---|---|
| Predict, then reveal | Writes or picks the output before seeing it | Dispatch, references, loops, string building | `Question` with `proof: 'output'`, or `Trace` |
| Step through | Moves one line at a time and reads what changed | Constructors, `super` chains, recursion, exceptions | `Trace.steps` |
| Contrast pair | Compares wrong and right code and names the difference | Overloading or overriding, `==` or `equals` | `mistakes[]` |
| Find the line | Picks the faulty line | Compile rules, off-by-one, `ClassCastException` | `Bug` |
| Complete the gap | Fills in the part that carries the idea | Constructors, `compareTo`, `catch` | `Problem` with a fuller `starter` |
| Explain in own words | Writes a reason, then compares it with a model answer | "Why is this abstract?" | Standalone page only |
| Sort into groups | Puts items into categories | Checked or unchecked exceptions, list or set or map | `Guide`, or standalone page |

Rules for all of them:

- The student commits to an answer before any feedback. If the answer is visible beside the question, there is no retrieval.
- A wrong answer gets a reason and another try.
- Checks are spread through the lesson and are not all at the end.
- Nothing counts against the student. Say so on a standalone page.

## Outline for a standalone page

1. Title and the objective in one sentence.
2. The problem: code that is repetitive or wrong.
3. Idea 1, with a prediction.
4. Idea 2, with a step-through or a contrast pair.
5. Checkpoint with feedback for every option.
6. A small task with the hint ladder. Each hint is a button that reveals one level, and the solution has its own button with a confirmation.
7. "Say the rule without looking", then the model sentence.

Build notes: one HTML file, no external requests, native `<button>`, `<fieldset>` and `<details>`, and `lang` and `dir` set on the page and on every code block. Program output on the page comes from a real JDK 8 run, copied and never typed from memory.

## Feedback model

For a program where `Animal a = new Dog(); a.sound();` prints `Woof`:

- **Right option, `Woof`**: "The object is a `Dog`, so Java runs `Dog`'s version. The variable type only decides which calls compile."
- **Option `...` (the `Animal` version)**: "This would be true if the variable type picked the method. Java looks at the object while the program runs."
- **Option "does not compile"**: "`Animal` declares `sound()`, so the call compiles. It would fail for a method that only `Dog` has."

The app stores one `why` per question, so there combine these: the reason first, then the most tempting wrong belief.
