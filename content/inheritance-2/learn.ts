import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'A variable of a superclass type can point to any subclass object. That lets one array, one parameter or one loop work with a whole family of classes.',
    ar: 'يستطيع متغير من نوع الأب (superclass) أن يشير إلى كائن من أي صنف ابن. بهذا تتعامل مصفوفة واحدة أو معامل واحد أو حلقة واحدة مع عائلة كاملة من الأصناف.',
  },
  sections: [
    {
      title: 'A superclass variable can hold a subclass object',
      body: {
        en: '`Shape s = new Circle();` compiles, because every circle is a shape. The variable has the type `Shape`, but the object is a `Circle` and stays one. The other way, `Circle c = new Shape();`, does not compile.',
        ar: 'تُترجم `Shape s = new Circle();` لأن كل دائرة شكل. نوع المتغير هو `Shape` لكن الكائن `Circle` ويبقى كذلك. أما العكس `Circle c = new Shape();` فلا يُترجم.',
      },
      code: java`
class Shape {
    String name() {
        return "shape";
    }
}

class Circle extends Shape {
    @Override
    String name() {
        return "circle";
    }
}

public class Main {
    public static void main(String[] args) {
        Shape s = new Circle();
        System.out.println(s.name());
    }
}
`,
    },
    {
      title: 'Two questions, two answers',
      body: {
        en: 'What may I call? The compiler looks at the type of the variable. Which version runs? Java looks at the real object. So `s.name()` runs the version of `Circle`, while `s.radius()` is refused if `Shape` has no `radius`.',
        ar: 'ما الذي يمكنني استدعاؤه؟ ينظر المترجم إلى نوع المتغير. وأي نسخة ستعمل؟ تنظر Java إلى الكائن الحقيقي. لذلك تعمل `s.name()` بنسخة `Circle`، بينما تُرفض `s.radius()` إذا لم يملك `Shape` الدالة `radius`.',
      },
    },
    {
      title: 'One array for the whole family',
      body: {
        en: 'An array of type `Shape[]` can hold circles and squares together. The loop does not need to know which is which. A parameter of type `Shape` works the same way.',
        ar: 'تستطيع مصفوفة من نوع `Shape[]` أن تجمع دوائر ومربعات معًا. ولا تحتاج الحلقة إلى معرفة نوع كل واحد. والمعامل من نوع `Shape` يعمل بالطريقة نفسها.',
      },
      code: java`
class Shape {
    double area() {
        return 0;
    }
}

class Square extends Shape {
    private double side;

    Square(double side) {
        this.side = side;
    }

    @Override
    double area() {
        return side * side;
    }
}

class Strip extends Shape {
    private double length;

    Strip(double length) {
        this.length = length;
    }

    @Override
    double area() {
        return length;
    }
}

public class Main {
    static void show(Shape s) {
        System.out.println(s.area());
    }

    public static void main(String[] args) {
        Shape[] shapes = {new Square(3), new Strip(5)};
        for (Shape s : shapes) {
            show(s);
        }
    }
}
`,
    },
    {
      title: 'instanceof asks what the object is',
      body: {
        en: '`a instanceof Dog` is `true` when the object is a `Dog` or a subclass of it. For `null` it is always `false`. After the check, a cast such as `(Dog) a` lets you call the methods of `Dog`. The next topic covers casts in detail.',
        ar: 'تكون `a instanceof Dog` صحيحة `true` عندما يكون الكائن `Dog` أو من صنف ابن له. ومع `null` تكون دائمًا `false`. بعد الفحص يتيح لك التحويل `(Dog) a` استدعاء دوال `Dog`. وسيشرح الموضوع التالي التحويل بالتفصيل.',
      },
      code: java`
class Animal {
}

class Dog extends Animal {
    String fetch() {
        return "Got it";
    }
}

public class Main {
    public static void main(String[] args) {
        Animal a = new Dog();
        System.out.println(a instanceof Animal);
        if (a instanceof Dog) {
            System.out.println(((Dog) a).fetch());
        }
        a = null;
        System.out.println(a instanceof Dog);
    }
}
`,
    },
    {
      title: 'protected opens a member to subclasses',
      body: {
        en: 'From closed to open: `private` is for the class only, no modifier adds the package, `protected` adds subclasses in other packages, and `public` is for everyone. Keep fields `private` when you can. A `protected` method is often the better way to let subclasses in.',
        ar: 'من الأكثر إغلاقًا إلى الأكثر انفتاحًا: `private` للصنف فقط، وبدون كلمة تضاف الحزمة (package)، و`protected` تضيف الأصناف الأبناء في الحزم الأخرى، و`public` للجميع. اجعل الحقول `private` متى استطعت. وغالبًا تكون دالة `protected` طريقة أفضل للسماح للأبناء.',
      },
      code: java`
class Timer {
    private int seconds;

    protected void add(int amount) {
        seconds = Math.max(0, seconds + amount);
    }

    public int getSeconds() {
        return seconds;
    }
}

class KitchenTimer extends Timer {
    public void addMinute() {
        add(60);
    }
}

public class Main {
    public static void main(String[] args) {
        KitchenTimer t = new KitchenTimer();
        t.addMinute();
        t.addMinute();
        System.out.println(t.getSeconds());
    }
}
`,
    },
    {
      title: 'Plan a hierarchy from top to bottom',
      body: {
        en: 'Put a member in the highest class where it is true for every class below. If only some subclasses need it, it belongs lower. Two subclasses of the same class are not related to each other: a `Cat` is never a `Dog`. A `final` class cannot be extended, and a `final` method cannot be overridden.',
        ar: 'ضع العضو في أعلى صنف يكون فيه صحيحًا لكل ما تحته. وإذا احتاجه بعض الأبناء فقط فمكانه أسفل. ولا علاقة بين صنفين لهما الأب نفسه: `Cat` ليس `Dog` أبدًا. الصنف `final` لا يورَّث، والدالة `final` لا يعاد تعريفها.',
      },
    },
  ],
  example: {
    title: 'Three kinds of tickets in one array',
    files: {
      'Ticket.java': java`
public class Ticket {
    protected double price;

    public Ticket(double price) {
        this.price = price;
    }

    public double total() {
        return price;
    }
}
`,
      'StudentTicket.java': java`
public class StudentTicket extends Ticket {
    public StudentTicket(double price) {
        super(price);
    }

    @Override
    public double total() {
        return price / 2;
    }
}
`,
      'GroupTicket.java': java`
public class GroupTicket extends Ticket {
    private int people;

    public GroupTicket(double price, int people) {
        super(price);
        this.people = people;
    }

    public int getPeople() {
        return people;
    }

    @Override
    public double total() {
        return price * people * 0.9;
    }
}
`,
      'Main.java': java`
public class Main {
    static int visitors(Ticket[] tickets) {
        int count = 0;
        for (Ticket t : tickets) {
            if (t instanceof GroupTicket) {
                count += ((GroupTicket) t).getPeople();
            } else {
                count++;
            }
        }
        return count;
    }

    public static void main(String[] args) {
        Ticket[] tickets = {
            new Ticket(40),
            new StudentTicket(40),
            new GroupTicket(40, 5)
        };
        double sum = 0;
        for (Ticket t : tickets) {
            System.out.println(t.total());
            sum += t.total();
        }
        System.out.println("Sum " + sum);
        System.out.println("Visitors " + visitors(tickets));
    }
}
`,
    },
    notes: {
      en: 'The loop in `main` never asks for the type, because every ticket has `total()`. `visitors` must ask, because only `GroupTicket` has `getPeople()`. The subclasses read `price` directly, since it is `protected`.',
      ar: 'لا تسأل الحلقة في `main` عن النوع لأن كل تذكرة تملك `total()`. أما `visitors` فيجب أن تسأل، لأن `getPeople()` موجودة في `GroupTicket` فقط. ويقرأ الأبناء `price` مباشرة لأنه `protected`.',
    },
  },
  mistakes: [
    {
      wrong: java`
class Bird {
}

class Parrot extends Bird {
    void talk() {
        System.out.println("Hello");
    }
}

public class Main {
    public static void main(String[] args) {
        Bird b = new Parrot();
        b.talk();
    }
}
`,
      right: java`
class Bird {
}

class Parrot extends Bird {
    void talk() {
        System.out.println("Hello");
    }
}

public class Main {
    public static void main(String[] args) {
        Bird b = new Parrot();
        if (b instanceof Parrot) {
            ((Parrot) b).talk();
        }
    }
}
`,
      result: 'does not compile',
      why: {
        en: 'The compiler knows only the variable type, and `Bird` has no `talk()`. Check with `instanceof` and cast, or declare the variable as `Parrot`.',
        ar: 'لا يعرف المترجم إلا نوع المتغير، و`Bird` لا يملك `talk()`. افحص باستخدام `instanceof` ثم حوّل النوع، أو عرّف المتغير من نوع `Parrot`.',
      },
    },
    {
      wrong: java`
class Employee {
}

class Manager extends Employee {
}

public class Main {
    static String role(Employee e) {
        if (e instanceof Employee) {
            return "employee";
        } else if (e instanceof Manager) {
            return "manager";
        }
        return "nobody";
    }

    public static void main(String[] args) {
        System.out.println(role(new Manager()));
    }
}
`,
      right: java`
class Employee {
}

class Manager extends Employee {
}

public class Main {
    static String role(Employee e) {
        if (e instanceof Manager) {
            return "manager";
        } else if (e instanceof Employee) {
            return "employee";
        }
        return "nobody";
    }

    public static void main(String[] args) {
        System.out.println(role(new Manager()));
    }
}
`,
      result: 'wrong output',
      why: {
        en: 'A manager is also an employee, so the first `if` catches it. Test the most specific class first.',
        ar: 'المدير موظف أيضًا، لذلك يلتقطه أول `if`. افحص الصنف الأكثر تحديدًا أولًا.',
      },
    },
    {
      wrong: java`
class Seat {
    int number;

    Seat(int number) {
        this.number = number;
    }

    public boolean equals(Seat other) {
        return number == other.number;
    }
}

public class Main {
    public static void main(String[] args) {
        Object a = new Seat(7);
        Object b = new Seat(7);
        System.out.println(a.equals(b));
    }
}
`,
      right: java`
class Seat {
    int number;

    Seat(int number) {
        this.number = number;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof Seat
                && number == ((Seat) other).number;
    }
}

public class Main {
    public static void main(String[] args) {
        Object a = new Seat(7);
        Object b = new Seat(7);
        System.out.println(a.equals(b));
    }
}
`,
      result: 'wrong output',
      why: {
        en: '`equals(Seat other)` is a second method, not an override. The version in `Object` takes an `Object`. `@Override` on the wrong version would show the mistake at once.',
        ar: 'الدالة `equals(Seat other)` دالة ثانية وليست إعادة تعريف. نسخة `Object` تأخذ معاملًا من نوع `Object`. ولو كتبت `@Override` فوق النسخة الخطأ لظهر الخطأ فورًا.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
class Message {
    String text() {
        return "message";
    }
}

class Email extends Message {
    @Override
    String text() {
        return "email";
    }
}

public class Main {
    public static void main(String[] args) {
        Message m = new Email();
        System.out.println(m.text());
    }
}
`,
      options: ['message', 'email', 'message email', 'It does not compile'],
      answer: 1,
      proof: 'output',
      why: {
        en: 'The variable is a `Message`, but the object is an `Email`. Java runs the version of the object.',
        ar: 'المتغير من نوع `Message` لكن الكائن `Email`. وتشغّل Java نسخة الكائن.',
      },
    },
    {
      id: 'c2',
      prompt: 'Why does this fail to compile?',
      code: java`
class Vehicle {
}

class Truck extends Vehicle {
}

public class Main {
    public static void main(String[] args) {
        Truck t = new Vehicle();
    }
}
`,
      options: [
        'A Vehicle needs a constructor',
        'Not every vehicle is a truck',
        'Truck must be abstract',
        'The variable is never used',
      ],
      answer: 1,
      proof: 'does not compile',
      why: {
        en: 'A `Truck` variable promises everything a truck can do. A plain `Vehicle` object cannot keep that promise.',
        ar: 'يَعِد متغير `Truck` بكل ما تفعله الشاحنة. وكائن `Vehicle` العادي لا يستطيع الوفاء بذلك.',
      },
    },
    {
      id: 'c3',
      prompt: 'What does this print?',
      code: java`
class Animal {
}

class Cat extends Animal {
}

public class Main {
    public static void main(String[] args) {
        Animal a = new Animal();
        Animal b = new Cat();
        System.out.println((a instanceof Cat) + " "
                + (b instanceof Animal));
    }
}
`,
      options: ['true true', 'true false', 'false true', 'false false'],
      answer: 2,
      proof: 'output',
      why: {
        en: '`a` is only an `Animal`, so it is no `Cat`. `b` is a `Cat`, and every cat is an `Animal`.',
        ar: 'الكائن `a` هو `Animal` فقط، فليس `Cat`. أما `b` فهو `Cat` وكل قطة `Animal`.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
class Parent {
    String name = "parent";

    String getName() {
        return name;
    }
}

class Child extends Parent {
    String name = "child";

    @Override
    String getName() {
        return name;
    }
}

public class Main {
    public static void main(String[] args) {
        Parent p = new Child();
        System.out.println(p.name + " " + p.getName());
    }
}
`,
    options: ['parent parent', 'child child', 'parent child', 'child parent'],
    answer: 2,
    proof: 'output',
    why: {
      en: 'For a field, the type of the variable decides, so `p.name` is the one in `Parent`. For a method, the object decides, so `getName()` of `Child` runs.',
      ar: 'مع الحقول يقرر نوع المتغير، لذلك `p.name` هو الموجود في `Parent`. ومع الدوال يقرر الكائن، لذلك تعمل `getName()` الخاصة بـ `Child`.',
    },
  },
  {
    id: 'q2',
    prompt: 'A field is protected. Which code can NOT use it directly?',
    options: [
      'The class itself',
      'A subclass in another package',
      'Another class in the same package',
      'An unrelated class in another package',
    ],
    answer: 3,
    why: {
      en: '`protected` covers the class, its package and its subclasses everywhere. Only unrelated classes in other packages are shut out.',
      ar: 'تشمل `protected` الصنف نفسه وحزمته وأبناءه في أي مكان. ولا يُمنع إلا الأصناف التي لا علاقة لها وتقع في حزم أخرى.',
    },
  },
  {
    id: 'q3',
    prompt: 'What does this print?',
    code: java`
class Shape {
}

class Circle extends Shape {
}

public class Main {
    static void print(Shape s) {
        System.out.println("shape");
    }

    static void print(Circle c) {
        System.out.println("circle");
    }

    public static void main(String[] args) {
        Shape s = new Circle();
        print(s);
    }
}
`,
    options: ['circle', 'shape', 'shape circle', 'It does not compile'],
    answer: 1,
    proof: 'output',
    why: {
      en: 'These two methods are overloads. The compiler picks one from the type of the variable, and `s` is a `Shape`. Only overriding looks at the object.',
      ar: 'الدالتان تحميل زائد (overload). يختار المترجم بينهما حسب نوع المتغير، و`s` من نوع `Shape`. أما النظر إلى الكائن فيحدث مع إعادة التعريف فقط.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does this print?',
    code: java`
class Player {
}

class Keeper extends Player {
}

public class Main {
    public static void main(String[] args) {
        Player[] team = {new Keeper(), null, new Player()};
        int count = 0;
        for (Player p : team) {
            if (p instanceof Player) {
                count++;
            }
        }
        System.out.println(count);
    }
}
`,
    options: ['1', '2', '3', 'It crashes'],
    answer: 1,
    proof: 'output',
    why: {
      en: 'A `Keeper` is a `Player` too, so it counts. `null instanceof Player` is `false`, and it does not crash.',
      ar: 'حارس المرمى `Keeper` هو `Player` أيضًا فيُحسب. أما `null instanceof Player` فنتيجتها `false` ولا يتوقف البرنامج.',
    },
  },
  {
    id: 'q5',
    prompt: 'Why does this fail to compile?',
    code: java`
class Exam {
    final int maxGrade() {
        return 100;
    }
}

class Quiz extends Exam {
    @Override
    int maxGrade() {
        return 10;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Quiz().maxGrade());
    }
}
`,
    options: [
      'Quiz has no constructor',
      'A final method cannot be overridden',
      'maxGrade must be public',
      'The return types are different',
    ],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: '`final` on a method says that every subclass keeps this version. Remove `final` if subclasses may change it.',
      ar: 'تعني `final` على الدالة أن كل صنف ابن يحتفظ بهذه النسخة. احذف `final` إذا سمحت للأبناء بتغييرها.',
    },
  },
  {
    id: 'q6',
    prompt: 'What does this print?',
    code: java`
class Drink {
    String name() {
        return "drink";
    }

    String order() {
        return "One " + name();
    }
}

class Tea extends Drink {
    @Override
    String name() {
        return "tea";
    }
}

public class Main {
    public static void main(String[] args) {
        Drink[] all = {new Tea(), new Drink()};
        for (Drink d : all) {
            System.out.print(d.order() + ". ");
        }
    }
}
`,
    options: [
      'One drink. One drink.',
      'One tea. One tea.',
      'One tea. One drink.',
      'One drink. One tea.',
    ],
    answer: 2,
    proof: 'output',
    why: {
      en: '`order()` is written in `Drink`, but it calls `name()` on the current object. For the first object that is the version in `Tea`.',
      ar: 'كُتبت `order()` في `Drink` لكنها تستدعي `name()` من الكائن الحالي. والكائن الأول نسخته موجودة في `Tea`.',
    },
  },
  {
    id: 'q7',
    prompt: 'Books, magazines and maps all have a title. Only books have an author. Where does the author field belong?',
    options: [
      'In the superclass of all three',
      'In Book',
      'In Main',
      'In all three subclasses',
    ],
    answer: 1,
    why: {
      en: 'A member goes in the highest class where it is true for everything below. The title is true for all three, the author only for `Book`.',
      ar: 'يوضع العضو في أعلى صنف يكون فيه صحيحًا لكل ما تحته. العنوان صحيح للثلاثة، أما المؤلف فلـ `Book` فقط.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'One array, two answers',
    level: 'easy',
    files: { 'Main.java': java`
class Animal {
    String sound() {
        return "...";
    }
}

class Cow extends Animal {
    @Override
    String sound() {
        return "Moo";
    }
}

public class Main {
    public static void main(String[] args) {
        Animal[] farm = {new Cow(), new Animal()};
        for (int i = 0; i < farm.length; i++) {
            System.out.println(i + " " + farm[i].sound());
        }
    }
}
` },
    steps: [
      { line: 'Animal[] farm', say: { en: 'The array has the type `Animal[]`. Its first object is a `Cow`, the second a plain `Animal`.', ar: 'المصفوفة من نوع `Animal[]`. الكائن الأول `Cow` والثاني `Animal` عادي.' } },
      { line: 'System.out.println(i', say: { en: '`farm[0].sound()` looks at the object.', ar: 'تنظر `farm[0].sound()` إلى الكائن.' } },
      { line: 'return "Moo"', say: { en: 'It is a `Cow`, so this version runs.', ar: 'الكائن `Cow`، لذلك تعمل هذه النسخة.' } },
      { line: 'System.out.println(i', say: { en: 'Now `i` is 1, and the same call is made on the second object.', ar: 'الآن `i` يساوي 1 ويُنفذ الاستدعاء نفسه على الكائن الثاني.' } },
      { line: 'return "..."', say: { en: 'This object is a plain `Animal`, so the first version runs.', ar: 'هذا الكائن `Animal` عادي، لذلك تعمل النسخة الأصلية.' } },
    ],
  },
  {
    id: 't2',
    title: 'Counting with instanceof',
    level: 'easy',
    files: { 'Main.java': java`
class Food {
}

class Fruit extends Food {
}

class Apple extends Fruit {
}

public class Main {
    public static void main(String[] args) {
        Food[] bag = {new Apple(), new Food(), new Fruit()};
        int fruits = 0;
        int apples = 0;
        for (Food f : bag) {
            if (f instanceof Fruit) {
                fruits++;
            }
            if (f instanceof Apple) {
                apples++;
            }
        }
        System.out.println(fruits + " " + apples);
    }
}
` },
    steps: [
      { line: 'Food[] bag', say: { en: 'The bag holds an `Apple`, a plain `Food` and a `Fruit`.', ar: 'تحتوي الحقيبة على `Apple` ثم `Food` عادي ثم `Fruit`.' } },
      { line: 'f instanceof Fruit', say: { en: 'The first object is an `Apple`. An apple is a `Fruit`, so this is true.', ar: 'الكائن الأول `Apple`. والتفاحة `Fruit`، إذن الشرط صحيح.' } },
      { line: 'fruits++', say: { en: '`fruits` is 1.', ar: 'أصبح `fruits` يساوي 1.' } },
      { line: 'apples++', say: { en: 'It is an `Apple` too. There is no `else`, so both counters go up. `apples` is 1.', ar: 'وهو `Apple` أيضًا. لا توجد `else`، لذلك يزيد العدادان. `apples` يساوي 1.' } },
      { line: 'f instanceof Fruit', say: { en: 'The second object is only `Food`. Both checks are false.', ar: 'الكائن الثاني `Food` فقط. الشرطان غير صحيحين.' } },
      { line: 'fruits++', say: { en: 'The third object is a `Fruit`. `fruits` is 2.', ar: 'الكائن الثالث `Fruit`. أصبح `fruits` يساوي 2.' } },
      { line: 'f instanceof Apple', say: { en: 'Not every fruit is an `Apple`, so `apples` stays 1.', ar: 'ليست كل فاكهة `Apple`، لذلك يبقى `apples` يساوي 1.' } },
      { line: 'System.out.println(fruits', say: { en: 'It prints 2 and 1.', ar: 'تطبع `println` العددين 2 و1.' } },
    ],
  },
  {
    id: 't3',
    title: 'A protected field at work',
    level: 'medium',
    files: { 'Main.java': java`
class Hero {
    protected int power = 10;

    void train() {
        power += 5;
    }
}

class Wizard extends Hero {
    @Override
    void train() {
        power *= 2;
        super.train();
    }
}

public class Main {
    static void prepare(Hero h, int days) {
        for (int i = 0; i < days; i++) {
            h.train();
        }
    }

    public static void main(String[] args) {
        Hero a = new Hero();
        Hero b = new Wizard();
        prepare(a, 2);
        prepare(b, 2);
        System.out.println(a.power + " " + b.power);
    }
}
` },
    steps: [
      { line: 'Hero b = new Wizard()', say: { en: 'Both variables have the type `Hero`. The second object is a `Wizard`. Both start with `power` 10.', ar: 'المتغيران من نوع `Hero`. والكائن الثاني `Wizard`. يبدأ كلاهما بقيمة `power` تساوي 10.' } },
      { line: 'prepare(a, 2)', say: { en: '`a` is a plain hero. It trains twice.', ar: 'الكائن `a` بطل عادي. سينفذ `train` مرتين.' } },
      { line: 'power += 5', nth: 1, say: { en: '10 becomes 15, and after the second day 20.', ar: 'تصبح `power` من 10 إلى 15، وبعد اليوم الثاني 20.' } },
      { line: 'prepare(b, 2)', say: { en: 'The same method now gets the wizard.', ar: 'تستقبل `prepare` نفسها الساحر الآن.' } },
      { line: 'power *= 2', say: { en: '`h.train()` runs the version in `Wizard`. 10 becomes 20.', ar: 'تعمل `h.train()` بنسخة `Wizard`. تصبح 10 إلى 20.' } },
      { line: 'super.train()', say: { en: 'The version in `Hero` adds 5. Now it is 25.', ar: 'تضيف نسخة `Hero` العدد 5. أصبحت `power` تساوي 25.' } },
      { line: 'power *= 2', say: { en: 'Second day: 25 becomes 50, and then `super.train()` makes it 55.', ar: 'اليوم الثاني: تصبح 25 إلى 50، ثم تجعلها `super.train()` 55.' } },
      { line: 'System.out.println(a.power', say: { en: 'It prints 20 and 55.', ar: 'تطبع `println` العددين 20 و55.' } },
    ],
  },
  {
    id: 't4',
    title: 'Overload, override and field',
    level: 'exam',
    files: { 'Main.java': java`
class Base {
    int n = 1;

    int get() {
        return n;
    }
}

class Next extends Base {
    int n = 2;

    @Override
    int get() {
        return n * 10;
    }
}

public class Main {
    static String kind(Base b) {
        return "Base " + b.get();
    }

    static String kind(Next x) {
        return "Next " + x.get();
    }

    public static void main(String[] args) {
        Next first = new Next();
        Base second = first;
        System.out.println(first.n + " " + second.n);
        System.out.println(kind(first));
        System.out.println(kind(second));
        System.out.println(first == second);
    }
}
` },
    steps: [
      { line: 'Base second = first', say: { en: 'Two variables, one object. Only the types of the variables differ.', ar: 'متغيران `first` و`second` لكائن واحد. الاختلاف في نوع المتغير فقط.' } },
      { line: 'System.out.println(first.n', say: { en: 'The object has two fields named `n`. The variable type picks one: `Next` gives 2 and `Base` gives 1.', ar: 'يملك الكائن حقلين باسم `n`. ونوع المتغير يختار: `Next` يعطي 2 و`Base` يعطي 1.' } },
      { line: 'System.out.println(kind(first))', say: { en: '`first` has the type `Next`, so the compiler chose `kind(Next x)`.', ar: 'نوع `first` هو `Next`، لذلك اختار المترجم `kind(Next x)`.' } },
      { line: 'return n * 10', say: { en: 'Here `n` is the field of `Next`, so the result is 20.', ar: 'هنا `n` هو حقل `Next`، إذن النتيجة 20.' } },
      { line: 'System.out.println(kind(second))', say: { en: '`second` has the type `Base`, so `kind(Base b)` was chosen.', ar: 'نوع `second` هو `Base`، لذلك اختيرت `kind(Base b)`.' } },
      { line: 'return n * 10', say: { en: 'But `get()` is overridden. The object is a `Next`, so the result is 20 again.', ar: 'لكن `get()` معاد تعريفها. والكائن `Next`، إذن النتيجة 20 مرة أخرى.' } },
      { line: 'System.out.println(first == second)', say: { en: 'Both variables point to the same object, so it prints `true`.', ar: 'يشير المتغيران إلى الكائن نفسه، لذلك تُطبع `true`.' } },
    ],
  },
  {
    id: 't5',
    title: 'A constructor that calls too early',
    level: 'exam',
    files: { 'Main.java': java`
class Screen {
    Screen() {
        System.out.println("Drawing " + title());
    }

    String title() {
        return "empty";
    }
}

class HomeScreen extends Screen {
    private String user = "guest";

    HomeScreen(String user) {
        this.user = user;
    }

    @Override
    String title() {
        return "home of " + user;
    }
}

public class Main {
    public static void main(String[] args) {
        Screen s = new HomeScreen("Reem");
        System.out.println(s.title());
        System.out.println(new Screen().title());
    }
}
` },
    steps: [
      { line: 'Screen s = new HomeScreen', say: { en: 'The constructor of `HomeScreen` begins with a hidden `super()`.', ar: 'يبدأ مُنشئ `HomeScreen` باستدعاء مخفي `super()`.' } },
      { line: 'System.out.println("Drawing "', say: { en: 'The constructor of `Screen` runs first and calls `title()`.', ar: 'يعمل مُنشئ `Screen` أولًا ويستدعي `title()`.' } },
      { line: 'return "home of "', say: { en: 'The object is a `HomeScreen`, so its version runs. The field `user` has no value yet, so it is `null`.', ar: 'الكائن `HomeScreen`، لذلك تعمل نسخته. لم يأخذ الحقل `user` قيمته بعد، فهو `null`.' } },
      { line: 'private String user = "guest"', say: { en: 'Only now does the field get its first value.', ar: 'الآن فقط يأخذ الحقل `user` قيمته الأولى.' } },
      { line: 'this.user = user', say: { en: 'The parameter replaces it with `Reem`.', ar: 'يستبدلها المعامل `user` بالقيمة `Reem`.' } },
      { line: 'System.out.println(s.title())', say: { en: 'The same method now finds the name.', ar: 'تجد `title()` نفسها الاسم الآن.' } },
      { line: 'System.out.println(new Screen()', say: { en: 'A plain `Screen` uses its own `title()`, both in the constructor and here.', ar: 'يستخدم كائن `Screen` العادي `title()` الخاصة به، في المُنشئ وهنا أيضًا.' } },
    ],
  },
]
