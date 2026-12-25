# Hint ladder

## Rules for each level

1. **Concept.** Name the idea or ask about it. No keyword and no code. The student should think "oh, it is about X".
2. **Java feature.** Name the keyword, class or rule, and one fact about it.
3. **Algorithm.** The steps in order, in words. No code lines that can be copied.
4. **Partial code.** The structure with a marked gap where the learning is. Never leave only a trivial gap such as a closing brace.
5. **Full solution.** Only on explicit request. Explain each decision, then give a similar task.

A hint answers the student's current obstacle. Read their attempt first: if the loop is right and the condition is wrong, every level is about the condition.

## Worked example

Exercise: *Write `static int countLong(ArrayList<String> words, int min)` that returns how many words have at least `min` letters.*

Student's attempt, which returns 1 for `[tea, coffee, juice]` with `min` 5, where 2 is expected:

```java
static int countLong(ArrayList<String> words, int min) {
    int count = 0;
    for (String w : words) {
        if (w.length() > min) {
            count++;
        }
    }
    return count;
}
```

- **Level 1**: «الحلقة عندك سليمة. ركّز على كلمة واحدة: `juice` طولها 5 و`min` قيمتها 5. هل السؤال يريد أن نعدّها؟»
- **Level 2**: «عبارة at least لها عامل مقارنة (comparison operator) محدد في Java. قارن بين معنى `>` ومعنى `>=`.»
- **Level 3**: «لكل كلمة: خذ طولها، ثم زد العداد إذا كان الطول يساوي `min` أو أكبر منه.»
- **Level 4**:

  ```text
  if (w.length() ____ min) {
      count++;
  }
  ```

- **Level 5**: change `>` to `>=`. «العبارة at least تشمل الحد نفسه. هذا خطأ شائع اسمه boundary error.» Then ask for `countBetween(words, min, max)`.

## Moving between levels

- The student tried again and is closer: stay on the level and point at what improved.
- The student repeats the same mistake: go up one level.
- The student solved it at level 3 or higher: give a similar task without hints. Solving with help is not the same as knowing it.
