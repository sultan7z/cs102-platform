import { demo, java, program, type Bug, type Problem } from '../types.ts'

const util = 'import java.util.*;'

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'A box for anything',
    level: 'easy',
    prompt: 'Write the generic class `Box<T>`. A new box is empty.\n\n- `void put(T item)` stores the item and replaces what was inside\n- `T take()` returns the item and leaves the box empty, or returns `null` if it was empty\n- `boolean isEmpty()` tells whether the box is empty',
    starter: {
      'Box.java': java`
public class Box<T> {
}
`,
      ...demo('System.out.println("Try your box here.");\n'),
    },
    solution: { 'Box.java': java`
public class Box<T> {
    private T item;

    public void put(T item) {
        this.item = item;
    }

    public T take() {
        T result = item;
        item = null;
        return result;
    }

    public boolean isEmpty() {
        return item == null;
    }
}
` },
    tests: [
      { name: 'A text', code: java`
Box<String> b = new Box<>();
System.out.println(b.isEmpty());
b.put("map");
String s = b.take();
System.out.println(s.length() + " " + b.isEmpty());
` },
      { name: 'A number', code: java`
Box<Integer> b = new Box<>();
b.put(20);
b.put(30);
System.out.println(b.take() + 1);
` },
      { name: 'An empty box', code: java`
Box<Double> b = new Box<>();
System.out.println(b.take());
` },
      { name: 'A box in a box', code: java`
Box<Box<String>> outer = new Box<>();
Box<String> inner = new Box<>();
inner.put("gold");
outer.put(inner);
System.out.println(outer.take().take());
` },
    ],
    hints: [
      { en: 'You need one field: `private T item;`. It starts as `null`, which means empty.', ar: 'تحتاج إلى حقل واحد: `private T item;`. يبدأ بالقيمة `null` أي فارغ.' },
      { en: 'Use `T` like any other type, as a parameter and as a return type.', ar: 'استخدم `T` مثل أي نوع آخر، معاملًا ونوعَ إرجاع.' },
      { en: 'In `take`, copy the item to a local variable of type `T` before you set the field to `null`.', ar: 'في `take` انسخ العنصر إلى متغير محلي من نوع `T` قبل أن تجعل الحقل `null`.' },
    ],
    note: { en: '`b.take() + 1` works without a cast, because the compiler knows that this box holds an `Integer`.', ar: 'تعمل `b.take() + 1` بدون تحويل لأن المترجم يعرف أن هذا الصندوق يحمل `Integer`.' },
  },
  {
    id: 'p2',
    title: 'Pairs',
    level: 'easy',
    prompt: 'Write the generic class `Pair<A, B>` with the constructor `Pair(A first, B second)`, `getFirst()`, `getSecond()` and `Pair<B, A> swap()`, which returns a new pair with the two values exchanged. `toString()` gives `(Riyadh, 7)`.',
    starter: {
      'Pair.java': java`
public class Pair<A, B> {
}
`,
      ...demo('System.out.println("Try your pair here.");\n'),
    },
    solution: { 'Pair.java': java`
public class Pair<A, B> {
    private A first;
    private B second;

    public Pair(A first, B second) {
        this.first = first;
        this.second = second;
    }

    public A getFirst() {
        return first;
    }

    public B getSecond() {
        return second;
    }

    public Pair<B, A> swap() {
        return new Pair<>(second, first);
    }

    @Override
    public String toString() {
        return "(" + first + ", " + second + ")";
    }
}
` },
    tests: [
      { name: 'Getters keep the types', code: java`
Pair<String, Integer> p = new Pair<>("Riyadh", 7);
System.out.println(p.getFirst().length() + p.getSecond());
` },
      { name: 'Text', code: java`
System.out.println(new Pair<>("Riyadh", 7));
System.out.println(new Pair<>(1.5, true));
` },
      { name: 'Swap', code: java`
Pair<String, Integer> p = new Pair<>("Riyadh", 7);
Pair<Integer, String> q = p.swap();
System.out.println(q + " " + p);
System.out.println(q.getFirst() + 1);
` },
    ],
    hints: [
      { en: 'Two type parameters, two fields: `private A first;` and `private B second;`.', ar: 'نوعان وحقلان: `private A first;` و`private B second;`.' },
      { en: 'The constructor is called `Pair`, without `<A, B>`.', ar: 'اسم المُنشئ `Pair` بدون `<A, B>`.' },
      { en: '`swap` returns `new Pair<>(second, first)`. Look at the order in the return type.', ar: 'ترجع `swap` القيمة `new Pair<>(second, first)`. انتبه إلى الترتيب في نوع الإرجاع.' },
    ],
    note: { en: 'The type of the result, `Pair<B, A>`, already says that the values change places. The compiler refuses a wrong order.', ar: 'نوع النتيجة `Pair<B, A>` يقول إن القيمتين تتبادلان المكان. ويرفض المترجم الترتيب الخطأ.' },
  },
  {
    id: 'p3',
    title: 'Methods for every array',
    level: 'easy',
    prompt: 'Write two generic static methods in `ArrayTools`.\n\n`indexOf(T[] items, T wanted)` returns the index of the first item that equals `wanted`, or -1. The items are never `null`.\n\n`reverse(T[] items)` turns the order of the given array around. It returns nothing.',
    starter: {
      'ArrayTools.java': java`
public class ArrayTools {
}
`,
      ...demo('String[] s = {"a", "b", "c"};\nSystem.out.println(java.util.Arrays.toString(s));\n'),
    },
    solution: { 'ArrayTools.java': java`
public class ArrayTools {
    public static <T> int indexOf(T[] items, T wanted) {
        for (int i = 0; i < items.length; i++) {
            if (items[i].equals(wanted)) {
                return i;
            }
        }
        return -1;
    }

    public static <T> void reverse(T[] items) {
        for (int i = 0; i < items.length / 2; i++) {
            int j = items.length - 1 - i;
            T old = items[i];
            items[i] = items[j];
            items[j] = old;
        }
    }
}
` },
    tests: [
      { name: 'Find a text', code: java`
String[] s = {"tea", "milk", "tea"};
System.out.println(ArrayTools.indexOf(s, new String("milk")));
System.out.println(ArrayTools.indexOf(s, "tea") + " "
        + ArrayTools.indexOf(s, "egg"));
` },
      { name: 'Find a large number', code: java`
Integer[] n = {5, 1000, 70000};
System.out.println(ArrayTools.indexOf(n, 70000));
` },
      { name: 'Reverse', code: java`
Integer[] n = {1, 2, 3, 4};
Character[] c = {'x', 'y', 'z'};
ArrayTools.reverse(n);
ArrayTools.reverse(c);
System.out.println(Arrays.toString(n) + Arrays.toString(c));
` },
      { name: 'Empty array', code: java`
String[] s = {};
ArrayTools.reverse(s);
System.out.println(s.length + " " + ArrayTools.indexOf(s, "a"));
` },
    ],
    hints: [
      { en: 'The header is `public static <T> int indexOf(T[] items, T wanted)`.', ar: 'السطر الأول هو `public static <T> int indexOf(T[] items, T wanted)`.' },
      { en: 'Compare with `equals`. With `==`, large numbers and new texts would not match.', ar: 'قارن باستخدام `equals`. ومع `==` لا تتطابق الأعداد الكبيرة ولا النصوص الجديدة.' },
      { en: 'To reverse, exchange index `i` with `items.length - 1 - i`, but only for the first half.', ar: 'للعكس بدّل المكان `i` مع `items.length - 1 - i`، في النصف الأول فقط.' },
    ],
    note: { en: 'These methods do not work with an `int[]`, because `T` must be an object type. That is why the tests use `Integer[]`.', ar: 'لا تعمل هذه الدوال مع `int[]` لأن `T` يجب أن يكون نوع كائن. لذلك تستخدم الاختبارات `Integer[]`.' },
  },
  {
    id: 'p4',
    title: 'Smallest and largest',
    level: 'medium',
    prompt: 'Complete `range(List<T> items)`. It returns an `ArrayList<T>` with exactly two items, the smallest and the largest, or an empty list if there are no items. Write the header so that it works for every type that implements `Comparable`. Go through the list yourself, without `Collections.min`, `Collections.max` or sorting.',
    starter: program('static ArrayList<Integer> range(List<Integer> items) {\n    return new ArrayList<>();\n}\n', 'System.out.println(range(Arrays.asList(4, 9, 2)));\n', util),
    solution: program(`static <T extends Comparable<T>> ArrayList<T> range(
        List<T> items) {
    ArrayList<T> result = new ArrayList<>();
    if (items.isEmpty()) {
        return result;
    }
    T min = items.get(0);
    T max = items.get(0);
    for (T item : items) {
        if (item.compareTo(min) < 0) {
            min = item;
        }
        if (item.compareTo(max) > 0) {
            max = item;
        }
    }
    result.add(min);
    result.add(max);
    return result;
}
`, 'System.out.println(range(Arrays.asList(4, 9, 2)));\n', util),
    tests: [
      { name: 'Numbers', code: java`
System.out.println(Main.range(Arrays.asList(4, 9, 2)));
System.out.println(Main.range(Arrays.asList(-1.5, -7.25)));
` },
      { name: 'Texts', code: java`
List<String> s = Arrays.asList("plum", "fig", "kiwi");
System.out.println(Main.range(s));
` },
      { name: 'One item', code: java`
System.out.println(Main.range(Arrays.asList('q')));
` },
      { name: 'No items', code: java`
System.out.println(Main.range(new ArrayList<Integer>()));
` },
    ],
    hints: [
      { en: 'Replace `Integer` with `T` and declare it with its bound before the return type: `<T extends Comparable<T>>`.', ar: 'استبدل `Integer` بـ `T` وعرّفه مع شرطه قبل نوع الإرجاع: `<T extends Comparable<T>>`.' },
      { en: 'Start both `min` and `max` with `items.get(0)`, after you checked that the list is not empty.', ar: 'ابدأ `min` و`max` بالقيمة `items.get(0)` بعد التأكد من أن القائمة ليست فارغة.' },
      { en: '`<` does not work on objects. Write `item.compareTo(min) < 0`.', ar: 'لا تعمل `<` مع الكائنات. اكتب `item.compareTo(min) < 0`.' },
    ],
    note: { en: 'Never start with 0 or an empty text as the first largest value. With only negative numbers, the answer would be wrong.', ar: 'لا تبدأ أبدًا بالقيمة 0 أو نص فارغ لأكبر قيمة `max`. مع الأعداد السالبة وحدها تكون النتيجة خطأ.' },
  },
  {
    id: 'p5',
    title: 'A queue with a limit',
    level: 'medium',
    prompt: 'Write the generic class `RecentList<E>`. It remembers only the last few items.\n\nThe constructor `RecentList(int limit)` sets how many. `add(E item)` puts the item at the front. If it was already in the list, the old place is removed first. If there are too many items, the oldest one is dropped.\n\n`E newest()` returns the front item, or `null` if there is none. `int size()` and `toString()` work like those of an `ArrayList`. All fields must be private.',
    starter: {
      'RecentList.java': java`
import java.util.ArrayList;

public class RecentList<E> {
}
`,
      ...demo('System.out.println("Try your list here.");\n'),
    },
    solution: { 'RecentList.java': java`
import java.util.ArrayList;

public class RecentList<E> {
    private ArrayList<E> items = new ArrayList<>();
    private int limit;

    public RecentList(int limit) {
        this.limit = limit;
    }

    public void add(E item) {
        int old = items.indexOf(item);
        if (old >= 0) {
            items.remove(old);
        }
        items.add(0, item);
        if (items.size() > limit) {
            items.remove(items.size() - 1);
        }
    }

    public E newest() {
        return items.isEmpty() ? null : items.get(0);
    }

    public int size() {
        return items.size();
    }

    @Override
    public String toString() {
        return items.toString();
    }
}
` },
    tests: [
      { name: 'Newest first', code: java`
RecentList<String> r = new RecentList<>(3);
r.add("news");
r.add("mail");
System.out.println(r + " " + r.newest().toUpperCase());
` },
      { name: 'The oldest is dropped', code: java`
RecentList<String> r = new RecentList<>(2);
r.add("a");
r.add("b");
r.add("c");
System.out.println(r + " " + r.size());
` },
      { name: 'Added again', code: java`
RecentList<String> r = new RecentList<>(3);
for (String s : "a b c a".split(" ")) {
    r.add(s);
}
System.out.println(r);
` },
      { name: 'Numbers', code: java`
RecentList<Integer> r = new RecentList<>(3);
for (int n : new int[] {2, 0, 1, 2}) {
    r.add(n);
}
System.out.println(r + " " + (r.newest() + 1));
` },
      { name: 'Empty', code: java`
RecentList<Double> r = new RecentList<>(3);
System.out.println(r + " " + r.newest() + " " + r.size());
` },
    ],
    hints: [
      { en: 'Keep an `ArrayList<E>` and the limit as fields. The front is index 0.', ar: 'احتفظ بحقل `ArrayList<E>` وحقل للحد. المقدمة هي المكان 0.' },
      { en: 'Order in `add`: remove the old place, insert with `items.add(0, item)`, then cut the end.', ar: 'الترتيب في `add`: احذف المكان القديم، ثم أدخل بـ `items.add(0, item)`، ثم احذف الأخير.' },
      { en: 'Find the old place with `items.indexOf(item)` and delete by that index, if it is not -1.', ar: 'جد المكان القديم بـ `items.indexOf(item)` ثم احذف حسب رقمه إذا لم يكن -1.' },
    ],
    note: { en: 'Inside a generic class, `items.remove(item)` with an `E` always deletes by value. The confusion with the index exists only for an `int`.', ar: 'داخل الصنف العام تحذف `items.remove(item)` مع `E` حسب القيمة دائمًا. الالتباس مع رقم المكان يحدث مع `int` فقط.' },
  },
  {
    id: 'p6',
    title: 'Flexible lists',
    level: 'medium',
    prompt: 'The two methods in `ListTools` are too strict. Change their headers with wildcards and complete them.\n\n`average(...)` takes a list of any kind of numbers and returns the average as a `double`, or 0.0 for an empty list.\n\n`fill(..., int from, int to)` adds all integers from `from` to `to`, both included, to the given list. It must accept a `List<Integer>`, a `List<Number>` and a `List<Object>`.',
    starter: {
      'ListTools.java': java`
import java.util.List;

public class ListTools {
    public static double average(List<Number> numbers) {
        return 0;
    }

    public static void fill(List<Integer> list, int from, int to) {
    }
}
`,
      ...demo('System.out.println("Call ListTools here.");\n'),
    },
    solution: { 'ListTools.java': java`
import java.util.List;

public class ListTools {
    public static double average(List<? extends Number> numbers) {
        if (numbers.isEmpty()) {
            return 0;
        }
        double sum = 0;
        for (Number n : numbers) {
            sum += n.doubleValue();
        }
        return sum / numbers.size();
    }

    public static void fill(
            List<? super Integer> list, int from, int to) {
        for (int i = from; i <= to; i++) {
            list.add(i);
        }
    }
}
` },
    tests: [
      { name: 'Average of integers and doubles', code: java`
List<Integer> a = Arrays.asList(1, 2, 4, 5);
List<Double> b = Arrays.asList(0.5, 1.5);
System.out.println(ListTools.average(a));
System.out.println(ListTools.average(b));
` },
      { name: 'Average of mixed numbers', code: java`
List<Number> a = new ArrayList<>();
a.add(3);
a.add(4.5);
System.out.println(ListTools.average(a));
System.out.println(ListTools.average(new ArrayList<Integer>()));
` },
      { name: 'Fill three kinds of lists', code: java`
List<Integer> a = new ArrayList<>();
List<Number> b = new ArrayList<>(Arrays.asList(0.5));
List<Object> c = new ArrayList<>(Arrays.asList("go"));
ListTools.fill(a, 1, 3);
ListTools.fill(b, -1, 0);
ListTools.fill(c, 7, 7);
System.out.println(a + " " + b + " " + c);
` },
      { name: 'Nothing to fill', code: java`
List<Integer> a = new ArrayList<>();
ListTools.fill(a, 3, 1);
System.out.println(a);
` },
    ],
    hints: [
      { en: '`average` only reads, so use `List<? extends Number>`.', ar: 'الدالة `average` تقرأ فقط، فاستخدم `List<? extends Number>`.' },
      { en: 'Every `Number` has `doubleValue()`. Add those up.', ar: 'كل `Number` يملك `doubleValue()`. اجمع هذه القيم.' },
      { en: '`fill` only writes integers, so use `List<? super Integer>`.', ar: 'الدالة `fill` تكتب أعدادًا صحيحة فقط، فاستخدم `List<? super Integer>`.' },
    ],
    note: { en: 'A short rule: `extends` when the list gives you values, `super` when it takes them.', ar: 'قاعدة قصيرة: `extends` عندما تعطيك القائمة قيمًا، و`super` عندما تأخذها منك.' },
  },
  {
    id: 'p7',
    title: 'Your own linked list',
    level: 'exam',
    prompt: 'Build a generic linked list without any class from `java.util`. `Node<E>` is given. Complete `Chain<E>`:\n\n- `void addFirst(E item)` and `void addLast(E item)`\n- `E get(int index)` returns the item, or `null` if the index does not exist\n- `boolean remove(E item)` removes the first item that equals the given one and returns whether there was one\n- `int size()`\n- `toString()` gives `[a, b, c]`, and `[]` for an empty chain',
    starter: {
      'Chain.java': java`
public class Chain<E> {
    private Node<E> head;
}
`,
      'Node.java': java`
public class Node<E> {
    E item;
    Node<E> next;

    Node(E item) {
        this.item = item;
    }
}
`,
      ...demo('System.out.println("Try your chain here.");\n'),
    },
    solution: { 'Chain.java': java`
public class Chain<E> {
    private Node<E> head;
    private int size;

    public void addFirst(E item) {
        Node<E> node = new Node<>(item);
        node.next = head;
        head = node;
        size++;
    }

    public void addLast(E item) {
        if (head == null) {
            addFirst(item);
            return;
        }
        Node<E> last = head;
        while (last.next != null) {
            last = last.next;
        }
        last.next = new Node<>(item);
        size++;
    }

    public E get(int index) {
        if (index < 0 || index >= size) {
            return null;
        }
        Node<E> node = head;
        for (int i = 0; i < index; i++) {
            node = node.next;
        }
        return node.item;
    }

    public boolean remove(E item) {
        Node<E> before = null;
        for (Node<E> n = head; n != null; n = n.next) {
            if (n.item.equals(item)) {
                if (before == null) {
                    head = n.next;
                } else {
                    before.next = n.next;
                }
                size--;
                return true;
            }
            before = n;
        }
        return false;
    }

    public int size() {
        return size;
    }

    @Override
    public String toString() {
        String s = "[";
        for (Node<E> n = head; n != null; n = n.next) {
            s += n.item + (n.next == null ? "" : ", ");
        }
        return s + "]";
    }
}
` },
    tests: [
      { name: 'Add at both ends', code: java`
Chain<String> c = new Chain<>();
System.out.println(c + " " + c.size());
c.addLast("b");
c.addLast("c");
c.addFirst("a");
System.out.println(c + " " + c.size());
` },
      { name: 'Get', code: java`
Chain<Integer> c = new Chain<>();
c.addLast(10);
c.addLast(20);
System.out.println(c.get(0) + c.get(1));
System.out.println(c.get(2) + " " + c.get(-1));
` },
      { name: 'Remove first, middle and last', code: java`
Chain<String> c = new Chain<>();
for (String s : "a b c d".split(" ")) {
    c.addLast(s);
}
System.out.println(c.remove("a") + " " + c);
System.out.println(c.remove("c") + " " + c);
System.out.println(c.remove("d") + " " + c);
System.out.println(c.remove("x") + " " + c.size());
` },
      { name: 'Only the first equal item', code: java`
Chain<Integer> c = new Chain<>();
c.addLast(5000);
c.addLast(5000);
System.out.println(c.remove(5000) + " " + c);
` },
      { name: 'Empty it and use it again', code: java`
Chain<String> c = new Chain<>();
c.addFirst("a");
c.remove("a");
System.out.println(c + " " + c.get(0));
c.addLast("z");
System.out.println(c + " " + c.size());
` },
    ],
    hints: [
      { en: 'Draw the nodes on paper. `addFirst` sets `node.next = head;` and then `head = node;`.', ar: 'ارسم العقد على ورقة. تنفذ `addFirst` السطر `node.next = head;` ثم `head = node;`.' },
      { en: 'For `addLast`, treat the empty chain separately. Otherwise walk until `last.next == null`.', ar: 'في `addLast` عالج السلسلة الفارغة وحدها. وإلا فامشِ حتى تصبح `last.next == null`.' },
      { en: 'To remove a node, the node before it must point past it: `before.next = n.next;`. If there is no node before it, move `head`.', ar: 'لحذف عقدة يجب أن تتخطاها التي قبلها: `before.next = n.next;`. وإذا لم توجد عقدة قبلها فحرّك `head`.' },
    ],
    note: { en: 'This is how `LinkedList` works inside, except that its nodes also know the node before them.', ar: 'هكذا تعمل `LinkedList` من الداخل، إلا أن عقدها تعرف أيضًا العقدة السابقة.' },
  },
  {
    id: 'p8',
    title: 'Store with keys',
    level: 'exam',
    prompt: 'The interface `HasKey<K>` is given. Write the generic class `Store<K extends Comparable<K>, V extends HasKey<K>>`, which keeps its items in an `ArrayList<V>` that is always sorted by key.\n\n- `boolean add(V item)` puts the item in the right place, or returns `false` if its key is already used\n- `V find(K key)` returns the item, or `null`\n- `ArrayList<V> between(K low, K high)` returns the items whose keys are from `low` to `high`, both included, in order\n- `int size()`\n\nThen write `Product`, which implements `HasKey<Integer>`. The constructor is `Product(int code, String name)`, the key is the code, and `toString()` gives `12:pen`.',
    starter: {
      'Store.java': java`
import java.util.ArrayList;

public class Store<K extends Comparable<K>, V extends HasKey<K>> {
}
`,
      'Product.java': java`
public class Product {
}
`,
      'HasKey.java': java`
public interface HasKey<K> {
    K key();
}
`,
      ...demo('System.out.println("Try your store here.");\n'),
    },
    solution: {
      'Store.java': java`
import java.util.ArrayList;

public class Store<K extends Comparable<K>, V extends HasKey<K>> {
    private ArrayList<V> items = new ArrayList<>();

    public boolean add(V item) {
        int i = 0;
        while (i < items.size()) {
            int order = items.get(i).key().compareTo(item.key());
            if (order == 0) {
                return false;
            }
            if (order > 0) {
                break;
            }
            i++;
        }
        items.add(i, item);
        return true;
    }

    public V find(K key) {
        for (V item : items) {
            if (item.key().compareTo(key) == 0) {
                return item;
            }
        }
        return null;
    }

    public ArrayList<V> between(K low, K high) {
        ArrayList<V> result = new ArrayList<>();
        for (V item : items) {
            if (item.key().compareTo(low) >= 0
                    && item.key().compareTo(high) <= 0) {
                result.add(item);
            }
        }
        return result;
    }

    public int size() {
        return items.size();
    }
}
`,
      'Product.java': java`
public class Product implements HasKey<Integer> {
    private int code;
    private String name;

    public Product(int code, String name) {
        this.code = code;
        this.name = name;
    }

    @Override
    public Integer key() {
        return code;
    }

    @Override
    public String toString() {
        return code + ":" + name;
    }
}
`,
    },
    tests: [
      { name: 'Product', code: java`
HasKey<Integer> p = new Product(12, "pen");
System.out.println(p + " " + (p.key() + 1));
` },
      { name: 'Add and find', code: java`
Store<Integer, Product> s = new Store<>();
System.out.println(s.add(new Product(40, "cup")));
System.out.println(s.add(new Product(12, "pen")));
System.out.println(s.add(new Product(40, "bag")));
System.out.println(s.find(40) + " " + s.find(5) + " " + s.size());
` },
      { name: 'Between', code: java`
Store<Integer, Product> s = new Store<>();
int[] codes = {5000, 200, 9000, 1000, 7000};
for (int c : codes) {
    s.add(new Product(c, "p"));
}
System.out.println(s.between(1000, 7000));
System.out.println(s.between(0, 99999).size());
System.out.println(s.between(7000, 1000));
` },
      { name: 'Text keys', code: java`
class City implements HasKey<String> {
    String name;

    City(String name) {
        this.name = name;
    }

    public String key() {
        return name;
    }

    public String toString() {
        return name;
    }
}
Store<String, City> s = new Store<>();
for (String n : "Taif Abha Jeddah Hail".split(" ")) {
    s.add(new City(n));
}
System.out.println(s.between("A", "Z"));
System.out.println(s.find("Hail") + " " + s.add(new City("Abha")));
` },
    ],
    hints: [
      { en: 'Write `Product` first: `implements HasKey<Integer>` and `public Integer key()`.', ar: 'اكتب `Product` أولًا: `implements HasKey<Integer>` و`public Integer key()`.' },
      { en: 'In `add`, walk to the first item whose key is larger, and insert there with `items.add(i, item)`.', ar: 'في `add` امشِ إلى أول عنصر مفتاحه أكبر، ثم أدخل هناك بـ `items.add(i, item)`.' },
      { en: 'All comparisons go through `compareTo`, for example `items.get(i).key().compareTo(item.key())`. 0 means the key is used.', ar: 'كل المقارنات عبر `compareTo`، مثل `items.get(i).key().compareTo(item.key())`. والنتيجة 0 تعني أن المفتاح مستخدم.' },
    ],
    note: { en: '`Store` never mentions `Product`. The two bounds promise everything it needs: a key, and an order for the keys.', ar: 'لا يذكر `Store` الصنف `Product` أبدًا. يضمن الشرطان `extends` كل ما يحتاج إليه: مفتاحًا وترتيبًا للمفاتيح.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'Who is T?',
    level: 'easy',
    task: 'The program should print the first item of each array: `sun` and `4`.',
    files: { 'Main.java': java`
public class Main {
    static T first(T[] items) {
        return items[0];
    }

    public static void main(String[] args) {
        String[] words = {"sun", "moon"};
        Integer[] numbers = {4, 8};
        System.out.println(first(words));
        System.out.println(first(numbers));
    }
}
` },
    line: 'static T first(T[] items) {',
    fix: 'static <T> T first(T[] items) {',
    result: 'does not compile',
    why: { en: 'Without `<T>` before the return type, Java looks for a class named `T` and does not find one.', ar: 'بدون `<T>` قبل نوع الإرجاع تبحث Java عن صنف اسمه `T` ولا تجده.' },
  },
  {
    id: 'b2',
    title: 'The list that takes everything',
    level: 'medium',
    task: 'Only numbers belong in this list. The compiler should help to find the wrong line. The program should print 30.',
    files: { 'Main.java': java`
import java.util.ArrayList;

public class Main {
    static int sum(ArrayList<Integer> list) {
        int sum = 0;
        for (int n : list) {
            sum += n;
        }
        return sum;
    }

    static ArrayList<Integer> read(String[] texts) {
        ArrayList list = new ArrayList();
        for (String t : texts) {
            list.add(t);
        }
        return list;
    }

    public static void main(String[] args) {
        String[] texts = {"10", "20"};
        System.out.println(sum(read(texts)));
    }
}
` },
    line: 'list.add(t);',
    fix: 'list.add(Integer.parseInt(t));',
    result: 'crashes',
    why: { en: 'The raw type `ArrayList` accepted the texts, and the crash came much later, in `sum`. With `ArrayList<Integer> list`, the compiler would have refused `list.add(t)` at once.', ar: 'قبل النوع الخام `ArrayList` النصوص، وظهر الخطأ متأخرًا في `sum`. ولو كُتبت `ArrayList<Integer> list` لرفض المترجم `list.add(t)` فورًا.' },
  },
  {
    id: 'b3',
    title: 'The same but not equal',
    level: 'medium',
    task: 'Both pairs hold the same values, so the program should print `true` two times.',
    files: { 'Main.java': java`
class Pair<T> {
    private T a;
    private T b;

    Pair(T a, T b) {
        this.a = a;
        this.b = b;
    }

    boolean isDouble() {
        return a == b;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Pair<>(7, 7).isDouble());
        System.out.println(new Pair<>(700, 700).isDouble());
    }
}
` },
    line: 'return a == b;',
    fix: 'return a.equals(b);',
    result: 'wrong output',
    why: { en: '`T` is always an object type, so `==` asks if it is the same object. Java reuses `Integer` objects only from -128 to 127, so 7 works by luck and 700 does not.', ar: 'النوع `T` نوع كائن دائمًا، لذلك تسأل `==` هل هو الكائن نفسه. وتعيد Java استخدام كائنات `Integer` من -128 إلى 127 فقط، فينجح 7 بالصدفة ولا ينجح 700.' },
  },
  {
    id: 'b4',
    title: 'The champion that never changes',
    level: 'exam',
    task: 'The method should return the largest item. The program should print `zebra` and `9`.',
    files: { 'Main.java': java`
import java.util.*;

public class Main {
    static <T extends Comparable<T>> T max(List<T> items) {
        T best = items.get(0);
        for (T item : items) {
            if (item.compareTo(best) == 1) {
                best = item;
            }
        }
        return best;
    }

    public static void main(String[] args) {
        List<String> words = Arrays.asList("ant", "zebra", "cow");
        List<Integer> numbers = Arrays.asList(3, 9, 5);
        System.out.println(max(words));
        System.out.println(max(numbers));
    }
}
` },
    line: 'if (item.compareTo(best) == 1) {',
    fix: 'if (item.compareTo(best) > 0) {',
    result: 'wrong output',
    why: { en: '`compareTo` promises only a sign, not the number 1. For an `Integer` it happens to be 1, but for a `String` it is the distance between the letters, here 25.', ar: 'تضمن `compareTo` الإشارة فقط وليس العدد 1. مع `Integer` تكون 1 بالصدفة، أما مع `String` فهي الفرق بين الحرفين، وهنا 25.' },
  },
]
