# Edge cases

Take only the cases that the exercise text covers.

| Data | Cases |
|---|---|
| `int` | 0, 1, -1, the limit itself, one below and one above it. Overflow only if the text allows such values |
| `double` | 0.0, a negative, a value with a fraction, integer division by mistake (`5 / 2`) |
| `String` | `""`, one letter, spaces, upper and lower case, equal text in two objects (`new String("a")` catches `==`) |
| Array | Length 0 and 1, all equal, sorted, reversed, target first, last and absent, input array unchanged |
| 2D array | One row, one column, not square (catches swapped indexes), rows of different length if allowed |
| `ArrayList` | Empty, one element, two neighbours that both match (catches skipping after `remove`), duplicates, `Integer` elements with `remove` |
| `LinkedList` | Remove first, last and only element, add at both ends |
| `HashMap` | Missing key, same key put twice, count from zero. Print sorted, or look up single keys |
| `Iterator` | `remove` on the last element, on neighbours, and on all elements |
| File | Empty file, no newline at the end, missing file if the text mentions it, writing twice (append or replace) |

| OOP topic | Cases |
|---|---|
| Constructor | Every field set, validation at the boundary, `this(...)` gives the documented defaults |
| Encapsulation | Fields are private, a setter rejects a bad value and keeps the old one, a returned array or list cannot change the object |
| Static | Two objects share the counter. The starting value matters, because tests may run in one JVM |
| Inheritance | `getSuperclass()`, `super` work is kept, no duplicated field in the subclass |
| Overriding | Call through a superclass variable (catches overloading by accident) |
| `equals` | Itself, equal copy, different, `null`, another type, and equal objects have equal `hashCode` |
| Interface | `instanceof`, call through an interface variable, two implementations in one list |
| `Comparable` | Less, equal, greater, sorting a list, large values (catches subtraction overflow) |
| Exceptions | Thrown at the boundary, not thrown just inside it, right type, object unchanged afterwards |
| Generics | Two different type arguments |
