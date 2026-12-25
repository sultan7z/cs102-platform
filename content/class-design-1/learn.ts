import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'A class is a plan. An object is one thing built from that plan. Fields store what the object knows, methods say what it can do, and a constructor sets it up when it is created.',
    ar: 'الصنف (class) هو المخطط. والكائن (object) شيء واحد مبني من هذا المخطط. الحقول (fields) تخزّن ما يعرفه الكائن، والدوال (methods) تحدد ما يستطيع فعله، والمُنشئ (constructor) يجهّزه عند إنشائه.',
  },
  sections: [
    {
      title: 'Fields belong to each object',
      body: {
        en: 'Every `new` creates a separate object with its own fields. Changing one object does not change another. Fields start with default values: 0, `false` or `null`.',
        ar: 'كل `new` تنشئ كائنًا مستقلًا له حقوله الخاصة. تغيير كائن لا يغيّر الآخر. تبدأ الحقول بقيم ابتدائية: 0 أو `false` أو `null`.',
      },
      code: java`
class Lamp {
    boolean on;
    int brightness;
}

public class Main {
    public static void main(String[] args) {
        Lamp desk = new Lamp();
        Lamp bed = new Lamp();
        desk.on = true;
        System.out.println(desk.on + " " + bed.on);
        System.out.println(bed.brightness);
    }
}
`,
    },
    {
      title: 'Constructors set the first state',
      body: {
        en: 'A constructor has the same name as the class and no return type. It runs once, during `new`. You can write several constructors with different parameters. This is called overloading.',
        ar: 'المُنشئ اسمه مثل اسم الصنف وليس له نوع إرجاع. يعمل مرة واحدة أثناء `new`. ويمكنك كتابة أكثر من مُنشئ بمعاملات مختلفة، وهذا يسمى overloading.',
      },
      code: java`
class Ticket {
    String movie;
    int price;

    Ticket(String m) {
        movie = m;
        price = 45;
    }

    Ticket(String m, int p) {
        movie = m;
        price = p;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Ticket("Cars").price);
        System.out.println(new Ticket("Cars", 30).price);
    }
}
`,
    },
    {
      title: 'The default constructor disappears',
      body: {
        en: 'If you write no constructor, Java adds an empty one with no parameters. As soon as you write any constructor, Java stops adding it, and `new Ticket()` no longer compiles unless you write that one too.',
        ar: 'إذا لم تكتب أي مُنشئ، تضيف Java مُنشئًا فارغًا بلا معاملات. وبمجرد أن تكتب مُنشئًا واحدًا تتوقف Java عن إضافته، فلا تعمل `new Ticket()` إلا إذا كتبته بنفسك.',
      },
    },
    {
      title: 'Variables hold references',
      body: {
        en: 'An object variable does not contain the object. It contains a reference to it. `b = a` gives you two names for one object. A variable with `null` refers to nothing, so calling a method on it crashes.',
        ar: 'متغير الكائن لا يحتوي الكائن نفسه بل مرجعًا إليه. العبارة `b = a` تعطيك اسمين لكائن واحد. والمتغير الذي قيمته `null` لا يشير إلى شيء، فاستدعاء دالة عليه يوقف البرنامج.',
      },
      code: java`
class Counter {
    int value;

    void add() {
        value++;
    }
}

public class Main {
    public static void main(String[] args) {
        Counter a = new Counter();
        Counter b = a;
        a.add();
        b.add();
        System.out.println(a.value);
    }
}
`,
    },
  ],
  example: {
    title: 'A bank account that protects its rules',
    files: {
      'Account.java': java`
public class Account {
    String owner;
    double balance;

    Account(String name) {
        owner = name;
    }

    Account(String name, double first) {
        owner = name;
        balance = first;
    }

    void deposit(double amount) {
        if (amount > 0) {
            balance += amount;
        }
    }

    boolean withdraw(double amount) {
        if (amount > balance) {
            return false;
        }
        balance -= amount;
        return true;
    }

    String describe() {
        return owner + ": " + balance;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        Account a = new Account("Huda");
        Account b = new Account("Fahad", 200);
        a.deposit(50);
        a.deposit(-10);
        System.out.println(b.withdraw(300));
        System.out.println(b.withdraw(80));
        System.out.println(a.describe());
        System.out.println(b.describe());
    }
}
`,
    },
    notes: {
      en: 'The first constructor leaves `balance` at its default 0.0. The methods check the rules: a negative deposit is ignored, and a withdrawal that is too big returns `false` and changes nothing.',
      ar: 'يترك المُنشئ الأول `balance` بقيمتها الابتدائية 0.0. والدوال تفحص القواعد: الإيداع السالب يُهمل، والسحب الأكبر من الرصيد يرجع `false` ولا يغيّر شيئًا.',
    },
  },
  mistakes: [
    {
      wrong: java`
class Dog {
    String name;

    void Dog(String n) {
        name = n;
    }
}

public class Main {
    public static void main(String[] args) {
        Dog d = new Dog("Max");
        System.out.println(d.name);
    }
}
`,
      right: java`
class Dog {
    String name;

    Dog(String n) {
        name = n;
    }
}

public class Main {
    public static void main(String[] args) {
        Dog d = new Dog("Max");
        System.out.println(d.name);
    }
}
`,
      result: 'does not compile',
      why: {
        en: 'With `void` in front, `Dog` is a normal method, not a constructor. The class then has only the default constructor, so `new Dog("Max")` matches nothing.',
        ar: 'مع كتابة `void` يصبح `Dog` دالة عادية لا مُنشئًا. فيبقى في الصنف المُنشئ الافتراضي فقط، ولا يوجد ما يطابق `new Dog("Max")`.',
      },
    },
    {
      wrong: java`
class Box {
    int size;

    Box(int s) {
        int size = s;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Box(5).size);
    }
}
`,
      right: java`
class Box {
    int size;

    Box(int s) {
        size = s;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Box(5).size);
    }
}
`,
      result: 'wrong output',
      why: {
        en: 'Writing `int size` again creates a new local variable that hides the field. The local one disappears when the constructor ends, and the field stays 0.',
        ar: 'كتابة `int size` مرة أخرى تنشئ متغيرًا محليًا جديدًا يُخفي الحقل. يختفي المتغير المحلي عند انتهاء المُنشئ ويبقى الحقل 0.',
      },
    },
    {
      wrong: java`
class Student {
    String name;
}

public class Main {
    public static void main(String[] args) {
        Student[] group = new Student[2];
        group[0].name = "Lama";
        System.out.println(group[0].name);
    }
}
`,
      right: java`
class Student {
    String name;
}

public class Main {
    public static void main(String[] args) {
        Student[] group = new Student[2];
        group[0] = new Student();
        group[0].name = "Lama";
        System.out.println(group[0].name);
    }
}
`,
      result: 'crashes',
      why: {
        en: '`new Student[2]` creates 2 empty slots, not 2 students. Each slot is `null` until you put an object in it.',
        ar: 'تنشئ `new Student[2]` مكانين فارغين لا طالبين. كل مكان قيمته `null` حتى تضع فيه كائنًا.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
class Pen {
    int ink = 10;

    void write() {
        ink -= 3;
    }
}

public class Main {
    public static void main(String[] args) {
        Pen p = new Pen();
        Pen q = new Pen();
        p.write();
        p.write();
        q.write();
        System.out.println(p.ink + " " + q.ink);
    }
}
`,
      options: ['1 1', '4 7', '4 10', '7 7'],
      answer: 1,
      proof: 'output',
      why: {
        en: 'Each pen has its own `ink`. `p` wrote twice: 10 - 6 = 4. `q` wrote once: 10 - 3 = 7.',
        ar: 'لكل قلم `ink` خاص به. كتب `p` مرتين: 10 - 6 = 4. وكتب `q` مرة واحدة: 10 - 3 = 7.',
      },
    },
    {
      id: 'c2',
      prompt: 'Why does this fail to compile?',
      code: java`
class Car {
    String plate;

    Car(String p) {
        plate = p;
    }
}

public class Main {
    public static void main(String[] args) {
        Car c = new Car();
    }
}
`,
      options: ['plate has no value', 'Car needs a return type on its constructor', 'There is no constructor without parameters', 'Car must be public'],
      answer: 2,
      proof: 'does not compile',
      why: {
        en: 'Writing `Car(String p)` removed the free default constructor. Either pass a plate or add a `Car()` constructor.',
        ar: 'كتابة `Car(String p)` ألغت المُنشئ الافتراضي. إما أن تمرر رقم اللوحة أو تضيف المُنشئ `Car()`.',
      },
    },
    {
      id: 'c3',
      prompt: 'Which statement about constructors is true?',
      options: ['A constructor has return type void', 'A constructor runs each time you call a method', 'A class can have several constructors with different parameters', 'Every class must contain a written constructor'],
      answer: 2,
      why: {
        en: 'Constructors can be overloaded as long as their parameter lists differ. They have no return type, run once per `new`, and are optional.',
        ar: 'يمكن كتابة أكثر من مُنشئ إذا اختلفت قائمة المعاملات. وليس للمُنشئ نوع إرجاع، ويعمل مرة مع كل `new`، وكتابته اختيارية.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
class Point {
    int x;
    int y;

    Point(int a, int b) {
        x = a;
        y = b;
    }
}

public class Main {
    static void move(Point p) {
        p.x = 100;
        p = new Point(5, 5);
        p.y = 200;
    }

    public static void main(String[] args) {
        Point p = new Point(1, 2);
        move(p);
        System.out.println(p.x + " " + p.y);
    }
}
`,
    options: ['1 2', '100 2', '5 200', '100 200'],
    answer: 1,
    proof: 'output',
    why: {
      en: 'The method gets a copy of the reference. `p.x = 100` reaches the real object. After `p = new Point(5, 5)` the method works on a different object, so `y` stays 2.',
      ar: 'تأخذ الدالة نسخة من المرجع. تصل `p.x = 100` إلى الكائن الحقيقي. وبعد `p = new Point(5, 5)` تعمل الدالة على كائن آخر، لذلك تبقى `y` بقيمة 2.',
    },
  },
  {
    id: 'q2',
    prompt: 'What does this print?',
    code: java`
class Item {
    String name;
    int count;
    boolean sold;
}

public class Main {
    public static void main(String[] args) {
        Item i = new Item();
        System.out.println(i.name + i.count + i.sold);
    }
}
`,
    options: ['0false', 'null0false', 'null00', 'It does not compile'],
    answer: 1,
    proof: 'output',
    why: {
      en: 'Fields get default values: `null`, 0 and `false`. Joining `null` to a string shows the word null.',
      ar: 'تحصل الحقول على قيم ابتدائية: `null` و0 و`false`. وعند ضم `null` إلى نص تظهر الكلمة null.',
    },
  },
  {
    id: 'q3',
    prompt: 'What is wrong here?',
    code: java`
public class Main {
    public static void main(String[] args) {
        int total;
        for (int i = 0; i < 3; i++) {
            total += i;
        }
        System.out.println(total);
    }
}
`,
    options: ['Nothing, it prints 3', 'total was never given a first value', 'i cannot be used in the loop', 'It crashes when it runs'],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: 'Only fields and array elements get default values. A local variable must be given a value before you read it, and `+=` reads it.',
      ar: 'تحصل الحقول وعناصر المصفوفات فقط على قيم ابتدائية. أما المتغير المحلي فيجب أن تعطيه قيمة قبل قراءته، و`+=` تقرؤه.',
    },
  },
  {
    id: 'q4',
    prompt: 'Which pair of constructors can exist together in one class?',
    options: ['Room(int w, int h) and Room(int a, int b)', 'Room(int w) and Room(String name)', 'Room(int w) and Room(int h)', 'Room() and Room()'],
    answer: 1,
    why: {
      en: 'Java tells constructors apart by the number, types and order of the parameters. Parameter names do not count, so only `Room(int)` and `Room(String)` differ.',
      ar: 'تميّز Java بين المُنشئات بعدد المعاملات وأنواعها وترتيبها. الأسماء لا تهم، لذلك يختلف فقط `Room(int)` و`Room(String)`.',
    },
  },
  {
    id: 'q5',
    prompt: 'What does this print?',
    code: java`
class Song {
    int plays;

    Song play() {
        plays++;
        return new Song();
    }
}

public class Main {
    public static void main(String[] args) {
        Song s = new Song();
        Song t = s.play();
        t.play();
        s.play();
        System.out.println(s.plays + " " + t.plays);
    }
}
`,
    options: ['3 3', '2 1', '1 1', '2 0'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`play` returns a different, new song. `s` is played twice and `t` once.',
      ar: 'ترجع `play` كائنًا جديدًا مختلفًا. شُغّلت `s` مرتين و`t` مرة واحدة.',
    },
  },
  {
    id: 'q6',
    prompt: 'What happens when this runs?',
    code: java`
class Player {
    String name;

    int nameLength() {
        return name.length();
    }
}

public class Main {
    public static void main(String[] args) {
        Player p = new Player();
        System.out.println(p.nameLength());
    }
}
`,
    options: ['It prints 0', 'It prints 4', 'NullPointerException', 'It does not compile'],
    answer: 2,
    proof: 'crashes',
    why: {
      en: '`p` is a real object, but its `name` field is still `null`. Calling `length()` on `null` crashes.',
      ar: 'المتغير `p` كائن حقيقي، لكن حقل `name` ما زال `null`. واستدعاء `length()` على `null` يوقف البرنامج.',
    },
  },
  {
    id: 'q7',
    prompt: 'In a class diagram, what does the line "+ area(): double" describe?',
    options: ['A private field named area', 'A public method that returns a double', 'A constructor with a double parameter', 'A public field of type double'],
    answer: 1,
    why: {
      en: '`+` means public and `-` means private. Parentheses show a method, and the type after the colon is its return type.',
      ar: 'تعني `+` عام (public) وتعني `-` خاص (private). الأقواس تدل على دالة، والنوع بعد النقطتين هو نوع الإرجاع.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'Two constructors',
    level: 'easy',
    files: {
      'Main.java': java`
class Cup {
    String drink = "water";
    int ml;

    Cup() {
        ml = 200;
        System.out.println("small " + drink);
    }

    Cup(String d, int size) {
        System.out.println("was " + drink);
        drink = d;
        ml = size;
    }
}

public class Main {
    public static void main(String[] args) {
        Cup a = new Cup();
        Cup b = new Cup("tea", 350);
        System.out.println(a.drink + " " + b.drink);
        System.out.println(a.ml + b.ml);
    }
}
`,
    },
    steps: [
      { line: 'Cup a = new Cup();', say: { en: 'No arguments, so Java picks the constructor without parameters.', ar: 'لا توجد قيم، لذلك تختار Java المُنشئ بلا معاملات: `Cup()`.' } },
      { line: 'String drink = "water";', say: { en: 'Field values written in the class are set before the constructor body runs.', ar: 'القيم المكتوبة مع الحقول مثل `drink` تُعيّن قبل تنفيذ جسم المُنشئ.' } },
      { line: 'println("small " + drink)', say: { en: '`drink` is already "water".', ar: 'قيمة `drink` أصبحت "water" مسبقًا.' } },
      { line: 'Cup b = new Cup("tea", 350);', say: { en: 'A String and an int match the second constructor.', ar: 'نص وعدد صحيح يطابقان المُنشئ الثاني `Cup(String, int)`.' } },
      { line: 'println("was " + drink)', say: { en: 'The new object also starts with "water". The parameter has not been stored yet.', ar: 'الكائن الجديد يبدأ أيضًا مع "water". ولم تُخزَّن قيمة `d` بعد.' } },
      { line: 'drink = d;', say: { en: 'Now this cup holds "tea". Cup `a` is not affected.', ar: 'الآن أصبح في هذا الكوب "tea". ولا يتأثر الكوب `a`.' } },
      { line: 'a.drink + " " + b.drink', say: { en: 'Each object shows its own field.', ar: 'كل كائن يعرض حقله الخاص `drink`.' } },
      { line: 'println(a.ml + b.ml)', say: { en: 'Two `int` values with no string between them: 200 + 350 = 550.', ar: 'قيمتان من نوع `int` بلا نص بينهما: 200 + 350 = 550.' } },
    ],
  },
  {
    id: 't2',
    title: 'One object, two names',
    level: 'medium',
    files: {
      'Main.java': java`
class Wallet {
    int cash;

    Wallet(int c) {
        cash = c;
    }

    void pay(Wallet other, int amount) {
        cash -= amount;
        other.cash += amount;
    }
}

public class Main {
    public static void main(String[] args) {
        Wallet a = new Wallet(100);
        Wallet b = new Wallet(20);
        Wallet c = a;
        c.pay(b, 30);
        System.out.println(a.cash + " " + b.cash);
        a = b;
        a.pay(c, 10);
        System.out.println(b.cash + " " + c.cash);
        c.pay(c, 5);
        System.out.println(c.cash);
    }
}
`,
    },
    steps: [
      { line: 'Wallet c = a;', say: { en: 'There are only two wallets. `a` and `c` are two names for the first one.', ar: 'توجد محفظتان فقط. و`a` و`c` اسمان للمحفظة الأولى.' } },
      { line: 'cash -= amount;', say: { en: '`c.pay(b, 30)`: the wallet with 100 goes down to 70.', ar: 'مع `c.pay(b, 30)`: تنزل المحفظة التي فيها 100 إلى 70.' } },
      { line: 'other.cash += amount;', say: { en: '`other` is `b`, so it goes from 20 to 50.', ar: 'المتغير `other` هو `b`، فترتفع من 20 إلى 50.' } },
      { line: 'a.cash + " " + b.cash', say: { en: '`a` is the same wallet as `c`, so it shows 70.', ar: 'المتغير `a` هو نفس محفظة `c`، لذلك يعرض 70.' } },
      { line: 'a = b;', say: { en: 'Now `a` names the second wallet. Only `c` still names the first.', ar: 'الآن `a` اسم للمحفظة الثانية. وبقي `c` وحده اسمًا للأولى.' } },
      { line: 'other.cash += amount;', say: { en: '`a.pay(c, 10)`: the second wallet drops to 40 and the first rises to 80.', ar: 'مع `a.pay(c, 10)`: تنزل المحفظة الثانية إلى 40 وترتفع الأولى إلى 80.' } },
      { line: 'b.cash + " " + c.cash', say: { en: '`b` is the second wallet, `c` is the first.', ar: 'المتغير `b` هو المحفظة الثانية و`c` هو الأولى.' } },
      { line: 'c.pay(c, 5);', say: { en: '`cash` and `other.cash` are the same field here: minus 5, then plus 5.', ar: 'هنا `cash` و`other.cash` هما الحقل نفسه: ينقص 5 ثم يزيد 5.' } },
      { line: 'println(c.cash)', say: { en: 'Nothing changed: 80.', ar: 'لم يتغير شيء: قيمة `c.cash` هي 80.' } },
    ],
  },
  {
    id: 't3',
    title: 'Objects inside an array',
    level: 'medium',
    files: {
      'Main.java': java`
class Task {
    String name;
    int minutes;

    Task(String n, int m) {
        name = n;
        minutes = m;
    }

    boolean isLongerThan(Task other) {
        return minutes > other.minutes;
    }
}

public class Main {
    public static void main(String[] args) {
        Task[] day = new Task[4];
        day[0] = new Task("read", 30);
        day[1] = new Task("code", 90);
        day[3] = new Task("rest", 45);
        Task longest = day[0];
        for (Task t : day) {
            if (t != null && t.isLongerThan(longest)) {
                longest = t;
                System.out.println("now " + t.name);
            }
        }
        longest.minutes = 10;
        System.out.println(day[1].minutes);
        System.out.println(day[2]);
    }
}
`,
    },
    steps: [
      { line: 'Task[] day = new Task[4];', say: { en: 'Four slots, all `null`. No task exists yet.', ar: 'أربعة أماكن كلها `null`. لا توجد أي مهمة بعد.' } },
      { line: 'day[3] = new Task("rest", 45);', say: { en: 'Slots 0, 1 and 3 are filled. Slot 2 stays `null`.', ar: 'امتلأت الأماكن 0 و1 و3. وبقي المكان 2 بقيمة `null`.' } },
      { line: 'Task longest = day[0];', say: { en: '`longest` refers to the "read" task with 30 minutes.', ar: 'يشير `longest` إلى مهمة "read" ومدتها 30 دقيقة.' } },
      { line: 'return minutes > other.minutes;', say: { en: 'The first task is compared with itself. 30 > 30 is false.', ar: 'تُقارن المهمة الأولى بنفسها. الشرط 30 > 30 خطأ، أي `false`.' } },
      { line: 'longest = t;', say: { en: '90 > 30, so `longest` moves to "code".', ar: 'لأن 90 > 30 ينتقل `longest` إلى "code".' } },
      { line: 'println("now " + t.name)', say: { en: 'This is the only time it changes. `null` is skipped safely, because `&&` stops at the first false. And 45 > 90 is false.', ar: 'هذا هو التغيير الوحيد. يُتخطى `null` بأمان لأن `&&` تتوقف عند أول `false`. والشرط 45 > 90 خطأ.' } },
      { line: 'longest.minutes = 10;', say: { en: '`longest` and `day[1]` are the same object.', ar: 'المتغيران `longest` و`day[1]` هما الكائن نفسه.' } },
      { line: 'println(day[1].minutes)', say: { en: 'So the change is visible here: 10.', ar: 'لذلك يظهر التغيير في `day[1].minutes`: القيمة 10.' } },
      { line: 'println(day[2])', say: { en: 'Printing a `null` variable is safe. Only calling something on it crashes.', ar: 'طباعة متغير قيمته `null` آمنة. الذي يوقف البرنامج هو استدعاء شيء عليه.' } },
    ],
  },
  {
    id: 't4',
    title: 'Local variable or field?',
    level: 'exam',
    files: {
      'Main.java': java`
class Score {
    int points = 5;
    int best;

    Score(int points) {
        points = points + 1;
        best = points;
    }

    void play(int gain) {
        int best = points + gain;
        points = best * 2;
    }

    void show() {
        System.out.println(points + " " + best);
    }
}

public class Main {
    public static void main(String[] args) {
        Score s = new Score(10);
        s.show();
        s.play(3);
        s.show();
        s.play(0);
        s.show();
    }
}
`,
    },
    steps: [
      { line: 'int points = 5;', say: { en: 'The field `points` starts at 5, before the constructor body.', ar: 'يبدأ الحقل `points` بقيمة 5 قبل جسم المُنشئ.' } },
      { line: 'points = points + 1;', say: { en: 'Inside the constructor, `points` means the parameter. The parameter becomes 11. The field is still 5.', ar: 'داخل المُنشئ تعني `points` المعامل. يصبح المعامل 11 ويبقى الحقل 5.' } },
      { line: 'best = points;', say: { en: 'No local variable is named `best` here, so this is the field. It becomes 11.', ar: 'لا يوجد هنا متغير محلي اسمه `best`، لذلك هذا هو الحقل ويصبح 11.' } },
      { line: 'println(points + " " + best)', say: { en: 'In `show` there are no parameters, so both names mean the fields: 5 and 11.', ar: 'لا توجد معاملات في `show`، لذلك يعني الاسمان الحقلين: 5 و11.' } },
      { line: 'int best = points + gain;', say: { en: '`int best` declares a new local variable: 5 + 3 = 8. The field `best` is hidden.', ar: 'تعرّف `int best` متغيرًا محليًا جديدًا: 5 + 3 = 8. والحقل `best` مخفي.' } },
      { line: 'points = best * 2;', say: { en: '`play` has no parameter called `points`, so this changes the field: 16.', ar: 'ليس في `play` معامل اسمه `points`، لذلك يتغير الحقل: 16.' } },
      { line: 'println(points + " " + best)', say: { en: 'The field `best` never changed.', ar: 'لم يتغير الحقل `best` أبدًا.' } },
      { line: 'points = best * 2;', say: { en: 'Local `best` is 16 + 0 = 16, so the field becomes 32.', ar: 'قيمة `best` المحلية 16 + 0 = 16، لذلك يصبح الحقل 32.' } },
      { line: 'println(points + " " + best)', say: { en: '32, and the field `best` is still 11.', ar: 'القيمة 32، وما زال الحقل `best` بقيمة 11.' } },
    ],
  },
  {
    id: 't5',
    title: 'Objects that hold objects',
    level: 'exam',
    files: {
      'Main.java': java`
class Engine {
    int power;

    Engine(int p) {
        power = p;
        System.out.println("engine " + p);
    }
}

class Car {
    Engine engine = new Engine(100);
    String name;

    Car(String n) {
        name = n;
        System.out.println("car " + n);
    }

    Car(String n, Engine e) {
        name = n;
        engine = e;
        System.out.println("custom " + n);
    }
}

public class Main {
    public static void main(String[] args) {
        Car a = new Car("A");
        Car b = new Car("B", a.engine);
        b.engine.power += 50;
        System.out.println(a.engine.power);
        System.out.println(a.engine == b.engine);
    }
}
`,
    },
    steps: [
      { line: 'Car a = new Car("A");', say: { en: 'Before the constructor body, Java sets the fields of the new car.', ar: 'قبل جسم المُنشئ تجهّز Java حقول السيارة الجديدة `Car`.' } },
      { line: 'Engine engine = new Engine(100);', say: { en: 'The field needs an `Engine`, so that object is created first.', ar: 'الحقل يحتاج إلى `Engine`، لذلك يُنشأ ذلك الكائن أولًا.' } },
      { line: 'println("engine " + p)', say: { en: 'The engine constructor prints before the car constructor.', ar: 'يطبع مُنشئ `Engine` قبل مُنشئ `Car`.' } },
      { line: 'println("car " + n)', say: { en: 'Now the body of the car constructor runs.', ar: 'الآن يعمل جسم مُنشئ `Car`.' } },
      { line: 'Car b = new Car("B", a.engine);', say: { en: 'The second constructor is chosen. Field values are still set first.', ar: 'يُختار المُنشئ الثاني لـ `Car`. وما زالت قيم الحقول تُعيّن أولًا.' } },
      { line: 'println("engine " + p)', say: { en: 'So another engine is created, even though it will be replaced.', ar: 'لذلك يُنشأ `Engine` آخر مع أنه سيُستبدل.' } },
      { line: 'engine = e;', say: { en: 'Car B drops its own engine and refers to the engine of car A.', ar: 'تترك السيارة B محركها `engine` وتشير إلى محرك السيارة A.' } },
      { line: 'println("custom " + n)', say: { en: 'The body of the second constructor finishes.', ar: 'ينتهي جسم المُنشئ الثاني `Car(String, Engine)`.' } },
      { line: 'b.engine.power += 50;', say: { en: 'There is one shared engine: 100 + 50 = 150.', ar: 'هناك محرك واحد مشترك: 100 + 50 = 150 في `power`.' } },
      { line: 'println(a.engine.power)', say: { en: 'Car A sees the change.', ar: 'ترى السيارة A التغيير في `power`.' } },
      { line: 'a.engine == b.engine', say: { en: 'Both fields refer to the same object.', ar: 'الحقلان `engine` يشيران إلى الكائن نفسه.' } },
    ],
  },
]
