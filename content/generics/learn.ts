import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'Generics let you write a class or a method once and use it with many types. The compiler still checks every use, so a wrong type is found before the program runs.',
    ar: 'تتيح لك الأنواع العامة (generics) كتابة صنف أو دالة مرة واحدة واستخدامها مع أنواع كثيرة. ويظل المترجم يفحص كل استخدام، فيُكتشف النوع الخطأ قبل تشغيل البرنامج.',
  },
  sections: [
    {
      title: 'Why not just Object?',
      body: {
        en: 'A box with an `Object` field accepts anything, but gives everything back as an `Object`. You need a cast, and a wrong cast crashes. With `Box<String>` the compiler knows what is inside, so there is no cast and no crash.',
        ar: 'الصندوق الذي يحتوي على حقل `Object` يقبل أي شيء، لكنه يعيد كل شيء من نوع `Object`. فتحتاج إلى تحويل، والتحويل الخطأ يوقف البرنامج. أما مع `Box<String>` فيعرف المترجم ما في الداخل، فلا تحويل ولا توقف.',
      },
      code: java`
class Box<T> {
    private T value;

    Box(T value) {
        this.value = value;
    }

    T get() {
        return value;
    }
}

public class Main {
    public static void main(String[] args) {
        Box<String> word = new Box<>("java");
        Box<Integer> number = new Box<>(41);
        System.out.println(word.get().length());
        System.out.println(number.get() + 1);
    }
}
`,
    },
    {
      title: 'T is a placeholder for a type',
      body: {
        en: 'In `class Box<T>`, the letter `T` stands for a type that is chosen later. `T` is the usual name, `E` is common for elements, and `K` and `V` for key and value. A class can have several: `Pair<A, B>`. Primitive types are not allowed, so write `Box<Integer>`.',
        ar: 'في `class Box<T>` يمثل الحرف `T` نوعًا يُختار لاحقًا. الاسم المعتاد `T`، ويُستخدم `E` للعناصر و`K` و`V` للمفتاح والقيمة. وقد يكون للصنف أكثر من نوع: `Pair<A, B>`. ولا يُسمح بالأنواع البدائية، فاكتب `Box<Integer>`.',
      },
      code: java`
class Pair<A, B> {
    private A first;
    private B second;

    Pair(A first, B second) {
        this.first = first;
        this.second = second;
    }

    A getFirst() {
        return first;
    }

    Pair<B, A> swap() {
        return new Pair<>(second, first);
    }

    @Override
    public String toString() {
        return first + "=" + second;
    }
}

public class Main {
    public static void main(String[] args) {
        Pair<String, Integer> p = new Pair<>("age", 20);
        Pair<Integer, String> q = p.swap();
        System.out.println(p + " " + q);
        System.out.println(q.getFirst() + 1);
    }
}
`,
    },
    {
      title: 'Generic methods',
      body: {
        en: 'A single method can have its own type parameter. It stands before the return type: `static <T> T last(T[] items)`. You do not have to name the type in the call, because Java works it out from the arguments.',
        ar: 'قد يكون للدالة الواحدة نوع خاص بها. يُكتب قبل نوع الإرجاع: `static <T> T last(T[] items)`. ولا تحتاج إلى كتابة النوع عند الاستدعاء، لأن Java تستنتجه من المعاملات.',
      },
      code: java`
public class Main {
    static <T> T last(T[] items) {
        return items[items.length - 1];
    }

    static <T> int count(T[] items, T wanted) {
        int count = 0;
        for (T item : items) {
            if (item.equals(wanted)) {
                count++;
            }
        }
        return count;
    }

    public static void main(String[] args) {
        String[] names = {"Ali", "Sara", "Ali"};
        Integer[] marks = {90, 75};
        System.out.println(last(names) + " " + last(marks));
        System.out.println(count(names, "Ali"));
    }
}
`,
    },
    {
      title: 'Bounds: T must be able to do something',
      body: {
        en: 'About a plain `T`, Java knows only that it is an `Object`. With `<T extends Comparable<T>>` you promise more, so `compareTo` is allowed. `<T extends Number>` allows `doubleValue()`. The word is always `extends`, for interfaces too.',
        ar: 'لا تعرف Java عن `T` العادي إلا أنه `Object`. ومع `<T extends Comparable<T>>` تَعِد بأكثر من ذلك فتصبح `compareTo` مسموحة. وتسمح `<T extends Number>` باستدعاء `doubleValue()`. والكلمة دائمًا `extends` حتى مع الواجهات.',
      },
      code: java`
public class Main {
    static <T extends Comparable<T>> T max(T[] items) {
        T best = items[0];
        for (T item : items) {
            if (item.compareTo(best) > 0) {
                best = item;
            }
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(max(new Integer[] {4, 11, 7}));
        System.out.println(max(new String[] {"fig", "plum"}));
    }
}
`,
    },
    {
      title: 'A list of dogs is not a list of animals',
      body: {
        en: 'A `Dog` is an `Animal`, but `List<Dog>` is not a `List<Animal>`. Otherwise someone could add a cat to your dogs. For a parameter that only reads, use a wildcard: `List<? extends Animal>` accepts a list of any kind of animal.',
        ar: 'كل `Dog` هو `Animal`، لكن `List<Dog>` ليست `List<Animal>`. وإلا لاستطاع أحد إضافة قطة إلى كلابك. مع معامل للقراءة فقط استخدم الرمز العام (wildcard): تقبل `List<? extends Animal>` قائمة من أي نوع من الحيوانات.',
      },
      code: java`
import java.util.*;

public class Main {
    static double sum(List<? extends Number> numbers) {
        double sum = 0;
        for (Number n : numbers) {
            sum += n.doubleValue();
        }
        return sum;
    }

    public static void main(String[] args) {
        List<Integer> whole = Arrays.asList(1, 2, 3);
        List<Double> parts = Arrays.asList(0.5, 0.25);
        System.out.println(sum(whole) + " " + sum(parts));
    }
}
`,
    },
    {
      title: 'Which way does the data flow?',
      body: {
        en: '`? extends T` is for reading: you get a `T` out, but you cannot add. `? super T` is for writing: you can add a `T`, but reading gives only an `Object`. A plain `?` means any type at all, for code that does not care, such as printing the size.',
        ar: 'تصلح `? extends T` للقراءة: تأخذ منها `T` لكنك لا تستطيع الإضافة. وتصلح `? super T` للكتابة: تستطيع إضافة `T` لكن القراءة تعطي `Object` فقط. أما `?` وحدها فتعني أي نوع، للكود الذي لا يهمه النوع مثل طباعة الحجم.',
      },
      code: java`
import java.util.*;

public class Main {
    static void addThree(List<? super Integer> target) {
        for (int i = 1; i <= 3; i++) {
            target.add(i);
        }
    }

    static void size(List<?> any) {
        System.out.println(any.size() + " items");
    }

    public static void main(String[] args) {
        List<Number> numbers = new ArrayList<>();
        numbers.add(0.5);
        addThree(numbers);
        System.out.println(numbers);
        size(numbers);
    }
}
`,
    },
    {
      title: 'What Java forgets at run time',
      body: {
        en: 'The type between `< >` exists only for the compiler. This is called type erasure. That is why `new T()`, `new T[10]` and `x instanceof List<String>` do not compile. A raw type such as `new ArrayList()` switches the checks off. Do not use it in new code.',
        ar: 'النوع المكتوب بين `< >` موجود للمترجم فقط، ويسمى هذا محو النوع (type erasure). لذلك لا تُترجم `new T()` ولا `new T[10]` ولا `x instanceof List<String>`. أما النوع الخام مثل `new ArrayList()` فيوقف الفحص، فلا تستخدمه في كود جديد.',
      },
      code: java`
List<String> a = new ArrayList<>();
List<Integer> b = new ArrayList<>();
System.out.println(a.getClass() == b.getClass());
System.out.println(a.getClass().getSimpleName());
`,
    },
  ],
  example: {
    title: 'A stack for any type',
    files: {
      'Stack.java': java`
import java.util.ArrayList;

public class Stack<E> {
    private ArrayList<E> items = new ArrayList<>();

    public void push(E item) {
        items.add(item);
    }

    public E pop() {
        if (items.isEmpty()) {
            return null;
        }
        return items.remove(items.size() - 1);
    }

    public int size() {
        return items.size();
    }

    public static <T extends Comparable<T>> T largest(Stack<T> s) {
        T best = null;
        for (T item : s.items) {
            if (best == null || item.compareTo(best) > 0) {
                best = item;
            }
        }
        return best;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        Stack<String> pages = new Stack<>();
        pages.push("home");
        pages.push("news");
        pages.push("article");
        System.out.println(pages.pop().toUpperCase());
        System.out.println(Stack.largest(pages) + " " + pages.size());

        Stack<Integer> numbers = new Stack<>();
        numbers.push(8);
        numbers.push(3);
        System.out.println(numbers.pop() + numbers.pop());
        System.out.println(numbers.pop());
    }
}
`,
    },
    notes: {
      en: 'One class serves strings and integers. `pages.pop()` is a `String`, so `toUpperCase()` works without a cast. `largest` is `static`, so it cannot use the `E` of the class. It declares its own `T` with a bound.',
      ar: 'يخدم صنف واحد النصوص والأعداد. نتيجة `pages.pop()` من نوع `String` فتعمل `toUpperCase()` بدون تحويل. والدالة `largest` من نوع `static` فلا تستطيع استخدام `E` الخاص بالصنف، بل تعرّف `T` الخاص بها مع شرط.',
    },
  },
  mistakes: [
    {
      wrong: java`
List names = new ArrayList();
names.add("Sara");
names.add(5);
for (Object o : names) {
    String s = (String) o;
    System.out.println(s.length());
}
`,
      right: java`
List<String> names = new ArrayList<>();
names.add("Sara");
names.add("Omar");
for (String s : names) {
    System.out.println(s.length());
}
`,
      result: 'crashes',
      why: {
        en: 'A raw `List` accepts anything, and the mistake appears only while running. With `List<String>`, the line `names.add(5)` does not even compile.',
        ar: 'تقبل `List` الخام أي شيء، ولا يظهر الخطأ إلا أثناء التشغيل. أما مع `List<String>` فلا يُترجم السطر `names.add(5)` أصلًا.',
      },
    },
    {
      wrong: java`
public class Main {
    static <T> T larger(T a, T b) {
        return a.compareTo(b) > 0 ? a : b;
    }

    public static void main(String[] args) {
        System.out.println(larger(3, 8));
    }
}
`,
      right: java`
public class Main {
    static <T extends Comparable<T>> T larger(T a, T b) {
        return a.compareTo(b) > 0 ? a : b;
    }

    public static void main(String[] args) {
        System.out.println(larger(3, 8));
    }
}
`,
      result: 'does not compile',
      why: {
        en: 'A plain `T` could be any class, and not every class has `compareTo`. The bound `extends Comparable<T>` promises it.',
        ar: 'قد يكون `T` العادي أي صنف، وليس كل صنف يملك `compareTo`. الشرط `extends Comparable<T>` يضمن وجودها.',
      },
    },
    {
      wrong: java`
import java.util.*;

public class Main {
    static double total(List<Number> prices) {
        double total = 0;
        for (Number p : prices) {
            total += p.doubleValue();
        }
        return total;
    }

    public static void main(String[] args) {
        List<Integer> prices = Arrays.asList(5, 10);
        System.out.println(total(prices));
    }
}
`,
      right: java`
import java.util.*;

public class Main {
    static double total(List<? extends Number> prices) {
        double total = 0;
        for (Number p : prices) {
            total += p.doubleValue();
        }
        return total;
    }

    public static void main(String[] args) {
        List<Integer> prices = Arrays.asList(5, 10);
        System.out.println(total(prices));
    }
}
`,
      result: 'does not compile',
      why: {
        en: 'A `List<Integer>` is not a `List<Number>`, even though an `Integer` is a `Number`. The wildcard `? extends Number` accepts both.',
        ar: 'ليست `List<Integer>` من نوع `List<Number>` مع أن `Integer` هو `Number`. الرمز `? extends Number` يقبل الاثنين.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
class Holder<T> {
    T item;

    void set(T item) {
        this.item = item;
    }
}

public class Main {
    public static void main(String[] args) {
        Holder<Integer> h = new Holder<>();
        h.set(6);
        int n = h.item * 2;
        System.out.println(n);
    }
}
`,
      options: ['6', '12', '66', 'It does not compile'],
      answer: 1,
      proof: 'output',
      why: {
        en: 'In a `Holder<Integer>`, the field has the type `Integer`. Java unwraps it for the multiplication, so no cast is needed.',
        ar: 'في `Holder<Integer>` يكون الحقل من نوع `Integer`. وتفك Java تغليفه عند الضرب، فلا حاجة إلى تحويل.',
      },
    },
    {
      id: 'c2',
      prompt: 'Which header declares a generic method?',
      options: [
        'static T first(T[] a)',
        'static <T> T first(T[] a)',
        'static T<T> first(T[] a)',
        'static T first<T>(T[] a)',
      ],
      answer: 1,
      why: {
        en: 'The type parameter `<T>` is declared before the return type. Without it, Java looks for a class called `T`.',
        ar: 'يُعرَّف النوع `<T>` قبل نوع الإرجاع. وبدونه تبحث Java عن صنف اسمه `T`.',
      },
    },
    {
      id: 'c3',
      prompt: 'Why does this fail to compile?',
      code: java`
List<Object> a = new ArrayList<String>();
a.add("x");
System.out.println(a);
`,
      options: [
        'A String is not an Object',
        'ArrayList is not a List',
        'A list of strings is not a list of objects',
        'The list is empty',
      ],
      answer: 2,
      proof: 'does not compile',
      why: {
        en: '`String` is an `Object` and `ArrayList` is a `List`. But the types between `< >` must match exactly, unless you use a wildcard.',
        ar: 'صحيح أن `String` هو `Object` وأن `ArrayList` هي `List`. لكن النوعين بين `< >` يجب أن يتطابقا تمامًا، إلا مع الرمز `?`.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
class Pair<A, B> {
    A a;
    B b;

    Pair(A a, B b) {
        this.a = a;
        this.b = b;
    }
}

public class Main {
    public static void main(String[] args) {
        Pair<String, Integer> p = new Pair<>("4", 4);
        System.out.println(p.a + p.b + (p.b + 1));
    }
}
`,
    options: ['445', '9', '441', '85'],
    answer: 0,
    proof: 'output',
    why: {
      en: '`p.a` is a `String`, so + joins texts from left to right. Only the brackets calculate: 4 + 1 = 5.',
      ar: 'نوع `p.a` هو `String`، لذلك تجمع + النصوص من اليسار إلى اليمين. الأقواس وحدها تحسب: 4 + 1 = 5.',
    },
  },
  {
    id: 'q2',
    prompt: 'Why does this fail to compile?',
    code: java`
class Bag<T> {
    private T[] items = new T[5];
}

public class Main {
    public static void main(String[] args) {
        Bag<String> b = new Bag<>();
        System.out.println(b);
    }
}
`,
    options: [
      'The array is too small',
      'Java does not know T at run time, so it cannot create T[]',
      'items must be public',
      'Bag needs a constructor',
    ],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: 'An array must know its element type when it is created, but `T` is erased. Use an `ArrayList<T>`, or `(T[]) new Object[5]`.',
      ar: 'يجب أن تعرف المصفوفة نوع عناصرها عند إنشائها، لكن `T` يُمحى. استخدم `ArrayList<T>` أو `(T[]) new Object[5]`.',
    },
  },
  {
    id: 'q3',
    prompt: 'What may you do with a parameter of type List<? extends Number>?',
    options: [
      'Add an Integer to it',
      'Add any Number to it',
      'Read its items as Number',
      'Nothing at all',
    ],
    answer: 2,
    why: {
      en: 'Whatever the real type is, every item is a `Number`. Adding is refused, because the list might be a `List<Double>`.',
      ar: 'مهما كان النوع الحقيقي فكل عنصر هو `Number`. أما الإضافة فمرفوضة لأن القائمة قد تكون `List<Double>`.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does this print?',
    code: java`
public class Main {
    static <T> void swap(T[] a, int i, int j) {
        T old = a[i];
        a[i] = a[j];
        a[j] = old;
    }

    public static void main(String[] args) {
        String[] s = {"a", "b", "c"};
        swap(s, 0, 2);
        swap(s, 0, 1);
        System.out.println(String.join("", s));
    }
}
`,
    options: ['abc', 'cba', 'bca', 'acb'],
    answer: 2,
    proof: 'output',
    why: {
      en: 'The first `swap` gives c, b, a. The second one exchanges the first two: b, c, a.',
      ar: 'تعطي `swap` الأولى c ثم b ثم a. وتبدّل الثانية أول عنصرين: b ثم c ثم a.',
    },
  },
  {
    id: 'q5',
    prompt: 'A method starts with `static <T extends Comparable<T>> T max(T a, T b)`. Which call does the compiler refuse?',
    options: ['max(3, 9)', 'max("a", "b")', 'max(new Object(), new Object())', 'max(2.5, 1.5)'],
    answer: 2,
    why: {
      en: '`Object` does not implement `Comparable`. `Integer`, `String` and `Double` all do.',
      ar: 'لا ينفذ `Object` الواجهة `Comparable`. أما `Integer` و`String` و`Double` فتنفذها.',
    },
  },
  {
    id: 'q6',
    prompt: 'What does this print?',
    code: java`
class Counter<T> {
    static int made = 0;

    Counter() {
        made++;
    }
}

public class Main {
    public static void main(String[] args) {
        new Counter<String>();
        new Counter<Integer>();
        new Counter<Integer>();
        System.out.println(Counter.made);
    }
}
`,
    options: ['1', '2', '3', 'It does not compile'],
    answer: 2,
    proof: 'output',
    why: {
      en: 'There is only one class `Counter`, whatever stands between `< >`. All three objects share the `static` field.',
      ar: 'يوجد صنف واحد `Counter` مهما كُتب بين `< >`. وتشترك الكائنات الثلاثة في الحقل `static`.',
    },
  },
  {
    id: 'q7',
    prompt: 'Why does this fail to compile?',
    code: java`
class Box<T> {
    private T value;

    static T make() {
        return null;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(Box.make());
    }
}
`,
    options: [
      'A static method cannot use the T of the class',
      'value is never used',
      'make must be private',
      'null is not a T',
    ],
    answer: 0,
    proof: 'does not compile',
    why: {
      en: '`T` is chosen for each object, and a `static` method has no object. Give the method its own type: `static <T> T make()`.',
      ar: 'يُختار `T` لكل كائن، والدالة `static` ليس لها كائن. أعطِ الدالة نوعًا خاصًا بها: `static <T> T make()`.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'Two boxes, two types',
    level: 'easy',
    files: { 'Main.java': java`
class Box<T> {
    private T value;
    private int changes = 0;

    Box(T value) {
        this.value = value;
    }

    void set(T next) {
        if (!next.equals(value)) {
            changes++;
        }
        value = next;
    }

    T get() {
        return value;
    }

    int getChanges() {
        return changes;
    }
}

public class Main {
    public static void main(String[] args) {
        Box<String> s = new Box<>("on");
        Box<Integer> n = new Box<>(10);
        s.set("off");
        s.set("off");
        n.set(n.get() + 5);
        System.out.println(s.get() + n.get());
        System.out.println(s.getChanges() + n.getChanges());
    }
}
` },
    steps: [
      { line: 'Box<String> s', say: { en: 'In this box, `T` is `String`. The value is on.', ar: 'في هذا الصندوق `T` هو `String`. والقيمة on.' } },
      { line: 'Box<Integer> n', say: { en: 'In this one, `T` is `Integer`. The value is 10.', ar: 'وفي هذا `T` هو `Integer`. والقيمة 10.' } },
      { line: 'changes++', say: { en: 'off is different from on, so this counts as a change.', ar: 'القيمة off تختلف عن on، فيزيد `changes`.' } },
      { line: 's.set("off")', nth: 2, say: { en: 'The same text again. `equals` is true, so `changes` stays 1.', ar: 'النص نفسه مرة أخرى. نتيجة `equals` صحيحة، فيبقى `changes` يساوي 1.' } },
      { line: 'n.set(n.get() + 5)', say: { en: '`n.get()` is an `Integer`, so + adds: 15. The value of `n` changed once.', ar: 'نوع `n.get()` هو `Integer`، لذلك تجمع + العددين: 15. تغيرت قيمة `n` مرة واحدة.' } },
      { line: 'System.out.println(s.get()', say: { en: 'A `String` and an `Integer`: + joins them.', ar: 'نص `String` وعدد `Integer`: علامة + تلصقهما.' } },
      { line: 'System.out.println(s.getChanges()', say: { en: 'Two `int` values: + adds them, 1 + 1.', ar: 'قيمتان من نوع `int`: علامة + تجمعهما، 1 + 1.' } },
    ],
  },
  {
    id: 't2',
    title: 'A generic method at work',
    level: 'easy',
    files: { 'Main.java': java`
import java.util.ArrayList;

public class Main {
    static <T> ArrayList<T> everySecond(T[] items) {
        ArrayList<T> result = new ArrayList<>();
        for (int i = 0; i < items.length; i += 2) {
            result.add(0, items[i]);
        }
        return result;
    }

    public static void main(String[] args) {
        Integer[] n = {1, 2, 3, 4, 5};
        String[] s = {"x", "y"};
        System.out.println(everySecond(n));
        System.out.println(everySecond(s));
        System.out.println(everySecond(n).get(0) + 1);
    }
}
` },
    steps: [
      { line: 'System.out.println(everySecond(n));', say: { en: 'The array is an `Integer[]`, so `T` is `Integer` for this call.', ar: 'المصفوفة من نوع `Integer[]`، إذن `T` هو `Integer` في هذا الاستدعاء.' } },
      { line: 'result.add(0, items[i])', say: { en: 'Index 0 holds 1. It goes to the front of the list.', ar: 'في المكان 0 العدد 1. يضعه `add(0, ...)` في بداية القائمة.' } },
      { line: 'result.add(0, items[i])', say: { en: 'Index 2 holds 3. It pushes the 1 back: 3, 1.', ar: 'في المكان 2 العدد 3. تدفع `add` العدد 1 إلى الخلف: 3 ثم 1.' } },
      { line: 'result.add(0, items[i])', say: { en: 'Index 4 holds 5: 5, 3, 1.', ar: 'في المكان 4 العدد 5، فتصبح `result`: 5 ثم 3 ثم 1.' } },
      { line: 'System.out.println(everySecond(s));', say: { en: 'Now `T` is `String`. Only index 0 is visited.', ar: 'الآن `T` هو `String`. ويُزار المكان 0 فقط.' } },
      { line: 'System.out.println(everySecond(n).get(0)', say: { en: 'The result is an `ArrayList<Integer>`. Its first item is 5, and 5 + 1 is 6.', ar: 'النتيجة `ArrayList<Integer>`. العنصر الأول 5، و5 + 1 تساوي 6.' } },
    ],
  },
  {
    id: 't3',
    title: 'The larger of two pairs',
    level: 'medium',
    files: { 'Main.java': java`
class Pair<T extends Comparable<T>> {
    private T a;
    private T b;

    Pair(T a, T b) {
        this.a = a;
        this.b = b;
    }

    T max() {
        return a.compareTo(b) >= 0 ? a : b;
    }

    boolean wins(Pair<T> other) {
        return max().compareTo(other.max()) > 0;
    }
}

public class Main {
    public static void main(String[] args) {
        Pair<Integer> x = new Pair<>(9, 10);
        Pair<Integer> y = new Pair<>(10, 2);
        Pair<String> s = new Pair<>("9", "10");
        System.out.println(x.max() + " " + s.max());
        System.out.println(x.wins(y));
        Pair<Integer> z = new Pair<>(x.max() + y.max(), 0);
        System.out.println(z.max() + " " + z.wins(x));
    }
}
` },
    steps: [
      { line: 'Pair<String> s', say: { en: 'The same signs, but these are texts.', ar: 'الرموز نفسها لكنها هنا نصوص `String`.' } },
      { line: 'System.out.println(x.max()', say: { en: 'As an `Integer`, 10 is larger than 9. As a `String`, "9" comes after "10", because the first characters are compared.', ar: 'مع `Integer` العدد 10 أكبر من 9. ومع `String` يأتي "9" بعد "10" لأن المقارنة تبدأ بالحرف الأول.' } },
      { line: 'System.out.println(x.wins(y))', say: { en: 'Both largest values are 10. `compareTo` gives 0, and 0 > 0 is false.', ar: 'أكبر قيمة في الاثنين 10. ترجع `compareTo` القيمة 0، و0 > 0 غير صحيحة.' } },
      { line: 'Pair<Integer> z', say: { en: '10 + 10 is calculated with numbers, so the pair holds 20 and 0.', ar: 'تُحسب 10 + 10 كأعداد، فيحتوي `z` على 20 و0.' } },
      { line: 'System.out.println(z.max()', say: { en: '20 is larger than 10, so `wins` returns `true`.', ar: 'العدد 20 أكبر من 10، لذلك ترجع `wins` القيمة `true`.' } },
    ],
  },
  {
    id: 't4',
    title: 'Copying between lists',
    level: 'exam',
    files: { 'Main.java': java`
import java.util.*;

public class Main {
    static <T> int copy(List<? extends T> from,
            List<? super T> to, int max) {
        int copied = 0;
        for (T item : from) {
            if (copied == max) {
                break;
            }
            if (!to.contains(item)) {
                to.add(item);
                copied++;
            }
        }
        return copied;
    }

    public static void main(String[] args) {
        List<Integer> a = Arrays.asList(4, 7, 4, 9);
        List<Object> all = new ArrayList<>();
        all.add("7");
        System.out.println(copy(a, all, 2) + " " + all);
        System.out.println(copy(a, all, 5) + " " + all);
        System.out.println(all.get(0).equals(all.get(2)));
    }
}
` },
    steps: [
      { line: 'all.add("7")', say: { en: 'A `List<Object>` accepts anything. This is the text 7, not the number.', ar: 'تقبل `List<Object>` أي شيء. وهذا النص 7 وليس العدد.' } },
      { line: 'to.add(item)', say: { en: '4 is not in the list yet, so it is added. `copied` becomes 1.', ar: 'العدد 4 غير موجود فيضاف. ويصبح `copied` يساوي 1.' } },
      { line: 'to.add(item)', say: { en: 'The number 7 does not equal the text "7", so it is added too. `copied` is 2.', ar: 'العدد 7 لا يساوي النص "7" فيضاف أيضًا. `copied` يساوي 2.' } },
      { line: 'break;', say: { en: 'The limit is reached, so the loop stops.', ar: 'وصلنا إلى الحد فتوقف `break` الحلقة.' } },
      { line: 'System.out.println(copy(a, all, 5)', say: { en: 'Second call. Only 9 is still missing, although the limit is 5.', ar: 'الاستدعاء الثاني لـ `copy`. العدد 9 وحده ناقص مع أن الحد 5.' } },
      { line: 'to.add(item)', say: { en: '4 and 7 are skipped, and 9 is added.', ar: 'يُتخطى 4 و7 ويضاف 9 بواسطة `add`.' } },
      { line: 'System.out.println(all.get(0)', say: { en: 'Index 0 is the text "7" and index 2 the number 7. `equals` between different classes is false.', ar: 'في المكان 0 النص "7" وفي المكان 2 العدد 7. نتيجة `equals` بين صنفين مختلفين `false`.' } },
    ],
  },
  {
    id: 't5',
    title: 'Linked nodes',
    level: 'exam',
    files: { 'Main.java': java`
class Node<E> {
    E item;
    Node<E> next;

    Node(E item, Node<E> next) {
        this.item = item;
        this.next = next;
    }
}

class Chain<E> {
    private Node<E> head;
    private int size;

    void push(E item) {
        head = new Node<>(item, head);
        size++;
    }

    E removeSecond() {
        E item = head.next.item;
        head.next = head.next.next;
        size--;
        return item;
    }

    @Override
    public String toString() {
        String s = size + ":";
        for (Node<E> n = head; n != null; n = n.next) {
            s += " " + n.item;
        }
        return s;
    }
}

public class Main {
    public static void main(String[] args) {
        Chain<Character> c = new Chain<>();
        for (char x = 'a'; x <= 'd'; x++) {
            c.push(x);
        }
        System.out.println(c);
        System.out.println(c.removeSecond());
        c.push('z');
        System.out.println(c.removeSecond() + " " + c);
    }
}
` },
    steps: [
      { line: 'head = new Node<>(item, head)', say: { en: 'Each new node points to the old head. So the last letter ends up in front.', ar: 'تشير كل عقدة جديدة إلى `head` القديم. لذلك يصبح آخر حرف في المقدمة.' } },
      { line: 'System.out.println(c);', say: { en: 'Four items from the front: d, c, b, a.', ar: 'في `c` أربعة عناصر من المقدمة: d ثم c ثم b ثم a.' } },
      { line: 'E item = head.next.item', say: { en: 'The head is d. The second node holds c.', ar: 'العقدة `head` هي d. والعقدة الثانية تحمل c.' } },
      { line: 'head.next = head.next.next', say: { en: 'd now points to b directly. The node with c is out of the chain.', ar: 'يشير d الآن إلى b مباشرة عبر `next`. وخرجت عقدة c من السلسلة.' } },
      { line: "c.push('z')", say: { en: 'z comes to the front: z, d, b, a.', ar: 'تضع `push` الحرف z في المقدمة: z ثم d ثم b ثم a.' } },
      { line: 'System.out.println(c.removeSecond() + " "', say: { en: 'The call runs first and removes d. Then `c` is turned into text, with three items left.', ar: 'يعمل الاستدعاء أولًا ويحذف d. ثم يتحول `c` إلى نص وفيه ثلاثة عناصر.' } },
    ],
  },
]
