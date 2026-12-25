# Question record

```markdown
### <ID>: <short title>
- Topic: <title> (`<topic-id>`) | Objective: The student can ...
- Type: ... | Difficulty: ... | Time: ~N min | Marks: N
- Verified: JDK 8 run | not run (reason)

**Question** (English, with code)

**Answer**: ...
**Why** (en / ar): ...
**Common mistakes**: <wrong answer>: <the belief behind it>
**Hints**: 1 concept, 2 Java feature, 3 steps, 4 partial code
**Tests** (code questions): visible: ... | hidden: ...
```

IDs: on paper `TOPIC-TYPE-NN`, such as `INH1-OUT-03`. In the app follow the ids already in the topic file (`q1`, `t1`, `b1`, `p1`). Never reuse the id of a deleted item, because saved answers would attach to the new one.

Fields that `content/types.ts` does not have yet, such as objective, minutes and common mistakes, stay in the record. Do not add them to the types without approval.

## Example

### POLY-OUT-01: Which describe runs?
- Topic: Polymorphism (`polymorphism`) | Objective: The student can predict which version of an overridden or overloaded method runs.
- Type: Predict the output | Difficulty: Hard | Time: ~3 min | Marks: 3
- Verified: JDK 8 run

What does this program print?

```java
class Shape {
    void draw(Object o) {
        System.out.println("Shape-Object");
    }
}

class Circle extends Shape {
    void draw(Object o) {
        System.out.println("Circle-Object");
    }

    void draw(String s) {
        System.out.println("Circle-String");
    }
}

public class Main {
    public static void main(String[] args) {
        Shape s = new Circle();
        s.draw("red");
        ((Circle) s).draw("red");
    }
}
```

Output:

```text
Circle-Object
Circle-String
```

**Why** (en): The compiler picks the signature from the variable type. `Shape` has only `draw(Object)`. While the program runs, Java uses `Circle`'s version of that signature. After the cast, the compiler can see `draw(String)`.

**Why** (ar): يختار المترجم التوقيع (signature) من نوع المتغير، و`Shape` ليس فيه إلا `draw(Object)`. وأثناء التشغيل تنفّذ Java نسخة `Circle` من هذا التوقيع. وبعد التحويل (cast) يستطيع المترجم أن يرى `draw(String)`.

**Common mistakes**: `Circle-String` first: thinks the object also decides the overload. `Shape-Object` first: thinks the variable type decides the override.

**Hints**: 1. Two decisions happen at two different times. 2. Overloads are chosen while compiling, overrides while running. 3. Write down which `draw` signatures `Shape` has, then look for that signature in `Circle`. 4. The first call can only be `draw(Object)`. Whose version runs?

## Rubric for a written code question

| Part | Marks | Full | Half | Zero |
|---|---|---|---|---|
| Correct behaviour | 50% | All tests pass | Part of the tests, in proportion | None pass |
| OOP requirement | 25% | Uses the asked structure | Structure is there but misused | Missing |
| Edge cases | 15% | All hidden edge tests pass | Some | None |
| Readability | 10% | Clear names, no repeated code | Minor problems | Hard to follow |

On a handwritten exam, a missing semicolon or import costs little. The marks are for the idea that the question tests.

## Paper template

```markdown
# CS102 mock exam: <title>
Practice paper. Not an official university exam.
Time: N minutes | Total: N marks | Topics: ...

Instructions: ...

Section A: Multiple choice (N marks)
Section B: Output and tracing (N marks)
Section C: Find the error (N marks)
Section D: Programming (N marks)
```

The key is a separate document with the records, the rubric and the blueprint.
