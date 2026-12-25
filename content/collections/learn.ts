import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'Collections store many objects and grow by themselves. Each one is good at something else: order, speed, no duplicates, or lookup by key. Most of the skill is choosing the right one.',
    ar: 'تخزن المجموعات (Collections) كائنات كثيرة وتكبر تلقائيًا. ولكل واحدة ميزة مختلفة: الترتيب، أو السرعة، أو منع التكرار، أو البحث بالمفتاح. وأهم مهارة هي اختيار المناسبة.',
  },
  sections: [
    {
      title: 'ArrayList: an array that grows',
      body: {
        en: '`add` puts an item at the end, `add(i, x)` inserts it, `get(i)` reads, `set(i, x)` replaces and `remove(i)` deletes. After an insert or a delete, the items behind move. Between `< >` only object types are allowed, so use `Integer` and not `int`.',
        ar: 'تضيف `add` عنصرًا في النهاية، وتُدخله `add(i, x)` في مكان محدد، وتقرأ `get(i)`، وتستبدل `set(i, x)`، وتحذف `remove(i)`. بعد الإدخال أو الحذف تتحرك العناصر التي بعده. وبين `< >` لا يُسمح إلا بأنواع الكائنات، فاستخدم `Integer` وليس `int`.',
      },
      code: java`
ArrayList<String> days = new ArrayList<>();
days.add("Sun");
days.add("Tue");
days.add(1, "Mon");
days.set(0, "Sunday");
System.out.println(days + " " + days.size());
days.remove(1);
System.out.println(days.get(1) + " " + days.contains("Mon"));
`,
    },
    {
      title: 'Search and sort with Arrays and Collections',
      body: {
        en: 'For arrays, use `Arrays.sort`, `Arrays.toString` and `Arrays.binarySearch`. For lists, use the same methods in `Collections`. Binary search works only on sorted data. It returns the index, or a negative number if the value is missing: minus the place where it belongs, minus 1.',
        ar: 'مع المصفوفات استخدم `Arrays.sort` و`Arrays.toString` و`Arrays.binarySearch`. ومع القوائم استخدم الدوال نفسها في `Collections`. يعمل البحث الثنائي مع البيانات المرتبة فقط. ويرجع رقم المكان، أو عددًا سالبًا إذا لم يجد القيمة: سالب مكانها المناسب ناقص 1.',
      },
      code: java`
int[] marks = {70, 95, 60, 88};
Arrays.sort(marks);
System.out.println(Arrays.toString(marks));
System.out.println(Arrays.binarySearch(marks, 88));
System.out.println(Arrays.binarySearch(marks, 80));
`,
    },
    {
      title: 'LinkedList: fast at both ends',
      body: {
        en: 'A `LinkedList` stores each item in a node that knows its neighbours. Adding and removing at the ends is fast, so it makes a good queue. `get(i)` is slow, because it walks from node to node.',
        ar: 'تخزن `LinkedList` كل عنصر في عقدة تعرف جيرانها. الإضافة والحذف من الطرفين سريعان، لذلك تصلح طابورًا (queue). أما `get(i)` فبطيئة لأنها تمشي من عقدة إلى عقدة.',
      },
      code: java`
LinkedList<String> line = new LinkedList<>();
line.addLast("Ali");
line.addLast("Sara");
line.addFirst("VIP");
System.out.println(line.removeFirst() + " " + line);
System.out.println(line.getFirst() + " " + line.getLast());
`,
    },
    {
      title: 'HashSet: no duplicates, no order',
      body: {
        en: 'A set keeps each value once. `add` returns `false` if the value was already there. `contains` is very fast. The order in which a `HashSet` prints is not defined, so never rely on it. Your own classes need both `equals` and `hashCode`.',
        ar: 'تحتفظ المجموعة (set) بكل قيمة مرة واحدة. ترجع `add` القيمة `false` إذا كانت القيمة موجودة. و`contains` سريعة جدًا. ترتيب الطباعة في `HashSet` غير محدد فلا تعتمد عليه. وتحتاج أصنافك إلى `equals` و`hashCode` معًا.',
      },
      code: java`
HashSet<String> seen = new HashSet<>();
System.out.println(seen.add("cat"));
System.out.println(seen.add("cat"));
System.out.println(seen.size() + " " + seen.contains("cat"));
`,
    },
    {
      title: 'TreeSet: no duplicates, always sorted',
      body: {
        en: 'A `TreeSet` keeps its values in order. It uses `compareTo`, or a `Comparator` that you give to the constructor. `first()` and `last()` give the ends. Two values with a comparison of 0 count as the same.',
        ar: 'تُبقي `TreeSet` القيم مرتبة. تستخدم `compareTo` أو مقارنًا `Comparator` تعطيه للمُنشئ. وتعطي `first()` و`last()` الطرفين. وإذا كانت نتيجة المقارنة 0 تُعد القيمتان متساويتين.',
      },
      code: java`
TreeSet<Integer> set = new TreeSet<>();
set.add(30);
set.add(10);
set.add(20);
set.add(10);
System.out.println(set);
System.out.println(set.first() + " " + set.last());
System.out.println(set.higher(10));
`,
    },
    {
      title: 'HashMap: look things up by key',
      body: {
        en: 'A map stores pairs of a key and a value. Each key exists once, so a second `put` replaces the value. `get` returns `null` for an unknown key, and `getOrDefault(key, 0)` avoids that. Loop over `keySet()`, or over `entrySet()` for both parts.',
        ar: 'تخزن الخريطة (map) أزواجًا من مفتاح وقيمة. كل مفتاح موجود مرة واحدة، لذلك تستبدل `put` الثانية القيمة. ترجع `get` القيمة `null` مع مفتاح غير موجود، وتتجنب ذلك `getOrDefault(key, 0)`. كرر على `keySet()` أو على `entrySet()` للاثنين معًا.',
      },
      code: java`
HashMap<String, Integer> stock = new HashMap<>();
stock.put("pen", 5);
stock.put("cup", 2);
stock.put("pen", stock.get("pen") + 10);
System.out.println(stock.get("pen") + " " + stock.size());
System.out.println(stock.get("bag"));
System.out.println(stock.getOrDefault("bag", 0));
`,
    },
    {
      title: 'PriorityQueue: the smallest leaves first',
      body: {
        en: '`add` puts an item in, `peek` shows the smallest and `poll` removes it. The order comes from `compareTo` or from a `Comparator`. Only `poll` gives the sorted order: printing the queue does not.',
        ar: 'تضيف `add` عنصرًا، وتعرض `peek` الأصغر، وتخرجه `poll`. يأتي الترتيب من `compareTo` أو من `Comparator`. ولا يظهر الترتيب إلا مع `poll`، أما طباعة الطابور فلا تعطي ترتيبًا صحيحًا.',
      },
      code: java`
PriorityQueue<Integer> q = new PriorityQueue<>();
q.add(40);
q.add(10);
q.add(30);
System.out.println(q.peek() + " " + q.size());
while (!q.isEmpty()) {
    System.out.print(q.poll() + " ");
}
System.out.println();
`,
    },
    {
      title: 'Iterator and ListIterator',
      body: {
        en: 'An `Iterator` walks through a collection with `hasNext()` and `next()`. Its `remove()` deletes the item that `next()` just gave, and it is the safe way to delete while looping. A `ListIterator` works on lists only. It can also go back with `previous()`, replace with `set` and insert with `add`.',
        ar: 'يمر `Iterator` على المجموعة باستخدام `hasNext()` و`next()`. وتحذف دالته `remove()` العنصر الذي أعطته `next()`، وهي الطريقة الآمنة للحذف أثناء التكرار. أما `ListIterator` فيعمل مع القوائم فقط، ويستطيع الرجوع بـ `previous()` والاستبدال بـ `set` والإدخال بـ `add`.',
      },
      code: java`
ArrayList<Integer> n = new ArrayList<>(Arrays.asList(4, 7, 9));
Iterator<Integer> it = n.iterator();
while (it.hasNext()) {
    if (it.next() % 2 != 0) {
        it.remove();
    }
}
System.out.println(n);
ListIterator<Integer> li = n.listIterator();
li.next();
li.add(5);
System.out.println(n + " " + li.previous());
`,
    },
  ],
  example: {
    title: 'Counting the words of a text',
    files: {
      'WordCounter.java': java`
import java.util.ArrayList;
import java.util.HashMap;
import java.util.TreeSet;

public class WordCounter {
    private HashMap<String, Integer> counts = new HashMap<>();

    public void read(String text) {
        for (String word : text.toLowerCase().split(" ")) {
            int old = counts.getOrDefault(word, 0);
            counts.put(word, old + 1);
        }
    }

    public int count(String word) {
        return counts.getOrDefault(word, 0);
    }

    public ArrayList<String> repeated() {
        ArrayList<String> result = new ArrayList<>();
        for (String word : new TreeSet<>(counts.keySet())) {
            if (counts.get(word) > 1) {
                result.add(word);
            }
        }
        return result;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        WordCounter c = new WordCounter();
        c.read("The sea is blue and the sky is blue");
        System.out.println(c.count("the"));
        System.out.println(c.count("moon"));
        System.out.println(c.repeated());
    }
}
`,
    },
    notes: {
      en: 'The `HashMap` counts quickly but has no order. Copying its keys into a `TreeSet` sorts them. The result goes into an `ArrayList`, because the caller wants a simple list.',
      ar: 'تعدّ `HashMap` بسرعة لكنها بلا ترتيب. نسخ مفاتيحها إلى `TreeSet` يرتبها. وتوضع النتيجة في `ArrayList` لأن من يستدعي الدالة يريد قائمة بسيطة.',
    },
  },
  mistakes: [
    {
      wrong: java`
ArrayList<Integer> n = new ArrayList<>(Arrays.asList(1, 2, 3, 4));
for (Integer x : n) {
    if (x % 2 == 0) {
        n.remove(x);
    }
}
System.out.println(n);
`,
      right: java`
ArrayList<Integer> n = new ArrayList<>(Arrays.asList(1, 2, 3, 4));
Iterator<Integer> it = n.iterator();
while (it.hasNext()) {
    if (it.next() % 2 == 0) {
        it.remove();
    }
}
System.out.println(n);
`,
      result: 'crashes',
      why: {
        en: 'A for-each loop may not see its list change size. Java stops with `ConcurrentModificationException`. Use `it.remove()` instead.',
        ar: 'لا يجوز أن يتغير حجم القائمة أثناء حلقة for-each. تتوقف Java بخطأ `ConcurrentModificationException`. استخدم `it.remove()` بدلًا من ذلك.',
      },
    },
    {
      wrong: java`
ArrayList<Integer> n = new ArrayList<>(Arrays.asList(1, 2, 3));
n.remove(2);
System.out.println(n);
`,
      right: java`
ArrayList<Integer> n = new ArrayList<>(Arrays.asList(1, 2, 3));
n.remove(Integer.valueOf(2));
System.out.println(n);
`,
      result: 'wrong output',
      why: {
        en: 'With an `int`, `remove` takes the index. To delete the value 2, pass an object: `Integer.valueOf(2)`.',
        ar: 'مع عدد `int` تأخذ `remove` رقم المكان. لحذف القيمة 2 مرر كائنًا: `Integer.valueOf(2)`.',
      },
    },
    {
      wrong: java`
HashMap<String, Integer> ages = new HashMap<>();
ages.put("Sara", 20);
int age = ages.get("Omar");
System.out.println(age);
`,
      right: java`
HashMap<String, Integer> ages = new HashMap<>();
ages.put("Sara", 20);
int age = ages.getOrDefault("Omar", -1);
System.out.println(age);
`,
      result: 'crashes',
      why: {
        en: '`get` returns `null` for a missing key. An `int` cannot hold `null`, so Java throws a `NullPointerException`.',
        ar: 'ترجع `get` القيمة `null` مع مفتاح غير موجود. ولا يستطيع `int` حمل `null`، فترمي Java الخطأ `NullPointerException`.',
      },
    },
    {
      wrong: java`
import java.util.HashSet;

class Seat {
    int row;

    Seat(int row) {
        this.row = row;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Seat && ((Seat) o).row == row;
    }
}

public class Main {
    public static void main(String[] args) {
        HashSet<Seat> taken = new HashSet<>();
        for (int i = 0; i < 5; i++) {
            taken.add(new Seat(3));
        }
        System.out.println(taken.size());
    }
}
`,
      right: java`
import java.util.HashSet;

class Seat {
    int row;

    Seat(int row) {
        this.row = row;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof Seat && ((Seat) o).row == row;
    }

    @Override
    public int hashCode() {
        return row;
    }
}

public class Main {
    public static void main(String[] args) {
        HashSet<Seat> taken = new HashSet<>();
        for (int i = 0; i < 5; i++) {
            taken.add(new Seat(3));
        }
        System.out.println(taken.size());
    }
}
`,
      result: 'wrong output',
      why: {
        en: 'A `HashSet` first uses `hashCode` to find the right place, and only there it calls `equals`. Equal objects must have equal hash codes.',
        ar: 'تستخدم `HashSet` أولًا `hashCode` لتجد المكان، ثم تستدعي `equals` هناك فقط. يجب أن يكون للكائنات المتساوية `hashCode` متساوٍ.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
ArrayList<String> a = new ArrayList<>();
a.add("x");
a.add("y");
a.add(0, "z");
a.remove("x");
System.out.println(a);
`,
      options: ['[x, y]', '[z, y]', '[y, z]', '[z, x, y]'],
      answer: 1,
      proof: 'output',
      why: {
        en: '`add(0, "z")` pushes the others back: z, x, y. Then `remove("x")` takes out the value x.',
        ar: 'تدفع `add(0, "z")` البقية إلى الخلف: z ثم x ثم y. ثم تحذف `remove("x")` القيمة x.',
      },
    },
    {
      id: 'c2',
      prompt: 'You want every student ID once, printed in order. Which collection fits best?',
      options: ['ArrayList', 'HashSet', 'TreeSet', 'PriorityQueue'],
      answer: 2,
      why: {
        en: '`TreeSet` removes duplicates and keeps the order. `HashSet` has no order, and a `PriorityQueue` allows duplicates.',
        ar: 'تمنع `TreeSet` التكرار وتحافظ على الترتيب. أما `HashSet` فبلا ترتيب، وتسمح `PriorityQueue` بالتكرار.',
      },
    },
    {
      id: 'c3',
      prompt: 'What does this print?',
      code: java`
HashMap<String, Integer> m = new HashMap<>();
m.put("a", 1);
m.put("b", 2);
m.put("a", 3);
System.out.println(m.size() + " " + m.get("a"));
`,
      options: ['3 1', '2 3', '2 1', '3 3'],
      answer: 1,
      proof: 'output',
      why: {
        en: 'A key exists only once. The second `put("a", ...)` replaces the value 1 with 3.',
        ar: 'يوجد المفتاح مرة واحدة فقط. تستبدل `put("a", ...)` الثانية القيمة 1 بالقيمة 3.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
PriorityQueue<String> q = new PriorityQueue<>();
q.add("pear");
q.add("apple");
q.add("fig");
q.poll();
System.out.println(q.peek() + " " + q.size());
`,
    options: ['fig 2', 'pear 2', 'apple 3', 'apple 2'],
    answer: 0,
    proof: 'output',
    why: {
      en: '`poll` removes the smallest, which is apple. Then fig is the smallest, and `peek` only looks at it.',
      ar: 'تحذف `poll` الأصغر وهو apple. ثم يصبح fig الأصغر، و`peek` تنظر إليه فقط.',
    },
  },
  {
    id: 'q2',
    prompt: 'What does this print?',
    code: java`
int[] a = {5, 9, 14, 20};
System.out.println(Arrays.binarySearch(a, 14) + " "
        + Arrays.binarySearch(a, 10));
`,
    options: ['2 -1', '2 -3', '3 -2', '14 -1'],
    answer: 1,
    proof: 'output',
    why: {
      en: '14 is at index 2. 10 is missing and belongs at index 2, so the result of `binarySearch` is -2 - 1 = -3.',
      ar: 'العدد 14 في المكان 2. أما 10 فغير موجود ومكانه المناسب 2، لذلك ترجع `binarySearch` القيمة -2 - 1 = -3.',
    },
  },
  {
    id: 'q3',
    prompt: 'Which operation is slow for a LinkedList with a million items?',
    options: ['addFirst(x)', 'removeLast()', 'get(500000)', 'size()'],
    answer: 2,
    why: {
      en: 'The list has no index. `get(500000)` must walk through half a million nodes. The ends are reached at once.',
      ar: 'لا تملك القائمة أرقام أماكن جاهزة. يجب أن تمشي `get(500000)` على نصف مليون عقدة. أما الطرفان فالوصول إليهما مباشر.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does this print?',
    code: java`
TreeSet<String> s = new TreeSet<>();
s.add("mango");
s.add("Kiwi");
s.add("apple");
s.add("mango");
System.out.println(s);
`,
    options: [
      '[apple, Kiwi, mango]',
      '[Kiwi, apple, mango]',
      '[mango, Kiwi, apple]',
      '[Kiwi, apple, mango, mango]',
    ],
    answer: 1,
    proof: 'output',
    why: {
      en: 'Strings are compared by character code, and all capital letters come before the small ones. The second mango is not added to the `TreeSet`.',
      ar: 'تُقارن النصوص حسب رمز الحرف، وكل الحروف الكبيرة تأتي قبل الصغيرة. ولا تُضاف mango الثانية إلى `TreeSet`.',
    },
  },
  {
    id: 'q5',
    prompt: 'What happens when this runs?',
    code: java`
ArrayList<String> a = new ArrayList<>();
a.add("one");
a.add("two");
Iterator<String> it = a.iterator();
it.remove();
System.out.println(a);
`,
    options: ['It prints [two]', 'It prints []', 'It crashes', 'It does not compile'],
    answer: 2,
    proof: 'crashes',
    why: {
      en: '`remove()` deletes the item that `next()` gave last. Without a `next()` there is nothing to delete, so Java throws an `IllegalStateException`.',
      ar: 'تحذف `remove()` آخر عنصر أعطته `next()`. وبدون `next()` لا يوجد ما يُحذف، فترمي Java الخطأ `IllegalStateException`.',
    },
  },
  {
    id: 'q6',
    prompt: 'What does this print?',
    code: java`
List<Integer> a = new ArrayList<>(Arrays.asList(8, 3, 5));
List<Integer> b = a;
Collections.sort(b);
b.add(1);
System.out.println(a);
`,
    options: ['[8, 3, 5]', '[3, 5, 8]', '[3, 5, 8, 1]', '[1, 3, 5, 8]'],
    answer: 2,
    proof: 'output',
    why: {
      en: '`b = a` copies only the reference, so there is one list. It is sorted first, and the 1 is added at the end afterwards.',
      ar: 'تنسخ `b = a` المرجع فقط، فالقائمة واحدة. رُتبت أولًا ثم أضيف العدد 1 في نهايتها.',
    },
  },
  {
    id: 'q7',
    prompt: 'Which task calls for a HashMap?',
    options: [
      'Find a phone number by the name of a person',
      'Serve customers in the order they arrived',
      'Keep the ten last search words in order',
      'Always handle the most urgent job first',
    ],
    answer: 0,
    why: {
      en: 'A name is the key and the number is the value, which is what `HashMap` is for. Arrival order needs a queue, and urgency needs a `PriorityQueue`.',
      ar: 'الاسم هو المفتاح والرقم هو القيمة، وهذا عمل `HashMap`. ترتيب الوصول يحتاج إلى طابور، والأولوية تحتاج إلى `PriorityQueue`.',
    },
  },
  {
    id: 'q8',
    prompt: 'What does this print?',
    code: java`
List<Integer> a = new ArrayList<>(Arrays.asList(1, 2, 3));
ListIterator<Integer> it = a.listIterator();
while (it.hasNext()) {
    int x = it.next();
    it.set(x * 10);
}
while (it.hasPrevious()) {
    System.out.print(it.previous() + " ");
}
`,
    options: ['10 20 30', '30 20 10', '3 2 1', '1 2 3'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`set` replaces the item that `next()` just gave. After the first loop the iterator is at the end, so `previous()` walks backwards.',
      ar: 'تستبدل `set` العنصر الذي أعطته `next()`. وبعد الحلقة الأولى يقف المكرر في النهاية، فتمشي `previous()` إلى الخلف.',
    },
  },
  {
    id: 'q9',
    prompt: 'Why does this fail to compile?',
    code: java`
ArrayList<Integer> a = new ArrayList<>();
a.add(5);
a.add("6");
System.out.println(a);
`,
    options: [
      'The list has no size',
      '"6" is a String and not an Integer',
      'add needs an index',
      'An ArrayList cannot be printed',
    ],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: '`ArrayList<Integer>` accepts only integers. The compiler finds the wrong type before the program runs.',
      ar: 'تقبل `ArrayList<Integer>` الأعداد الصحيحة فقط. ويكتشف المترجم النوع الخطأ قبل تشغيل البرنامج.',
    },
  },
  {
    id: 'q10',
    prompt: 'What does this print?',
    code: java`
HashSet<Integer> a = new HashSet<>(Arrays.asList(1, 2, 3, 4));
HashSet<Integer> b = new HashSet<>(Arrays.asList(3, 4, 5));
a.retainAll(b);
b.addAll(a);
System.out.println(a.size() + " " + b.size());
`,
    options: ['2 3', '4 5', '2 5', '4 3'],
    answer: 0,
    proof: 'output',
    why: {
      en: '`retainAll` keeps only what is in both: 3 and 4. Both are already in `b`, so `addAll` adds nothing.',
      ar: 'تُبقي `retainAll` ما هو موجود في الاثنين فقط: 3 و4. وكلاهما موجود في `b`، فلا تضيف `addAll` شيئًا.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'Items that move',
    level: 'easy',
    files: { 'Main.java': java`
import java.util.ArrayList;

public class Main {
    public static void main(String[] args) {
        ArrayList<Integer> a = new ArrayList<>();
        for (int i = 1; i <= 4; i++) {
            a.add(i * 5);
        }
        a.add(1, 99);
        System.out.println(a);
        a.remove(0);
        a.set(0, a.get(1) + 1);
        System.out.println(a);
        System.out.println(a.indexOf(15) + " " + a.size());
    }
}
` },
    steps: [
      { line: 'a.add(i * 5)', say: { en: 'The loop fills the list with 5, 10, 15 and 20.', ar: 'تملأ الحلقة القائمة `a` بالأعداد 5 و10 و15 و20.' } },
      { line: 'a.add(1, 99)', say: { en: '99 goes to index 1. Everything from 10 on moves one place back.', ar: 'توضع القيمة 99 في المكان 1. ويتحرك كل شيء بعدها من 10 مكانًا إلى الخلف: `add(1, 99)`.' } },
      { line: 'System.out.println(a);', nth: 1, say: { en: 'The list now has five items.', ar: 'في القائمة `a` الآن خمسة عناصر.' } },
      { line: 'a.remove(0)', say: { en: 'The 5 at index 0 is gone. 99 is now at index 0 and 10 at index 1.', ar: 'حُذف العدد 5 من المكان 0 باستخدام `remove(0)`. أصبح 99 في المكان 0 و10 في المكان 1.' } },
      { line: 'a.set(0', say: { en: '`a.get(1)` is 10, so index 0 becomes 11. `set` replaces and does not insert.', ar: 'قيمة `a.get(1)` هي 10، فيصبح المكان 0 يساوي 11. تستبدل `set` ولا تُدخل عنصرًا جديدًا.' } },
      { line: 'System.out.println(a);', nth: 2, say: { en: 'Four items are left.', ar: 'بقيت أربعة عناصر في `a`.' } },
      { line: 'a.indexOf(15)', say: { en: '15 is at index 2, and the size is 4.', ar: 'العدد 15 في المكان 2 حسب `indexOf`، والحجم 4.' } },
    ],
  },
  {
    id: 't2',
    title: 'Counting letters with a map',
    level: 'easy',
    files: { 'Main.java': java`
import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        HashMap<Character, Integer> m = new HashMap<>();
        String word = "banana";
        for (int i = 0; i < word.length(); i++) {
            char c = word.charAt(i);
            if (m.containsKey(c)) {
                m.put(c, m.get(c) + 1);
            } else {
                m.put(c, 1);
            }
        }
        System.out.println(m.get('a') + " " + m.get('n'));
        System.out.println(m.get('x'));
        System.out.println(m.size());
    }
}
` },
    steps: [
      { line: 'm.put(c, 1)', say: { en: 'The first letter is b. It is new, so it gets the value 1.', ar: 'الحرف الأول b جديد، فتضع `put` القيمة 1.' } },
      { line: 'm.put(c, 1)', say: { en: 'a is new as well.', ar: 'الحرف a جديد أيضًا فتعمل `put` مرة أخرى.' } },
      { line: 'm.put(c, 1)', say: { en: 'And so is n. The map has three keys now.', ar: 'وكذلك الحرف n. في الخريطة `m` الآن ثلاثة مفاتيح.' } },
      { line: 'm.put(c, m.get(c) + 1)', say: { en: 'The second a: the key exists, so its value grows to 2. The remaining letters work the same way.', ar: 'الحرف a الثاني: المفتاح موجود، فتزيد `put` قيمته إلى 2. وبقية الحروف بالطريقة نفسها.' } },
      { line: "System.out.println(m.get('a')", say: { en: 'banana has three a and two n.', ar: 'في الكلمة `word` ثلاثة أحرف a وحرفا n.' } },
      { line: "System.out.println(m.get('x'))", say: { en: 'There is no key x, so `get` returns `null`.', ar: 'لا يوجد مفتاح x، لذلك ترجع `get` القيمة `null`.' } },
      { line: 'System.out.println(m.size())', say: { en: 'The size counts keys, not letters.', ar: 'يحسب `size` عدد المفاتيح وليس عدد الحروف.' } },
    ],
  },
  {
    id: 't3',
    title: 'Who is next?',
    level: 'medium',
    files: { 'Main.java': java`
import java.util.PriorityQueue;

public class Main {
    public static void main(String[] args) {
        PriorityQueue<Integer> q =
                new PriorityQueue<>((a, b) -> b - a);
        int[] jobs = {4, 9, 2, 7};
        for (int j : jobs) {
            q.add(j);
        }
        System.out.println(q.poll());
        q.add(8);
        q.add(1);
        System.out.println(q.poll() + " " + q.poll());
        System.out.println(q.size() + " " + q.peek());
    }
}
` },
    steps: [
      { line: 'PriorityQueue<Integer> q', say: { en: 'The comparator is `b - a`, so the largest number leaves first.', ar: 'المقارن هو `b - a`، لذلك يخرج العدد الأكبر أولًا.' } },
      { line: 'q.add(j)', say: { en: 'After the loop the queue holds 4, 9, 2 and 7.', ar: 'بعد الحلقة يحتوي الطابور `q` على 4 و9 و2 و7.' } },
      { line: 'System.out.println(q.poll());', say: { en: 'The largest is 9. It leaves the queue.', ar: 'الأكبر 9 ويخرج من الطابور بواسطة `poll`.' } },
      { line: 'q.add(1)', say: { en: 'Now 4, 2, 7, 8 and 1 are waiting.', ar: 'ينتظر الآن في `q` الأعداد 4 و2 و7 و8 و1.' } },
      { line: 'System.out.println(q.poll() + " "', say: { en: 'Two calls take out two numbers: 8 and then 7.', ar: 'استدعاءان لـ `poll` يخرجان عددين: 8 ثم 7.' } },
      { line: 'System.out.println(q.size()', say: { en: '4, 2 and 1 are left. `peek` shows the 4 but does not remove it.', ar: 'بقي 4 و2 و1. تعرض `peek` العدد 4 ولا تحذفه.' } },
    ],
  },
  {
    id: 't4',
    title: 'Walking with a ListIterator',
    level: 'medium',
    files: { 'Main.java': java`
import java.util.ArrayList;
import java.util.Arrays;
import java.util.ListIterator;

public class Main {
    public static void main(String[] args) {
        ArrayList<String> a =
                new ArrayList<>(Arrays.asList("a", "b", "c"));
        ListIterator<String> it = a.listIterator();
        while (it.hasNext()) {
            String s = it.next();
            if (s.equals("a")) {
                it.add("+");
            } else if (s.equals("b")) {
                it.remove();
            } else {
                it.set("C");
            }
        }
        System.out.println(a);
        System.out.println(it.previous() + it.previous());
        System.out.println(it.nextIndex());
    }
}
` },
    steps: [
      { line: 'it.add("+")', say: { en: 'The first item is a. `add` puts + directly behind it, and the iterator stands behind the +.', ar: 'العنصر الأول a. تضع `add` الرمز + بعده مباشرة، ويقف المكرر بعد +.' } },
      { line: 'it.remove()', say: { en: 'So `next()` never gives the +. The next item is b, and it is deleted.', ar: 'لذلك لا تعطي `next()` الرمز + أبدًا. العنصر التالي b ويُحذف.' } },
      { line: 'it.set("C")', say: { en: 'c is replaced with C.', ar: 'تستبدل `set` الحرف c بالحرف C.' } },
      { line: 'System.out.println(a)', say: { en: 'The list is a, +, C.', ar: 'القائمة `a` الآن: a ثم + ثم C.' } },
      { line: 'System.out.println(it.previous()', say: { en: 'The iterator is at the end. Going back gives C first and then +.', ar: 'يقف المكرر في النهاية. الرجوع بـ `previous()` يعطي C ثم +.' } },
      { line: 'System.out.println(it.nextIndex())', say: { en: 'It now stands before the +, which has index 1.', ar: 'يقف الآن قبل + ومكانه 1، وهذا ما ترجعه `nextIndex()`.' } },
    ],
  },
  {
    id: 't5',
    title: 'Two sets, two ideas of equal',
    level: 'exam',
    files: { 'Main.java': java`
import java.util.HashSet;
import java.util.TreeSet;

public class Main {
    public static void main(String[] args) {
        HashSet<String> h = new HashSet<>();
        TreeSet<String> t = new TreeSet<>(
                (a, b) -> a.length() - b.length());
        String[] words = {"sun", "moon", "sky", "star", "sun"};
        for (String w : words) {
            boolean inHash = h.add(w);
            boolean inTree = t.add(w);
            if (inHash != inTree) {
                System.out.println(w);
            }
        }
        System.out.println(h.size() + " " + t.size());
        System.out.println(t);
        System.out.println(t.contains("cat"));
    }
}
` },
    steps: [
      { line: 'TreeSet<String> t', say: { en: 'This tree compares only lengths. Two words of the same length count as equal.', ar: 'تقارن `TreeSet` هنا الأطوال فقط. فالكلمتان بالطول نفسه متساويتان عندها.' } },
      { line: 'boolean inTree', say: { en: 'sun is new for both sets. moon is new too, because its length is 4.', ar: 'كلمة sun جديدة على `h` و`t`. وكذلك moon لأن طولها 4.' } },
      { line: 'System.out.println(w)', say: { en: 'sky is new for the `HashSet`. The tree already has a word with 3 letters, so `add` returns `false` there.', ar: 'كلمة sky جديدة على `HashSet`. لكن في الشجرة كلمة من 3 أحرف، فترجع `add` فيها `false`.' } },
      { line: 'System.out.println(w)', say: { en: 'star has the same problem with moon.', ar: 'كلمة star لها المشكلة نفسها مع moon في `t`.' } },
      { line: 'System.out.println(h.size()', say: { en: 'The last sun is refused by both. The sizes are 4 and 2.', ar: 'كلمة sun الأخيرة مرفوضة في الاثنين. قيم `size` هي 4 و2.' } },
      { line: 'System.out.println(t);', say: { en: 'The tree is sorted by length.', ar: 'الشجرة `t` مرتبة حسب الطول.' } },
      { line: 't.contains("cat")', say: { en: 'cat was never added, but its length is 3, so the comparison gives 0. The answer is `true`.', ar: 'لم تُضف cat أبدًا، لكن طولها 3 فنتيجة المقارنة 0. الجواب `true`.' } },
    ],
  },
  {
    id: 't6',
    title: 'Counting out in a circle',
    level: 'exam',
    files: { 'Main.java': java`
import java.util.LinkedList;

public class Main {
    public static void main(String[] args) {
        LinkedList<Integer> circle = new LinkedList<>();
        for (int i = 1; i <= 5; i++) {
            circle.addLast(i);
        }
        while (circle.size() > 1) {
            circle.addLast(circle.removeFirst());
            int out = circle.removeFirst();
            System.out.print(out + " ");
        }
        System.out.println();
        System.out.println("Left: " + circle.getFirst());
    }
}
` },
    steps: [
      { line: 'circle.addLast(i)', say: { en: 'After the loop the list is 1, 2, 3, 4, 5.', ar: 'بعد الحلقة تكون القائمة `circle`: 1 و2 و3 و4 و5.' } },
      { line: 'circle.addLast(circle.removeFirst())', say: { en: '1 moves from the front to the end: 2, 3, 4, 5, 1.', ar: 'ينتقل 1 من البداية إلى النهاية بواسطة `addLast`: 2 و3 و4 و5 و1.' } },
      { line: 'System.out.print(out', say: { en: '2 is at the front now, and it is out. Left are 3, 4, 5, 1.', ar: 'أصبح 2 في البداية فيخرج ويوضع في `out`. بقي 3 و4 و5 و1.' } },
      { line: 'System.out.print(out', say: { en: '3 moves to the end and 4 is out. Left are 5, 1, 3.', ar: 'ينتقل 3 إلى النهاية ويخرج 4 في `out`. بقي 5 و1 و3.' } },
      { line: 'System.out.print(out', say: { en: '5 moves to the end and 1 is out. Left are 3, 5.', ar: 'ينتقل 5 إلى النهاية ويخرج 1 في `out`. بقي 3 و5.' } },
      { line: 'System.out.print(out', say: { en: '3 moves to the end and 5 is out. Only 3 is left, so the loop ends.', ar: 'ينتقل 3 إلى النهاية ويخرج 5 في `out`. بقي 3 وحده فتنتهي الحلقة.' } },
      { line: 'System.out.println("Left: "', say: { en: 'The last number is 3.', ar: 'العدد الأخير حسب `getFirst()` هو 3.' } },
    ],
  },
]
