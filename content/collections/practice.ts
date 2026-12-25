import { allPrivate, demo, java, program, type Bug, type Problem } from '../types.ts'

const util = 'import java.util.*;'

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'Remove the short words',
    level: 'easy',
    prompt: 'Complete `removeShort(ArrayList<String> words, int min)`. It deletes every word with fewer than `min` characters from the given list and returns how many were deleted. The order of the other words stays the same.',
    starter: program('static int removeShort(ArrayList<String> words, int min) {\n    return 0;\n}\n', 'ArrayList<String> w = new ArrayList<>();\nw.add("go");\nw.add("java");\nSystem.out.println(removeShort(w, 3) + " " + w);\n', util),
    solution: program(`static int removeShort(ArrayList<String> words, int min) {
    int removed = 0;
    Iterator<String> it = words.iterator();
    while (it.hasNext()) {
        if (it.next().length() < min) {
            it.remove();
            removed++;
        }
    }
    return removed;
}
`, 'ArrayList<String> w = new ArrayList<>();\nw.add("go");\nw.add("java");\nSystem.out.println(removeShort(w, 3) + " " + w);\n', util),
    tests: [
      { name: 'Some short words', code: java`
ArrayList<String> w = new ArrayList<>(
        Arrays.asList("go", "java", "is", "fun"));
System.out.println(Main.removeShort(w, 3) + " " + w);
` },
      { name: 'Short words side by side', code: java`
ArrayList<String> w = new ArrayList<>(
        Arrays.asList("a", "b", "c", "long", "d", "e"));
System.out.println(Main.removeShort(w, 2) + " " + w);
` },
      { name: 'Nothing to delete', code: java`
ArrayList<String> w = new ArrayList<>(Arrays.asList("one", "two"));
System.out.println(Main.removeShort(w, 3) + " " + w);
` },
      { name: 'Empty list', code: java`
ArrayList<String> w = new ArrayList<>();
System.out.println(Main.removeShort(w, 3) + " " + w);
` },
    ],
    hints: [
      { en: 'A for-each loop crashes when you delete inside it. Use an `Iterator<String>`.', ar: 'تتوقف حلقة for-each بخطأ إذا حذفت داخلها. استخدم `Iterator<String>`.' },
      { en: 'Loop with `while (it.hasNext())` and call `it.next()` only once per round.', ar: 'كرر باستخدام `while (it.hasNext())` واستدعِ `it.next()` مرة واحدة فقط في كل دورة.' },
      { en: 'If the word is too short, call `it.remove()` and count it.', ar: 'إذا كانت الكلمة قصيرة استدعِ `it.remove()` وزد العداد.' },
    ],
    note: { en: 'A loop from the last index down to 0 with `words.remove(i)` works as well, because only items you already saw will move.', ar: 'تصلح أيضًا حلقة من آخر مكان إلى 0 مع `words.remove(i)`، لأن العناصر التي تتحرك هي التي مررت عليها فقط.' },
  },
  {
    id: 'p2',
    title: 'The first repeat',
    level: 'easy',
    prompt: 'Complete `firstRepeat(int[] numbers)`. It goes through the array from the left and returns the first number that it has seen before. It returns -1 if every number is different. Use a `HashSet`, and go through the array only once.',
    starter: program('static int firstRepeat(int[] numbers) {\n    return -1;\n}\n', 'System.out.println(firstRepeat(new int[] {4, 7, 9, 7, 4}));\n', util),
    solution: program(`static int firstRepeat(int[] numbers) {
    HashSet<Integer> seen = new HashSet<>();
    for (int n : numbers) {
        if (!seen.add(n)) {
            return n;
        }
    }
    return -1;
}
`, 'System.out.println(firstRepeat(new int[] {4, 7, 9, 7, 4}));\n', util),
    tests: [
      { name: 'Two repeats', code: java`
System.out.println(Main.firstRepeat(new int[] {4, 7, 9, 7, 4}));
` },
      { name: 'All different', code: java`
System.out.println(Main.firstRepeat(new int[] {3, 1, 2}));
System.out.println(Main.firstRepeat(new int[0]));
` },
      { name: 'Side by side', code: java`
System.out.println(Main.firstRepeat(new int[] {5, 5, 1, 1}));
` },
      { name: 'A large array', code: java`
int[] big = new int[20001];
for (int i = 0; i < 20000; i++) {
    big[i] = i;
}
big[20000] = 12345;
System.out.println(Main.firstRepeat(big));
` },
    ],
    hints: [
      { en: 'Create the set before the loop: `HashSet<Integer> seen = new HashSet<>();`.', ar: 'أنشئ المجموعة قبل الحلقة: `HashSet<Integer> seen = new HashSet<>();`.' },
      { en: 'For each number, check if it is in the set. If not, put it in.', ar: 'مع كل عدد افحص هل هو في المجموعة باستخدام `contains`. إذا لم يكن فأضفه.' },
      { en: '`add` does both: it returns `false` when the value was already there.', ar: 'تفعل `add` الأمرين معًا: ترجع `false` إذا كانت القيمة موجودة.' },
    ],
    note: { en: 'Two nested loops would need up to 200 million steps for the last test. The set needs 20,001.', ar: 'تحتاج حلقتان متداخلتان إلى نحو 200 مليون خطوة في الاختبار الأخير. أما `HashSet` فتحتاج إلى 20,001.' },
  },
  {
    id: 'p3',
    title: 'Shopping list',
    level: 'easy',
    prompt: 'Complete the class `ShoppingList`. It keeps its items in an `ArrayList<String>`.\n\n`add(String item)` puts an item at the end and returns `true`. If the item is already there, also in other letter case, it adds nothing and returns `false`.\n\n`buy(String item)` removes the item, ignoring letter case, and returns whether it was there. `toString()` gives the items separated by a comma and a space, or `Empty`.',
    starter: {
      'ShoppingList.java': java`
import java.util.ArrayList;

public class ShoppingList {
    private ArrayList<String> items = new ArrayList<>();

    public boolean add(String item) {
        return false;
    }

    public boolean buy(String item) {
        return false;
    }

    @Override
    public String toString() {
        return "";
    }
}
`,
      ...demo('ShoppingList list = new ShoppingList();\nlist.add("Milk");\nlist.add("bread");\nSystem.out.println(list);\n'),
    },
    solution: { 'ShoppingList.java': java`
import java.util.ArrayList;

public class ShoppingList {
    private ArrayList<String> items = new ArrayList<>();

    private int find(String item) {
        for (int i = 0; i < items.size(); i++) {
            if (items.get(i).equalsIgnoreCase(item)) {
                return i;
            }
        }
        return -1;
    }

    public boolean add(String item) {
        if (find(item) >= 0) {
            return false;
        }
        return items.add(item);
    }

    public boolean buy(String item) {
        int i = find(item);
        if (i < 0) {
            return false;
        }
        items.remove(i);
        return true;
    }

    @Override
    public String toString() {
        return items.isEmpty() ? "Empty" : String.join(", ", items);
    }
}
` },
    tests: [
      { name: 'Add and print', code: java`
ShoppingList list = new ShoppingList();
System.out.println(list);
System.out.println(list.add("Milk") + " " + list.add("bread"));
System.out.println(list);
` },
      { name: 'No duplicates', code: java`
ShoppingList list = new ShoppingList();
list.add("Milk");
System.out.println(list.add("MILK") + " " + list);
` },
      { name: 'Buy', code: java`
ShoppingList list = new ShoppingList();
list.add("Milk");
list.add("bread");
list.add("Eggs");
System.out.println(list.buy("BREAD") + " " + list.buy("rice"));
System.out.println(list);
` },
      { name: 'Buy everything', code: java`
ShoppingList list = new ShoppingList();
list.add("Tea");
list.buy("tea");
System.out.println(list + " " + list.add("tea"));
` },
      allPrivate('ShoppingList'),
    ],
    hints: [
      { en: '`contains` compares with `equals`, so it does not ignore letter case. Write a private method `find` that uses `equalsIgnoreCase`.', ar: 'تقارن `contains` باستخدام `equals` فلا تتجاهل حالة الأحرف. اكتب دالة خاصة `find` تستخدم `equalsIgnoreCase`.' },
      { en: 'Let `find` return the index or -1. Then `add` and `buy` are short.', ar: 'اجعل `find` ترجع رقم المكان أو -1. عندها تصبح `add` و`buy` قصيرتين.' },
      { en: '`String.join(", ", items)` builds the text for you.', ar: 'تبني لك `String.join(", ", items)` النص كاملًا.' },
    ],
    note: { en: 'In `buy`, `items.remove(i)` with an `int` deletes by index. That is what you want here.', ar: 'في `buy` تحذف `items.remove(i)` مع عدد `int` حسب المكان، وهذا هو المطلوب هنا.' },
  },
  {
    id: 'p4',
    title: 'The most common word',
    level: 'medium',
    prompt: 'Complete `mostCommon(String text)`. The words are separated by single spaces. It returns the word that appears most often, in small letters. Letter case does not matter, so `The` and `the` are the same word. If several words are equally common, return the first one in alphabetical order.',
    starter: program('static String mostCommon(String text) {\n    return "";\n}\n', 'System.out.println(mostCommon("The cat and the dog"));\n', util),
    solution: program(`static String mostCommon(String text) {
    HashMap<String, Integer> counts = new HashMap<>();
    for (String w : text.toLowerCase().split(" ")) {
        counts.put(w, counts.getOrDefault(w, 0) + 1);
    }
    String best = "";
    int most = 0;
    for (String w : new TreeSet<>(counts.keySet())) {
        if (counts.get(w) > most) {
            best = w;
            most = counts.get(w);
        }
    }
    return best;
}
`, 'System.out.println(mostCommon("The cat and the dog"));\n', util),
    tests: [
      { name: 'One clear winner', code: java`
System.out.println(Main.mostCommon("The cat and the dog"));
` },
      { name: 'Equally common', code: java`
System.out.println(Main.mostCommon("tea milk tea milk egg"));
System.out.println(Main.mostCommon("sun rain wind"));
` },
      { name: 'Letter case', code: java`
System.out.println(Main.mostCommon("Go stop GO stop go"));
` },
      { name: 'One word', code: java`
System.out.println(Main.mostCommon("Hello"));
` },
    ],
    hints: [
      { en: 'First count. `text.toLowerCase().split(" ")` gives the words and a `HashMap<String, Integer>` holds the counts.', ar: 'ابدأ بالعد. تعطي `text.toLowerCase().split(" ")` الكلمات وتحفظ `HashMap<String, Integer>` الأعداد.' },
      { en: '`counts.put(w, counts.getOrDefault(w, 0) + 1)` works for new and for known words.', ar: 'تعمل `counts.put(w, counts.getOrDefault(w, 0) + 1)` مع الكلمات الجديدة والموجودة.' },
      { en: 'Then loop over `new TreeSet<>(counts.keySet())`. The words come in alphabetical order, so a strict `>` keeps the first of equals.', ar: 'ثم كرر على `new TreeSet<>(counts.keySet())`. تأتي الكلمات بترتيب أبجدي، فتُبقي المقارنة `>` الأولى عند التساوي.' },
    ],
    note: { en: 'A loop directly over `keySet()` would give an order that you cannot predict, and the tie rule would fail sometimes.', ar: 'التكرار على `keySet()` مباشرة يعطي ترتيبًا لا يمكن توقعه، فتفشل قاعدة التساوي أحيانًا.' },
  },
  {
    id: 'p5',
    title: 'Insert and stay sorted',
    level: 'medium',
    prompt: 'The list is always sorted from small to large. Complete two methods.\n\n`insert(ArrayList<Integer> list, int value)` puts the value in the right place, so that the list stays sorted. If the value is already there, nothing changes. It returns the index of the value.\n\n`countBelow(ArrayList<Integer> list, int limit)` returns how many numbers are smaller than the limit. No number appears twice. Use `Collections.binarySearch` in both, and do not sort.',
    starter: program('static int insert(ArrayList<Integer> list, int value) {\n    return 0;\n}\n\nstatic int countBelow(ArrayList<Integer> list, int limit) {\n    return 0;\n}\n', 'ArrayList<Integer> a = new ArrayList<>(Arrays.asList(2, 5, 9));\nSystem.out.println(insert(a, 7) + " " + a);\n', util),
    solution: program(`static int insert(ArrayList<Integer> list, int value) {
    int i = Collections.binarySearch(list, value);
    if (i < 0) {
        i = -i - 1;
        list.add(i, value);
    }
    return i;
}

static int countBelow(ArrayList<Integer> list, int limit) {
    int i = Collections.binarySearch(list, limit);
    return i >= 0 ? i : -i - 1;
}
`, 'ArrayList<Integer> a = new ArrayList<>(Arrays.asList(2, 5, 9));\nSystem.out.println(insert(a, 7) + " " + a);\n', util),
    tests: [
      { name: 'In the middle', code: java`
ArrayList<Integer> a = new ArrayList<>(Arrays.asList(2, 5, 9));
System.out.println(Main.insert(a, 7) + " " + a);
` },
      { name: 'At both ends', code: java`
ArrayList<Integer> a = new ArrayList<>(Arrays.asList(2, 5, 9));
System.out.println(Main.insert(a, 1) + " " + Main.insert(a, 20));
System.out.println(a);
` },
      { name: 'Already there', code: java`
ArrayList<Integer> a = new ArrayList<>(Arrays.asList(2, 5, 9));
System.out.println(Main.insert(a, 5) + " " + a);
` },
      { name: 'Start with nothing', code: java`
ArrayList<Integer> a = new ArrayList<>();
for (int v : new int[] {30, 10, 20, 10}) {
    Main.insert(a, v);
}
System.out.println(a);
` },
      { name: 'Count below', code: java`
ArrayList<Integer> a = new ArrayList<>(Arrays.asList(2, 5, 9));
System.out.println(Main.countBelow(a, 9) + " "
        + Main.countBelow(a, 6) + " " + Main.countBelow(a, 1));
System.out.println(Main.countBelow(a, 100));
` },
    ],
    hints: [
      { en: '`Collections.binarySearch(list, value)` gives the index, or a negative number if the value is missing.', ar: 'ترجع `Collections.binarySearch(list, value)` رقم المكان، أو عددًا سالبًا إذا لم تجد القيمة.' },
      { en: 'The negative number is `-place - 1`. Solve for the place: `-i - 1`.', ar: 'العدد السالب هو `-place - 1`. احسب المكان منه: `-i - 1`.' },
      { en: 'In a sorted list without repeats, the index of a value is also the number of smaller values.', ar: 'في قائمة مرتبة بلا تكرار، رقم مكان القيمة هو نفسه عدد القيم الأصغر منها: `i`.' },
    ],
    note: { en: 'Why is there an extra -1? Without it, "missing, belongs at index 0" and "found at index 0" would both be 0.', ar: 'لماذا يوجد -1 إضافي في `binarySearch`؟ بدونه تصبح "غير موجودة ومكانها 0" و"موجودة في المكان 0" النتيجة نفسها.' },
  },
  {
    id: 'p6',
    title: 'Emergency room',
    level: 'medium',
    prompt: 'Complete `Patient` so that it implements `Comparable<Patient>`. A higher `urgency` comes first. With the same urgency, the smaller `number` comes first.\n\nThen complete `EmergencyRoom`, which uses a `PriorityQueue<Patient>`. `arrive(String name, int urgency)` gives the patient the next number, starting at 1, and adds the patient. `next()` removes the patient whose turn it is and returns the name, or `Nobody` if the room is empty. `waiting()` returns how many are left.',
    starter: {
      'EmergencyRoom.java': java`
import java.util.PriorityQueue;

public class EmergencyRoom {
    public void arrive(String name, int urgency) {
    }

    public String next() {
        return "";
    }

    public int waiting() {
        return 0;
    }
}
`,
      'Patient.java': java`
public class Patient {
    private String name;
    private int urgency;
    private int number;

    public Patient(String name, int urgency, int number) {
        this.name = name;
        this.urgency = urgency;
        this.number = number;
    }

    public String getName() {
        return name;
    }
}
`,
      ...demo('EmergencyRoom room = new EmergencyRoom();\nroom.arrive("Adel", 2);\nroom.arrive("Mona", 5);\nSystem.out.println(room.next() + " " + room.waiting());\n'),
    },
    solution: {
      'EmergencyRoom.java': java`
import java.util.PriorityQueue;

public class EmergencyRoom {
    private PriorityQueue<Patient> queue = new PriorityQueue<>();
    private int arrived = 0;

    public void arrive(String name, int urgency) {
        arrived++;
        queue.add(new Patient(name, urgency, arrived));
    }

    public String next() {
        if (queue.isEmpty()) {
            return "Nobody";
        }
        return queue.poll().getName();
    }

    public int waiting() {
        return queue.size();
    }
}
`,
      'Patient.java': java`
public class Patient implements Comparable<Patient> {
    private String name;
    private int urgency;
    private int number;

    public Patient(String name, int urgency, int number) {
        this.name = name;
        this.urgency = urgency;
        this.number = number;
    }

    public String getName() {
        return name;
    }

    @Override
    public int compareTo(Patient other) {
        if (urgency != other.urgency) {
            return Integer.compare(other.urgency, urgency);
        }
        return Integer.compare(number, other.number);
    }
}
`,
    },
    tests: [
      { name: 'Most urgent first', code: java`
EmergencyRoom room = new EmergencyRoom();
room.arrive("Adel", 2);
room.arrive("Mona", 5);
room.arrive("Fahd", 3);
System.out.println(room.next() + " " + room.next());
System.out.println(room.waiting());
` },
      { name: 'Same urgency', code: java`
EmergencyRoom room = new EmergencyRoom();
for (String n : "Zain Adel Mona Badr Wafa".split(" ")) {
    room.arrive(n, 3);
}
for (int i = 0; i < 5; i++) {
    System.out.print(room.next() + " ");
}
System.out.println();
` },
      { name: 'Late but urgent', code: java`
EmergencyRoom room = new EmergencyRoom();
room.arrive("Adel", 1);
room.arrive("Mona", 1);
System.out.println(room.next());
room.arrive("Fahd", 4);
System.out.println(room.next() + " " + room.next());
` },
      { name: 'Empty room', code: java`
EmergencyRoom room = new EmergencyRoom();
System.out.println(room.next() + " " + room.waiting());
` },
    ],
    hints: [
      { en: '`PriorityQueue` calls `compareTo`. The patient that is "smaller" leaves first.', ar: 'تستدعي `PriorityQueue` الدالة `compareTo`. ويخرج أولًا المريض "الأصغر".' },
      { en: 'For the higher urgency first, write `Integer.compare(other.urgency, urgency)`.', ar: 'لتأتي الأولوية الأعلى أولًا اكتب `Integer.compare(other.urgency, urgency)`.' },
      { en: '`poll()` returns `null` when the queue is empty. Check `isEmpty()` before you call `getName()`.', ar: 'ترجع `poll()` القيمة `null` إذا كان الطابور فارغًا. افحص `isEmpty()` قبل استدعاء `getName()`.' },
    ],
    note: { en: 'Without the number, equal patients would leave in an order that Java does not promise.', ar: 'بدون الرقم `number` يخرج المرضى المتساوون بترتيب لا تضمنه Java.' },
  },
  {
    id: 'p7',
    title: 'Edit a list while walking',
    level: 'medium',
    prompt: 'Complete `clean(List<Integer> list)`. In one walk with a `ListIterator` it changes the given list:\n\n- every 0 is deleted\n- every negative number is replaced with its positive value\n- behind every number above 100, a -1 is inserted as a marker\n\nThe markers themselves must stay -1. A negative number such as -200 becomes 200 and gets a marker as well. The method returns the new size.',
    starter: program('static int clean(List<Integer> list) {\n    return list.size();\n}\n', 'List<Integer> a = new ArrayList<>(Arrays.asList(5, 0, -3, 150));\nSystem.out.println(clean(a) + " " + a);\n', util),
    solution: program(`static int clean(List<Integer> list) {
    ListIterator<Integer> it = list.listIterator();
    while (it.hasNext()) {
        int n = it.next();
        if (n == 0) {
            it.remove();
            continue;
        }
        if (n < 0) {
            n = -n;
            it.set(n);
        }
        if (n > 100) {
            it.add(-1);
        }
    }
    return list.size();
}
`, 'List<Integer> a = new ArrayList<>(Arrays.asList(5, 0, -3, 150));\nSystem.out.println(clean(a) + " " + a);\n', util),
    tests: [
      { name: 'A bit of everything', code: java`
List<Integer> a = new ArrayList<>(Arrays.asList(5, 0, -3, 150));
System.out.println(Main.clean(a) + " " + a);
` },
      { name: 'Zeros side by side', code: java`
List<Integer> a = new LinkedList<>(Arrays.asList(0, 0, 7, 0, 0));
System.out.println(Main.clean(a) + " " + a);
` },
      { name: 'Large negative numbers', code: java`
List<Integer> a = new ArrayList<>(Arrays.asList(-200, 101, 100));
System.out.println(Main.clean(a) + " " + a);
` },
      { name: 'Empty list', code: java`
List<Integer> a = new ArrayList<>();
System.out.println(Main.clean(a) + " " + a);
` },
    ],
    hints: [
      { en: 'Get the walker with `list.listIterator()`. Call `it.next()` once per round and store the number.', ar: 'احصل على المكرر من `list.listIterator()`. استدعِ `it.next()` مرة واحدة في كل دورة واحفظ العدد.' },
      { en: '`it.set(...)` replaces the last number, `it.remove()` deletes it.', ar: 'تستبدل `it.set(...)` آخر عدد، وتحذفه `it.remove()`.' },
      { en: '`it.add(-1)` inserts behind the current number, and `next()` will not visit it. Call `set` before `add`, never after.', ar: 'تُدخل `it.add(-1)` بعد العدد الحالي ولن تزوره `next()`. استدعِ `set` قبل `add` وليس بعدها.' },
    ],
    note: { en: 'After `add` or `remove`, there is no "last item" any more. A `set` at that moment throws an `IllegalStateException`.', ar: 'بعد `add` أو `remove` لا يوجد "آخر عنصر". واستدعاء `set` عندها يرمي الخطأ `IllegalStateException`.' },
  },
  {
    id: 'p8',
    title: 'Merge two lines',
    level: 'medium',
    prompt: 'Both lists are sorted from small to large. Complete `merge(LinkedList<Integer> a, LinkedList<Integer> b)`. It moves all numbers into one new sorted `LinkedList` and returns it. Afterwards `a` and `b` are empty. Do not use any ready sort or a sorted collection.',
    starter: program('static LinkedList<Integer> merge(\n        LinkedList<Integer> a, LinkedList<Integer> b) {\n    return new LinkedList<>();\n}\n', 'LinkedList<Integer> a = new LinkedList<>(Arrays.asList(1, 6));\nLinkedList<Integer> b = new LinkedList<>(Arrays.asList(2, 9));\nSystem.out.println(merge(a, b));\n', util),
    solution: program(`static LinkedList<Integer> merge(
        LinkedList<Integer> a, LinkedList<Integer> b) {
    LinkedList<Integer> result = new LinkedList<>();
    while (!a.isEmpty() && !b.isEmpty()) {
        if (a.getFirst() <= b.getFirst()) {
            result.addLast(a.removeFirst());
        } else {
            result.addLast(b.removeFirst());
        }
    }
    result.addAll(a);
    result.addAll(b);
    a.clear();
    b.clear();
    return result;
}
`, 'LinkedList<Integer> a = new LinkedList<>(Arrays.asList(1, 6));\nLinkedList<Integer> b = new LinkedList<>(Arrays.asList(2, 9));\nSystem.out.println(merge(a, b));\n', util),
    tests: [
      { name: 'Mixed numbers', code: java`
LinkedList<Integer> a = new LinkedList<>(Arrays.asList(1, 6, 8));
LinkedList<Integer> b = new LinkedList<>(Arrays.asList(2, 6, 9));
System.out.println(Main.merge(a, b));
System.out.println(a + " " + b);
` },
      { name: 'One list is longer', code: java`
LinkedList<Integer> a = new LinkedList<>(Arrays.asList(5));
LinkedList<Integer> b =
        new LinkedList<>(Arrays.asList(1, 2, 7, 8, 9));
System.out.println(Main.merge(a, b));
System.out.println(a + " " + b);
` },
      { name: 'One list is empty', code: java`
LinkedList<Integer> a = new LinkedList<>();
LinkedList<Integer> b = new LinkedList<>(Arrays.asList(3, 4));
System.out.println(Main.merge(a, b) + " " + b);
System.out.println(Main.merge(a, b));
` },
      { name: 'Large equal numbers', code: java`
LinkedList<Integer> a =
        new LinkedList<>(Arrays.asList(1000, 1000, 3000));
LinkedList<Integer> b = new LinkedList<>(Arrays.asList(1000, 2000));
System.out.println(Main.merge(a, b));
` },
    ],
    hints: [
      { en: 'Only the two front numbers matter. Compare `a.getFirst()` with `b.getFirst()` and move the smaller one.', ar: 'المهم هو أول عدد في كل قائمة. قارن `a.getFirst()` مع `b.getFirst()` وانقل الأصغر.' },
      { en: 'Repeat while both lists still have numbers: `!a.isEmpty() && !b.isEmpty()`.', ar: 'كرر ما دامت الأعداد موجودة في القائمتين: `!a.isEmpty() && !b.isEmpty()`.' },
      { en: 'One list still has numbers at the end. They are already sorted, so `addAll` them, then `clear()` both.', ar: 'تبقى أعداد في إحدى القائمتين وهي مرتبة أصلًا، فأضفها بـ `addAll` ثم استدعِ `clear()` لكليهما.' },
    ],
    note: { en: 'Compare `Integer` objects with `<`, `<=` or `equals`. With `==`, 1000 and 1000 can be two different objects.', ar: 'قارن كائنات `Integer` باستخدام `<` أو `<=` أو `equals`. ومع `==` قد يكون 1000 و1000 كائنين مختلفين.' },
  },
  {
    id: 'p9',
    title: 'Grade book',
    level: 'exam',
    prompt: 'Write the class `GradeBook`. It stores the marks of each student in a `HashMap<String, ArrayList<Integer>>`.\n\n- `void add(String name, int mark)` adds a mark. Marks below 0 or above 100 are ignored completely.\n- `double average(String name)` returns the average, or -1.0 for an unknown student.\n- `String best()` returns the student with the highest average, or `None` if there are no marks. With equal averages, the first in alphabetical order wins.\n- `ArrayList<String> passed(double limit)` returns the names of all students with an average of at least the limit, in alphabetical order.\n\nAll fields must be private.',
    starter: {
      'GradeBook.java': java`
import java.util.ArrayList;
import java.util.HashMap;
import java.util.TreeSet;

public class GradeBook {
}
`,
      ...demo('System.out.println("Try your grade book here.");\n'),
    },
    solution: { 'GradeBook.java': java`
import java.util.ArrayList;
import java.util.HashMap;
import java.util.TreeSet;

public class GradeBook {
    private HashMap<String, ArrayList<Integer>> marks =
            new HashMap<>();

    public void add(String name, int mark) {
        if (mark < 0 || mark > 100) {
            return;
        }
        if (!marks.containsKey(name)) {
            marks.put(name, new ArrayList<>());
        }
        marks.get(name).add(mark);
    }

    public double average(String name) {
        if (!marks.containsKey(name)) {
            return -1;
        }
        double sum = 0;
        for (int mark : marks.get(name)) {
            sum += mark;
        }
        return sum / marks.get(name).size();
    }

    public String best() {
        String best = "None";
        double highest = -1;
        for (String name : new TreeSet<>(marks.keySet())) {
            if (average(name) > highest) {
                best = name;
                highest = average(name);
            }
        }
        return best;
    }

    public ArrayList<String> passed(double limit) {
        ArrayList<String> names = new ArrayList<>();
        for (String name : new TreeSet<>(marks.keySet())) {
            if (average(name) >= limit) {
                names.add(name);
            }
        }
        return names;
    }
}
` },
    tests: [
      { name: 'Averages', code: java`
GradeBook g = new GradeBook();
g.add("Sara", 90);
g.add("Omar", 70);
g.add("Sara", 85);
System.out.println(g.average("Sara") + " " + g.average("Omar"));
System.out.println(g.average("Lama"));
` },
      { name: 'Wrong marks are ignored', code: java`
GradeBook g = new GradeBook();
g.add("Omar", 101);
g.add("Omar", -1);
System.out.println(g.average("Omar") + " " + g.best());
g.add("Omar", 0);
g.add("Omar", 100);
System.out.println(g.average("Omar"));
` },
      { name: 'Best student', code: java`
GradeBook g = new GradeBook();
System.out.println(g.best());
g.add("Zaid", 90);
g.add("Hind", 80);
g.add("Hind", 100);
g.add("Omar", 89);
System.out.println(g.best());
` },
      { name: 'Everyone has 0', code: java`
GradeBook g = new GradeBook();
g.add("Zaid", 0);
g.add("Badr", 0);
System.out.println(g.best());
` },
      { name: 'Passed', code: java`
GradeBook g = new GradeBook();
g.add("Zaid", 60);
g.add("Omar", 59);
g.add("Hind", 95);
g.add("Amal", 61);
System.out.println(g.passed(60) + " " + g.passed(99));
` },
      allPrivate('GradeBook'),
    ],
    hints: [
      { en: 'Before the first mark of a student, put an empty list into the map: `marks.put(name, new ArrayList<>())`.', ar: 'قبل أول درجة للطالب ضع قائمة فارغة في الخريطة: `marks.put(name, new ArrayList<>())`.' },
      { en: '`marks.get(name)` returns the list itself. Adding to it changes the list inside the map.', ar: 'ترجع `marks.get(name)` القائمة نفسها. والإضافة إليها تغيّر القائمة الموجودة في الخريطة.' },
      { en: 'Loop over `new TreeSet<>(marks.keySet())` for alphabetical order. In `best`, start the highest average at -1, so that an average of 0 can win.', ar: 'كرر على `new TreeSet<>(marks.keySet())` للترتيب الأبجدي. وفي `best` ابدأ أعلى معدل من -1 حتى يفوز المعدل 0.' },
    ],
    note: { en: '`best` and `passed` call `average` instead of adding up the marks again. If the rule for the average changes, you change one method.', ar: 'تستدعي `best` و`passed` الدالة `average` بدل جمع الدرجات مرة أخرى. فإذا تغيرت قاعدة المعدل غيّرت دالة واحدة.' },
  },
  {
    id: 'p10',
    title: 'Cinema seats',
    level: 'exam',
    prompt: 'Complete `Seat(char row, int number)`. Two seats are equal when the row and the number are equal. Override `equals` and `hashCode`, implement `Comparable<Seat>` (first by row, then by number) and write `toString`, which gives `B7`.\n\nThen write `Cinema`, which keeps the booked seats in a `HashSet<Seat>`:\n\n- `boolean book(char row, int number)` returns `false` if the seat is taken\n- `boolean cancel(char row, int number)` returns whether the seat was booked\n- `int free(int total)` returns how many of the `total` seats are not booked\n- `ArrayList<Seat> booked()` returns the booked seats in sorted order\n\nAll fields must be private.',
    starter: {
      'Seat.java': java`
public class Seat {
    private char row;
    private int number;

    public Seat(char row, int number) {
        this.row = row;
        this.number = number;
    }
}
`,
      'Cinema.java': java`
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;

public class Cinema {
}
`,
      ...demo("System.out.println(new Seat('B', 7).equals(new Seat('B', 7)));\n"),
    },
    solution: {
      'Seat.java': java`
public class Seat implements Comparable<Seat> {
    private char row;
    private int number;

    public Seat(char row, int number) {
        this.row = row;
        this.number = number;
    }

    @Override
    public boolean equals(Object o) {
        if (!(o instanceof Seat)) {
            return false;
        }
        Seat other = (Seat) o;
        return row == other.row && number == other.number;
    }

    @Override
    public int hashCode() {
        return 31 * row + number;
    }

    @Override
    public int compareTo(Seat other) {
        if (row != other.row) {
            return Character.compare(row, other.row);
        }
        return Integer.compare(number, other.number);
    }

    @Override
    public String toString() {
        return "" + row + number;
    }
}
`,
      'Cinema.java': java`
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;

public class Cinema {
    private HashSet<Seat> taken = new HashSet<>();

    public boolean book(char row, int number) {
        return taken.add(new Seat(row, number));
    }

    public boolean cancel(char row, int number) {
        return taken.remove(new Seat(row, number));
    }

    public int free(int total) {
        return total - taken.size();
    }

    public ArrayList<Seat> booked() {
        ArrayList<Seat> list = new ArrayList<>(taken);
        Collections.sort(list);
        return list;
    }
}
`,
    },
    tests: [
      { name: 'Equal seats', code: java`
Object a = new Seat('B', 7);
Object b = new Seat('B', 7);
System.out.println(a.equals(b) + " "
        + (a.hashCode() == b.hashCode()));
System.out.println(a.equals(new Seat('B', 8)) + " "
        + a.equals(new Seat('C', 7)) + " " + a.equals(null));
System.out.println(a);
` },
      { name: 'Order of seats', code: java`
Seat a = new Seat('B', 7);
System.out.println(a.compareTo(new Seat('B', 12)) < 0);
System.out.println(a.compareTo(new Seat('A', 12)) > 0);
System.out.println(a.compareTo(new Seat('B', 7)));
` },
      { name: 'Book and cancel', code: java`
Cinema c = new Cinema();
System.out.println(c.book('B', 7) + " " + c.book('B', 7));
System.out.println(c.cancel('B', 7) + " " + c.cancel('B', 7));
System.out.println(c.book('B', 7) + " " + c.free(50));
` },
      { name: 'Sorted list', code: java`
Cinema c = new Cinema();
c.book('C', 1);
c.book('A', 10);
c.book('A', 9);
c.book('B', 3);
System.out.println(c.booked() + " " + c.free(20));
` },
      { name: 'The returned list is a copy', code: java`
Cinema c = new Cinema();
c.book('A', 1);
c.booked().clear();
System.out.println(c.booked() + " " + c.free(10));
` },
      allPrivate('Cinema'),
    ],
    hints: [
      { en: 'Finish `Seat` first. `hashCode` may be simple, but it must use only `row` and `number`: `31 * row + number`.', ar: 'أكمل `Seat` أولًا. قد تكون `hashCode` بسيطة لكن يجب أن تستخدم `row` و`number` فقط: `31 * row + number`.' },
      { en: '`add` and `remove` of a set return whether they changed anything. `book` and `cancel` need one line each.', ar: 'ترجع `add` و`remove` في المجموعة هل حدث تغيير. تحتاج `book` و`cancel` إلى سطر واحد لكل منهما.' },
      { en: 'For `booked`, copy the set into `new ArrayList<>(taken)` and call `Collections.sort`.', ar: 'في `booked` انسخ المجموعة إلى `new ArrayList<>(taken)` ثم استدعِ `Collections.sort`.' },
    ],
    note: { en: '`"" + row + number` starts with a text. `row + number` alone would add the character code and the number.', ar: 'تبدأ `"" + row + number` بنص. أما `row + number` وحدها فتجمع رمز الحرف مع العدد.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'Not that type',
    level: 'easy',
    task: 'The program should print the sum 12.',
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

    public static void main(String[] args) {
        ArrayList<int> list = new ArrayList<>();
        list.add(5);
        list.add(7);
        System.out.println(sum(list));
    }
}
` },
    line: 'ArrayList<int> list = new ArrayList<>();',
    fix: 'ArrayList<Integer> list = new ArrayList<>();',
    result: 'does not compile',
    why: { en: 'Only object types fit between `< >`. `Integer` is the wrapper class for `int`, and Java converts between them by itself.', ar: 'لا يوضع بين `< >` إلا أنواع الكائنات. الصنف `Integer` يغلّف `int`، وتحوّل Java بينهما تلقائيًا.' },
  },
  {
    id: 'b2',
    title: 'Every word counts once',
    level: 'easy',
    task: 'The word `tea` appears three times, so the program should print 3.',
    files: { 'Main.java': java`
import java.util.HashMap;

public class Main {
    public static void main(String[] args) {
        String[] orders = {"tea", "juice", "tea", "tea"};
        HashMap<String, Integer> counts = new HashMap<>();
        for (String o : orders) {
            int old = counts.getOrDefault(o, 0);
            counts.put(o, 1);
        }
        System.out.println(counts.get("tea"));
    }
}
` },
    line: 'counts.put(o, 1);',
    fix: 'counts.put(o, old + 1);',
    result: 'wrong output',
    why: { en: '`put` replaces the old value. The old count was read but never used.', ar: 'تستبدل `put` القيمة القديمة. قُرئ العدد القديم `old` لكنه لم يُستخدم.' },
  },
  {
    id: 'b3',
    title: 'One zero survives',
    level: 'medium',
    task: 'The program should delete every 0 and print `[4, 6]`.',
    files: { 'Main.java': java`
import java.util.ArrayList;
import java.util.Arrays;

public class Main {
    static void removeZeros(ArrayList<Integer> list) {
        for (int i = 0; i < list.size(); i++) {
            if (list.get(i) == 0) {
                list.remove(i);
            }
        }
    }

    public static void main(String[] args) {
        ArrayList<Integer> a =
                new ArrayList<>(Arrays.asList(4, 0, 0, 6));
        removeZeros(a);
        System.out.println(a);
    }
}
` },
    line: 'for (int i = 0; i < list.size(); i++) {',
    fix: 'for (int i = list.size() - 1; i >= 0; i--) {',
    result: 'wrong output',
    why: { en: 'After `remove(i)`, the next item moves to index `i`, but the loop goes on to `i + 1` and skips it. Walking backwards skips nothing.', ar: 'بعد `remove(i)` ينتقل العنصر التالي إلى المكان `i`، لكن الحلقة تذهب إلى `i + 1` فتتخطاه. المشي من الخلف لا يتخطى شيئًا.' },
  },
  {
    id: 'b4',
    title: 'Search that finds nothing',
    level: 'medium',
    task: 'The number 15 is in the array. The program should print `found`.',
    files: { 'Main.java': java`
import java.util.Arrays;

public class Main {
    static boolean has(int[] numbers, int wanted) {
        int[] copy = Arrays.copyOf(numbers, numbers.length);
        Arrays.sort(copy);
        return Arrays.binarySearch(numbers, wanted) >= 0;
    }

    public static void main(String[] args) {
        int[] numbers = {15, 42, 8, 23, 4};
        System.out.println(has(numbers, 15) ? "found" : "missing");
    }
}
` },
    line: 'return Arrays.binarySearch(numbers, wanted) >= 0;',
    fix: 'return Arrays.binarySearch(copy, wanted) >= 0;',
    result: 'wrong output',
    why: { en: 'Binary search works only on sorted data. The copy was sorted, but the search looks at the original array.', ar: 'يعمل البحث الثنائي مع البيانات المرتبة فقط. رُتبت النسخة `copy` لكن البحث ينظر إلى المصفوفة الأصلية `numbers`.' },
  },
  {
    id: 'b5',
    title: 'The same book twice',
    level: 'exam',
    task: 'Both objects describe the same book, so the set should have the size 1.',
    files: {
      'Book.java': java`
public class Book {
    private String isbn;

    public Book(String isbn) {
        this.isbn = isbn;
    }

    public boolean equals(Object o) {
        return o instanceof Book && ((Book) o).isbn.equals(isbn);
    }

    public int hashcode() {
        return isbn.hashCode();
    }
}
`,
      'Main.java': java`
import java.util.HashSet;

public class Main {
    public static void main(String[] args) {
        HashSet<Book> books = new HashSet<>();
        books.add(new Book("978-1"));
        books.add(new Book("978-1"));
        System.out.println(books.size());
    }
}
`,
    },
    line: 'public int hashcode() {',
    fix: 'public int hashCode() {',
    result: 'wrong output',
    why: { en: 'The method of `Object` is called `hashCode` with a capital C. The set never calls `hashcode`, so the two books land in different places. `@Override` would have shown the typo.', ar: 'اسم الدالة في `Object` هو `hashCode` بحرف C كبير. لا تستدعي المجموعة `hashcode` أبدًا، فيوضع الكتابان في مكانين مختلفين. كانت `@Override` ستكشف الخطأ.' },
  },
]
