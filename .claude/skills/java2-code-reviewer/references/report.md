# Review report

```markdown
## النتيجة: NN/100 (تقدير تعليمي، وليس درجة رسمية)

| Category | Points |
|---|---|
| Functional correctness | n/40 |
| Object-oriented design | n/20 or not assessed |
| Edge cases | n/15 |
| Code structure | n/10 |
| Readability | n/10 |
| Efficiency | n/5 |

**ما يعمل**: ...

**Tests**: P passed, F failed (JDK 8)
| Test | Input | Expected | Actual |

### 1. <cause in one line>
- المكان: `File.java`, line N
- ماذا يحدث: ...
- السبب: ...
- المفهوم: <Java concept> (`<topic-id>`)
- تلميح 1: ...
- تلميح 2: ...

**تحسينات اختيارية**: ... (at most two)
**الخطوة التالية**: ...
```

## Short example

Task: remove every even number from the list. The student wrote:

```java
for (int i = 0; i < list.size(); i++) {
    if (list.get(i) % 2 == 0) {
        list.remove(i);
    }
}
```

Tests: `[1, 2, 3]` passes. `[2, 4, 5]` gives `[4, 5]`, expected `[5]`.

### 1. الحلقة تتخطى العنصر الذي يأتي بعد المحذوف
- المكان: `Main.java`, line 3 of the loop
- ماذا يحدث: بعد حذف `2` من الموقع 0 ينتقل `4` إلى الموقع 0، ثم تصبح `i` تساوي 1، فلا يُفحص `4` أبدًا.
- السبب: الدالة `remove(i)` تنقل كل العناصر اللاحقة خطوة إلى اليسار.
- المفهوم: `ArrayList` removal (`collections`)
- تلميح 1: ارسم القائمة بعد أول حذف. أين صار العنصر `4`؟
- تلميح 2: هل يحدث النقل نفسه لو بدأت من آخر القائمة؟

This is one cause, even if several tests fail. A student who solves it with `Iterator`, a backwards loop, `i--` or `removeIf` is right in each case.
