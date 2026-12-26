# How to draw each concept

| Concept | Draw | Do not |
|---|---|---|
| Variables | A named box with the type. Mark the value that changed | Show a variable before its declaration or after its block ends |
| References | An arrow from the variable to the object. Two variables with one object: two arrows, one object | Put the object inside the variable |
| `null` | A box with the word `null` and no arrow | An arrow to an empty object |
| Method call | A new frame on top. Parameters get copies of the values. A copied reference points to the same object | Arrows between variables |
| Return | The frame disappears, and the value moves to the caller's expression | Keep local variables of a finished call |
| Constructor chain | Frames for `Dog(...)` and `Animal(...)`, one object with fields of both classes | Two objects for one `new` |
| Static field | A separate area for the class, outside every object | A copy in each object |
| Inheritance | The diagram from `ClassInfo`: arrow from subclass to superclass, dashed for `implements` | A hand-drawn diagram in the app |
| Dispatch | Two marked decisions: 1. compiler, from the variable type: which signature. 2. running program, from the object: whose version | One arrow from the variable type to the method body |
| Fields and static methods | Chosen by the variable type, no dispatch | The same animation as for overriding |
| Array | Cells with index above and `length` beside | Index `length` as a cell, except as a crossed-out ghost for the exception |
| 2D array | An array of references to rows. Rows may have different lengths | One solid block, when the lesson is about rows |
| `ArrayList` | Elements with index and `size`. For `remove(i)`, each later element moves one place left. Elements are references | Capacity, unless the lesson is about it |
| `LinkedList` | Nodes with links in both directions (Java's list is doubly linked), and a pointer that walks for `get(i)` | A jump directly to index i |
| `HashMap` | Key, `hashCode`, bucket, then `equals` inside the bucket. Two keys in one bucket show why both methods matter | Insertion order as if it were guaranteed |
| Exception | The frame is removed for each method without a matching `catch`. `finally` runs on the way. Then the `catch` block, or the end of the program | Return to the line after the throw |
| Recursion | One frame per call with its own parameter. Then the returns in reverse order with values | One frame whose value changes |
| `Iterator` | A cursor between elements. `remove` deletes the element that was returned last | A cursor on an element |

## Colour and layout

- Take the colours from the variables in `src/styles/tokens.css`, and add a second sign to each state: a word, a border style or an icon.
- Code left or on top, memory right or below. The code does not move between steps.
- One movement at a time, 200 to 400 ms, only for what changed.
- Right-to-left pages keep code, memory and array order left-to-right.
