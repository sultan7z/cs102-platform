import { java, type Guide } from '../types.ts'

export const guide: Guide = {
  title: 'Which collection should I use?',
  intro: {
    en: 'Go down the list and stop at the first question you answer with yes. It covers almost every task in this course.',
    ar: 'اقرأ القائمة من الأعلى وتوقف عند أول سؤال جوابه نعم. هذه القائمة تكفي لمعظم مسائل هذا المقرر.',
  },
  steps: [
    { ask: 'Do you look something up by a key, such as a name or an ID?', use: 'HashMap' },
    { ask: 'Must each item be there only once, and always sorted?', use: 'TreeSet' },
    { ask: 'Must each item be there only once, in any order?', use: 'HashSet' },
    { ask: 'Is the next item always the smallest or the most urgent?', use: 'PriorityQueue' },
    { ask: 'Do you add and remove mostly at the two ends?', use: 'LinkedList' },
    { ask: 'Is the number of items known and fixed?', use: 'Array' },
    { ask: 'None of these?', use: 'ArrayList' },
  ],
  cards: [
    {
      name: 'Array',
      facts: 'Your order, duplicates allowed, fixed size',
      code: java`
String[] words = {"kiwi", "fig", "kiwi", "apple"};
System.out.println(Arrays.toString(words));
`,
      say: {
        en: 'Simple and fast, and it can hold `int` and `double` directly. But the size never changes, and there is no `add` or `remove`.',
        ar: 'بسيطة وسريعة، وتخزن `int` و`double` مباشرة. لكن حجمها لا يتغير ولا توجد فيها `add` أو `remove`.',
      },
    },
    {
      name: 'ArrayList',
      facts: 'Your order, duplicates allowed',
      code: java`
String[] words = {"kiwi", "fig", "kiwi", "apple"};
ArrayList<String> list = new ArrayList<>();
for (String w : words) {
    list.add(w);
}
System.out.println(list);
`,
      say: {
        en: 'The normal choice. `get(i)` is fast. Inserting or removing at the front is slow, because all items behind must move.',
        ar: 'الخيار المعتاد. القراءة بـ `get(i)` سريعة. أما الإدخال أو الحذف في البداية فبطيء لأن كل العناصر بعده تتحرك.',
      },
    },
    {
      name: 'LinkedList',
      facts: 'Your order, duplicates allowed',
      code: java`
String[] words = {"kiwi", "fig", "kiwi", "apple"};
LinkedList<String> list = new LinkedList<>();
for (String w : words) {
    list.addLast(w);
}
System.out.println(list);
`,
      say: {
        en: 'Fast at both ends and at the place of a `ListIterator`. `get(i)` is slow, because it walks through the list. Also used as a waiting line with `offer` and `poll`.',
        ar: 'سريعة عند الطرفين وعند مكان `ListIterator`. لكن `get(i)` بطيئة لأنها تمشي عبر القائمة. وتُستخدم أيضًا كطابور انتظار مع `offer` و`poll`.',
      },
    },
    {
      name: 'HashSet',
      facts: 'No useful order, no duplicates',
      code: java`
String[] words = {"kiwi", "fig", "kiwi", "apple"};
HashSet<String> set = new HashSet<>();
for (String w : words) {
    set.add(w);
}
System.out.println(set);
`,
      say: {
        en: 'The fastest way to ask "is it there?" with `contains`. `add` returns `false` for a duplicate. Your own classes need `equals` and `hashCode`.',
        ar: 'أسرع طريقة لسؤال "هل هو موجود؟" باستخدام `contains`. وترجع `add` القيمة `false` مع التكرار. وتحتاج أصنافك إلى `equals` و`hashCode`.',
      },
    },
    {
      name: 'TreeSet',
      facts: 'Always sorted, no duplicates',
      code: java`
String[] words = {"kiwi", "fig", "kiwi", "apple"};
TreeSet<String> set = new TreeSet<>();
for (String w : words) {
    set.add(w);
}
System.out.println(set);
`,
      say: {
        en: 'A little slower than a `HashSet`, but sorted at every moment. It also answers `first()`, `higher(x)` and `lower(x)`. Your own classes need `Comparable` or a `Comparator`.',
        ar: 'أبطأ قليلًا من `HashSet` لكنها مرتبة دائمًا. وتجيب أيضًا عن `first()` و`higher(x)` و`lower(x)`. وتحتاج أصنافك إلى `Comparable` أو `Comparator`.',
      },
    },
    {
      name: 'HashMap',
      facts: 'Key and value, each key only once',
      code: java`
String[] words = {"kiwi", "fig", "kiwi", "apple"};
HashMap<String, Integer> map = new HashMap<>();
for (String w : words) {
    map.put(w, map.getOrDefault(w, 0) + 1);
}
System.out.println(map);
`,
      say: {
        en: 'Finds a value by its key at once. Good for counting and for "ID to student". It has no useful order. For sorted keys, put `keySet()` into a `TreeSet`.',
        ar: 'تجد القيمة بمفتاحها فورًا. مناسبة للعد ولربط الرقم بالطالب. ليس لها ترتيب مفيد. وللحصول على مفاتيح مرتبة ضع `keySet()` في `TreeSet`.',
      },
    },
    {
      name: 'PriorityQueue',
      facts: 'Smallest item comes out first, duplicates allowed',
      code: java`
String[] words = {"kiwi", "fig", "kiwi", "apple"};
PriorityQueue<String> queue = new PriorityQueue<>();
for (String w : words) {
    queue.offer(w);
}
while (!queue.isEmpty()) {
    System.out.print(queue.poll() + " ");
}
`,
      say: {
        en: 'Only `poll()` gives the right order. Printing the queue or looping over it does not. A `Comparator` decides what comes first.',
        ar: 'لا تعطي الترتيب الصحيح إلا `poll()`. أما طباعة الطابور أو المرور عليه فلا. ويحدد `Comparator` ما يخرج أولًا.',
      },
    },
  ],
  quiz: [
    {
      id: 'g1',
      prompt: 'A phone book holds thousands of people. The user types a name and wants the number at once.',
      options: ['ArrayList', 'HashMap', 'TreeSet', 'PriorityQueue'],
      answer: 1,
      why: { en: 'The name is the key and the number is the value. A list would have to check person after person.', ar: 'الاسم هو المفتاح والرقم هو القيمة. أما القائمة فستفحص شخصًا بعد شخص.' },
    },
    {
      id: 'g2',
      prompt: 'A playlist keeps songs in the order the user added them. A song may appear twice, and the user can jump to song number 7.',
      options: ['HashSet', 'LinkedList', 'ArrayList', 'HashMap'],
      answer: 2,
      why: { en: 'Order, duplicates and quick access by position: that is `ArrayList`. A `LinkedList` must walk to position 7.', ar: 'ترتيب وتكرار ووصول سريع بالمكان: هذه `ArrayList`. أما `LinkedList` فتمشي حتى المكان 7.' },
    },
    {
      id: 'g3',
      prompt: 'In an emergency room, the next patient is always the one with the most serious condition, no matter who came first.',
      options: ['PriorityQueue', 'LinkedList', 'HashSet', 'ArrayList'],
      answer: 0,
      why: { en: 'A `PriorityQueue` with a `Comparator` for the condition gives the most urgent patient with every `poll()`.', ar: 'تعطي `PriorityQueue` مع `Comparator` للحالة المريض الأكثر حاجة مع كل `poll()`.' },
    },
    {
      id: 'g4',
      prompt: 'A parking garage only wants to know if a car plate was here before. It asks this very often, and the order does not matter.',
      options: ['TreeSet', 'ArrayList', 'PriorityQueue', 'HashSet'],
      answer: 3,
      why: { en: '`contains` of a `HashSet` is the fastest. A `TreeSet` also works, but it sorts for nothing.', ar: 'الدالة `contains` في `HashSet` هي الأسرع. وتعمل `TreeSet` أيضًا لكنها ترتب بلا فائدة.' },
    },
    {
      id: 'g5',
      prompt: 'You store the different scores of a game. At any moment you print them in order, and you ask for the next score above 80.',
      options: ['HashSet', 'TreeSet', 'HashMap', 'LinkedList'],
      answer: 1,
      why: { en: 'A `TreeSet` is always sorted, drops duplicates and has `higher(80)`.', ar: 'تبقى `TreeSet` مرتبة دائمًا وتحذف التكرار وفيها `higher(80)`.' },
    },
    {
      id: 'g6',
      prompt: 'A printer handles documents in the order they arrive. New ones join at the end, and the next one is taken from the front.',
      options: ['Array', 'PriorityQueue', 'LinkedList', 'TreeSet'],
      answer: 2,
      why: { en: 'This is a normal waiting line: `offer` at the end and `poll` at the front. A `PriorityQueue` would let small items jump the line.', ar: 'هذا طابور عادي: `offer` في النهاية و`poll` من البداية. أما `PriorityQueue` فتجعل العناصر الأصغر تتخطى الدور.' },
    },
    {
      id: 'g7',
      prompt: 'You need the average temperature of each of the 12 months, as double values, and you read them by month number.',
      options: ['Array', 'HashSet', 'LinkedList', 'PriorityQueue'],
      answer: 0,
      why: { en: 'Twelve months never change, and the month number is the index. A simple `double[12]` is enough.', ar: 'عدد الأشهر ثابت، ورقم الشهر هو المكان. تكفي مصفوفة بسيطة `double[12]`.' },
    },
    {
      id: 'g8',
      prompt: 'You walk once through 100,000 lines of text with a ListIterator and insert new lines in many places on the way.',
      options: ['ArrayList', 'HashMap', 'Array', 'LinkedList'],
      answer: 3,
      why: { en: 'With a `ListIterator`, a `LinkedList` only changes the links next to it. An `ArrayList` moves all the lines behind for each insert.', ar: 'مع `ListIterator` تغيّر `LinkedList` الروابط المجاورة فقط. أما `ArrayList` فتحرك كل الأسطر التالية مع كل إدخال.' },
    },
    {
      id: 'g9',
      prompt: 'You want to know how often each word appears in a text.',
      options: ['HashSet', 'TreeSet', 'HashMap', 'ArrayList'],
      answer: 2,
      why: { en: 'Each word is a key and its count is the value. A set knows only that the word is there, not how often.', ar: 'كل كلمة مفتاح وعددها هو القيمة في `HashMap`. أما `HashSet` فتعرف أن الكلمة موجودة فقط وليس كم مرة.' },
    },
    {
      id: 'g10',
      prompt: 'This program should add up all three grades, but it prints 165. Which collection fixes it?',
      code: java`
HashSet<Integer> grades = new HashSet<>();
grades.add(90);
grades.add(75);
grades.add(90);
int sum = 0;
for (int g : grades) {
    sum += g;
}
System.out.println(sum);
`,
      options: ['TreeSet', 'ArrayList', 'HashMap', 'No other one helps'],
      answer: 1,
      why: { en: 'The second 90 is a duplicate, and a set drops it. An `ArrayList` keeps every grade. A `TreeSet` is a set too.', ar: 'الـ 90 الثانية مكررة فتحذفها `HashSet`. وتحتفظ `ArrayList` بكل الدرجات. و`TreeSet` لا تقبل التكرار أيضًا.' },
    },
  ],
}
