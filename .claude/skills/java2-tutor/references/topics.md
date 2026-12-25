# Topics, prerequisites and misconceptions

The course order is `outline` in `content/course.ts`. If this table and that file disagree, the file wins.

| Topic | App topic id | Needs first | Misconceptions to listen for |
|---|---|---|---|
| Arrays | `cs101-review` | Loops | `length` is the last index. `a = b` copies the array |
| Multidimensional arrays | `arrays-2d` | Arrays, nested loops | A 2D array is one block. All rows have the same length. `m.length` counts columns |
| Classes and objects | `class-design-1` | Methods | A variable holds the object itself. Two objects with equal fields are `==` |
| Constructors | `class-design-1` | Classes | The default constructor stays after you write another one. `void Student()` is a constructor |
| Method overloading | `class-design-1` | Methods | A different return type is enough. The runtime type of the argument picks the overload |
| Encapsulation | `class-design-2` | Constructors | A getter that returns a private array is safe |
| Access modifiers | `class-design-2` | Encapsulation | `private` means private to the object (it means the class). `protected` means subclasses only (it also includes the package) |
| Static members | `class-design-2` | Objects | A static method can use `this`. Each object has its own copy of a static field |
| Abstract classes | `class-design-2`, `polymorphism` | Inheritance basics | An abstract class cannot have a constructor or fields |
| Inheritance | `inheritance-1` | Encapsulation, constructors | A subclass does not contain the private fields. Constructors are inherited |
| Method overriding | `inheritance-1` | Inheritance, overloading | A changed parameter list still overrides. Static methods and fields are overridden |
| Superclass references, `instanceof` | `inheritance-2` | Overriding | The variable type changes the object. The variable type decides which override runs |
| Polymorphism | `polymorphism` | Superclass references | A cast converts the object. A call may use any method the object has |
| Interfaces | `polymorphism` | Abstract classes | A class can implement only one. The implementing method may be package-private |
| Comparable, Comparator | `polymorphism` | Interfaces | `compareTo` must return exactly -1, 0 or 1. Subtracting two ints is always safe |
| ArrayList | `collections` | Arrays, objects | `remove(1)` on a list of `Integer` removes the value 1. Removing while counting up visits every element |
| LinkedList | `collections` | ArrayList | `get(i)` is as fast as in `ArrayList` |
| Iterator | `collections` | ArrayList | `list.remove` is allowed inside a for-each loop. The result is always an exception |
| HashMap | `collections` | `equals`, collections | It keeps insertion order. A mutable key can change safely |
| Collections Framework | `collections` | Interfaces | `Collection` and `Collections` are the same. `Map` is a `Collection` |
| Generics | `generics` | Collections, inheritance | `List<Dog>` is a `List<Animal>`. `ArrayList<int>` works |
| Exception handling | `exceptions-files-lambdas` | Inheritance | `finally` is skipped after `return`. The order of `catch` blocks does not matter |
| File I/O | `exceptions-files-lambdas` | Exceptions | `new PrintWriter(name)` appends. Output is on disk before `close` |
| Object-oriented design | All, and `content/project.ts` | Inheritance, interfaces | More inheritance is better design. "Has a" can be written with `extends` |

## Diagnostic questions

One quick question tells you whether the prerequisite is there.

- **References**: after `b = a; b.x = 5;`, what is `a.x`?
- **Overriding**: with `Animal a = new Dog(); a.sound();`, whose `sound` runs, and who decides: the compiler or the running program?
- **Static**: three objects are created and each constructor does `count++`. What is `count` if it is static? If it is not?
- **Overloading or overriding**: `Dog` has `sound(int times)` and `Animal` has `sound()`. Which word describes this?
- **Abstract or interface**: three classes share a field and one method body. Which one do you choose, and why?
- **Exceptions**: what prints if the first line of a `try` block throws and there is a `finally`?
