import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'Good classes control their own data. This topic covers the tools for that: `this`, private fields with getters and setters, `static` members, access modifiers, overriding and abstract classes.',
    ar: 'الصنف الجيد يتحكم في بياناته بنفسه. يغطي هذا الموضوع الأدوات اللازمة: `this`، والحقول الخاصة مع getters وsetters، والأعضاء `static`، ومحددات الوصول، وإعادة تعريف الدوال، والأصناف المجردة `abstract`.',
  },
  sections: [
    {
      title: 'this means the current object',
      body: {
        en: 'When a parameter has the same name as a field, `this.name` is the field and `name` is the parameter. `this(...)` calls another constructor of the same class, and it must be the first line.',
        ar: 'إذا تطابق اسم المعامل مع اسم الحقل، فإن `this.name` هو الحقل و`name` هو المعامل. أما `this(...)` فتستدعي مُنشئًا آخر في الصنف نفسه ويجب أن تكون أول سطر.',
      },
      code: java`
class Room {
    int beds;
    String view;

    Room(int beds, String view) {
        this.beds = beds;
        this.view = view;
    }

    Room(int beds) {
        this(beds, "street");
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Room(2).view);
    }
}
`,
    },
    {
      title: 'Encapsulation: private fields, public methods',
      body: {
        en: 'Make fields `private` so other classes cannot put bad values in them. Offer a getter to read, and a setter that checks the value first. Leave the setter out if the value should never change.',
        ar: 'اجعل الحقول `private` حتى لا تضع الأصناف الأخرى قيمًا خاطئة. قدّم getter للقراءة وsetter يفحص القيمة أولًا. ولا تكتب setter إذا كان يجب ألا تتغير القيمة.',
      },
      code: java`
class Thermostat {
    private int degrees = 22;

    public int getDegrees() {
        return degrees;
    }

    public void setDegrees(int degrees) {
        if (degrees >= 16 && degrees <= 30) {
            this.degrees = degrees;
        }
    }
}

public class Main {
    public static void main(String[] args) {
        Thermostat t = new Thermostat();
        t.setDegrees(90);
        t.setDegrees(25);
        System.out.println(t.getDegrees());
    }
}
`,
    },
    {
      title: 'static belongs to the class',
      body: {
        en: 'An instance field exists once per object. A `static` field exists once for the whole class. A static method has no `this`, so it cannot use instance fields directly.',
        ar: 'حقل الكائن موجود مرة لكل كائن. والحقل `static` موجود مرة واحدة للصنف كله. والدالة الثابتة ليس لها `this`، لذلك لا تستطيع استخدام حقول الكائن مباشرة.',
      },
      code: java`
class Student {
    private static int count = 0;
    private int id;

    Student() {
        count++;
        id = count;
    }

    int getId() {
        return id;
    }

    static int getCount() {
        return count;
    }
}

public class Main {
    public static void main(String[] args) {
        Student a = new Student();
        Student b = new Student();
        System.out.println(a.getId() + " " + b.getId());
        System.out.println(Student.getCount());
    }
}
`,
    },
    {
      title: 'Four access levels',
      body: {
        en: 'From narrow to wide: `private` is the same class only. No modifier is the same package. `protected` is the same package plus subclasses. `public` is everywhere. Start with `private` and open only what others need.',
        ar: 'من الأضيق إلى الأوسع: `private` داخل الصنف فقط. وبدون كلمة: داخل الحزمة نفسها. و`protected` داخل الحزمة ومعها الأصناف الفرعية. و`public` في كل مكان. ابدأ مع `private` وافتح ما يحتاجه الآخرون فقط.',
      },
    },
    {
      title: 'Overriding replaces an inherited method',
      body: {
        en: 'Every class inherits `toString()` from `Object`. When you write your own version with the same name and parameters, `println` uses it. Add `@Override` so the compiler checks that you really matched a method.',
        ar: 'يرث كل صنف الدالة `toString()` من `Object`. عندما تكتب نسختك بالاسم والمعاملات نفسها تستخدمها `println`. أضف `@Override` ليتأكد المترجم أنك طابقت دالة موجودة فعلًا.',
      },
      code: java`
class Book {
    private String title = "Dune";

    @Override
    public String toString() {
        return "Book: " + title;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Book());
    }
}
`,
    },
    {
      title: 'Abstract classes are unfinished on purpose',
      body: {
        en: 'An `abstract` method has no body. Its class must be `abstract` too, and you cannot create objects from it. A class that `extends` it must write the missing methods.',
        ar: 'الدالة `abstract` ليس لها جسم. ويجب أن يكون صنفها `abstract` أيضًا، ولا يمكن إنشاء كائنات منه. والصنف الذي يرثه باستخدام `extends` يجب أن يكتب الدوال الناقصة.',
      },
      code: java`
abstract class Shape {
    abstract double area();

    String report() {
        return "Area " + area();
    }
}

class Square extends Shape {
    private double side = 3;

    @Override
    double area() {
        return side * side;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Square().report());
    }
}
`,
    },
  ],
  example: {
    title: 'Employees with ids, rules and different pay',
    files: {
      'Employee.java': java`
public abstract class Employee {
    private static int nextId = 1;

    private final int id;
    private String name;

    public Employee(String name) {
        this.id = nextId++;
        setName(name);
    }

    public void setName(String name) {
        if (name == null || name.isEmpty()) {
            this.name = "unknown";
        } else {
            this.name = name;
        }
    }

    public String getName() {
        return name;
    }

    public abstract double pay();

    @Override
    public String toString() {
        return id + " " + name + " " + pay();
    }
}
`,
      'HourlyEmployee.java': java`
public class HourlyEmployee extends Employee {
    private double hours;
    private double rate;

    public HourlyEmployee(String name, double hours,
            double rate) {
        super(name);
        this.hours = hours;
        this.rate = rate;
    }

    @Override
    public double pay() {
        return hours * rate;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        HourlyEmployee a = new HourlyEmployee("Reem", 40, 50);
        HourlyEmployee b = new HourlyEmployee("", 10, 60);
        System.out.println(a);
        System.out.println(b);
        b.setName("Yousef");
        System.out.println(b.getName());
    }
}
`,
    },
    notes: {
      en: '`nextId` is static, so all employees share it and each gets a new number. The setter replaces an empty name. `toString` is written once in `Employee` but calls the `pay` of the real object. `super(name)` runs the `Employee` constructor.',
      ar: 'الحقل `nextId` ثابت (static)، لذلك يشترك فيه كل الموظفين ويحصل كل واحد على رقم جديد. ويستبدل setter الاسم الفارغ. كُتبت `toString` مرة واحدة في `Employee` لكنها تستدعي `pay` الخاصة بالكائن الحقيقي. و`super(name)` تشغّل مُنشئ `Employee`.',
    },
  },
  mistakes: [
    {
      wrong: java`
class City {
    private String name;

    City(String name) {
        name = name;
    }

    String getName() {
        return name;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new City("Abha").getName());
    }
}
`,
      right: java`
class City {
    private String name;

    City(String name) {
        this.name = name;
    }

    String getName() {
        return name;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new City("Abha").getName());
    }
}
`,
      result: 'wrong output',
      why: {
        en: '`name = name` copies the parameter into itself. The field stays `null`. Write `this.name` for the field.',
        ar: 'العبارة `name = name` تنسخ المعامل إلى نفسه ويبقى الحقل `null`. اكتب `this.name` لتقصد الحقل.',
      },
    },
    {
      wrong: java`
public class Main {
    private int visits = 0;

    public static void main(String[] args) {
        visits++;
        System.out.println(visits);
    }
}
`,
      right: java`
public class Main {
    private int visits = 0;

    public static void main(String[] args) {
        Main page = new Main();
        page.visits++;
        System.out.println(page.visits);
    }
}
`,
      result: 'does not compile',
      why: {
        en: '`main` is static, so there is no current object and no `visits` to use. Create an object, or make the field static if it really belongs to the whole class.',
        ar: 'الدالة `main` ثابتة (static)، فلا يوجد كائن حالي ولا `visits` لاستخدامه. أنشئ كائنًا، أو اجعل الحقل static إذا كان يخص الصنف كله فعلًا.',
      },
    },
    {
      wrong: java`
class Card {
    public String tostring() {
        return "Card";
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Card().toString().equals("Card"));
    }
}
`,
      right: java`
class Card {
    @Override
    public String toString() {
        return "Card";
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Card().toString().equals("Card"));
    }
}
`,
      result: 'wrong output',
      why: {
        en: '`tostring` with a small s is a new method, so the inherited `toString` still runs. With `@Override`, the compiler would have reported the spelling.',
        ar: 'الدالة `tostring` بحرف s صغير دالة جديدة، لذلك تعمل `toString` الموروثة. ومع `@Override` كان المترجم سينبهك إلى الخطأ الإملائي.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
class Door {
    static int opened = 0;
    int mine = 0;

    void open() {
        opened++;
        mine++;
    }
}

public class Main {
    public static void main(String[] args) {
        Door a = new Door();
        Door b = new Door();
        a.open();
        a.open();
        b.open();
        System.out.println(Door.opened + " " + b.mine);
    }
}
`,
      options: ['1 1', '3 1', '2 1', '3 3'],
      answer: 1,
      proof: 'output',
      why: {
        en: '`opened` is shared by all doors, so it counts 3 calls. `mine` is separate for each door, and `b` was opened once.',
        ar: 'الحقل `opened` مشترك بين كل الأبواب فيعد 3 استدعاءات. أما `mine` فمستقل لكل باب، وفُتح `b` مرة واحدة.',
      },
    },
    {
      id: 'c2',
      prompt: 'Which class can read a private field of Account?',
      options: ['Any class in the same package', 'A subclass of Account', 'Only Account itself', 'Any class that creates an Account'],
      answer: 2,
      why: {
        en: '`private` means the same class only. Even a subclass must use a getter.',
        ar: 'تعني `private` داخل الصنف نفسه فقط. حتى الصنف الفرعي يجب أن يستخدم getter.',
      },
    },
    {
      id: 'c3',
      prompt: 'Why does this fail to compile?',
      code: java`
abstract class Animal {
    abstract String sound();
}

public class Main {
    public static void main(String[] args) {
        Animal a = new Animal();
        System.out.println(a.sound());
    }
}
`,
      options: ['sound() must be private', 'You cannot create an object of an abstract class', 'Animal needs a constructor', 'An abstract class cannot have methods'],
      answer: 1,
      proof: 'does not compile',
      why: {
        en: '`Animal` is unfinished: `sound()` has no body. Create an object of a subclass that writes `sound()`.',
        ar: 'الصنف `Animal` غير مكتمل لأن `sound()` بلا جسم. أنشئ كائنًا من صنف فرعي يكتب `sound()`.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
class Alarm {
    private int hour;

    Alarm() {
        this(6);
        System.out.print("A");
    }

    Alarm(int hour) {
        this.hour = hour;
        System.out.print("B" + hour);
    }
}

public class Main {
    public static void main(String[] args) {
        new Alarm();
        new Alarm(9);
    }
}
`,
    options: ['AB6B9', 'B6AB9', 'AB9', 'B6B9A'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`this(6)` runs the other constructor completely before the rest of `Alarm()`. So B6 comes before A. The second object prints only B9.',
      ar: 'تشغّل `this(6)` المُنشئ الآخر كاملًا قبل بقية `Alarm()`. لذلك تظهر B6 قبل A. والكائن الثاني يطبع B9 فقط.',
    },
  },
  {
    id: 'q2',
    prompt: 'What is wrong with this program?',
    code: java`
class Box {
    private int size = 3;
}

public class Main {
    public static void main(String[] args) {
        Box b = new Box();
        System.out.println(b.size);
    }
}
`,
    options: ['It prints 0', 'size is private, so Main cannot use it', 'Box has no constructor', 'Nothing, it prints 3'],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: '`Main` is a different class, so `b.size` is not allowed. Add a `getSize()` method to `Box`.',
      ar: 'الصنف `Main` صنف آخر، لذلك `b.size` غير مسموحة. أضف الدالة `getSize()` إلى `Box`.',
    },
  },
  {
    id: 'q3',
    prompt: 'Which method can be static without problems?',
    options: ['One that returns the balance field of an account', 'One that converts a given Celsius value to Fahrenheit', 'One that renames the current student', 'One that uses this'],
    answer: 1,
    why: {
      en: 'A static method has no current object. The conversion needs only its parameter, so it is a good static method.',
      ar: 'الدالة الثابتة ليس لها كائن حالي. والتحويل يحتاج إلى المعامل فقط، لذلك تناسبه دالة static.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does this print?',
    code: java`
class Person {
    private String name;

    Person(String name) {
        this.name = name;
    }

    @Override
    public String toString() {
        return "<" + name + ">";
    }
}

public class Main {
    public static void main(String[] args) {
        Person p = new Person("Noor");
        String text = "Hi " + p;
        System.out.println(text);
    }
}
`,
    options: ['Hi Noor', 'Hi <Noor>', 'Hi Person@1b6d3586', 'It does not compile'],
    answer: 1,
    proof: 'output',
    why: {
      en: 'Joining an object to a string calls its `toString()`. `Person` overrides it, so the brackets appear.',
      ar: 'ضم كائن إلى نص يستدعي `toString()` الخاصة به. أعاد `Person` تعريفها، لذلك تظهر الأقواس.',
    },
  },
  {
    id: 'q5',
    prompt: 'What does this print?',
    code: java`
class Meter {
    private static int total = 0;
    private int value;

    Meter(int value) {
        this.value = value;
        total += value;
    }

    void reset() {
        total -= value;
        value = 0;
    }

    static int getTotal() {
        return total;
    }
}

public class Main {
    public static void main(String[] args) {
        Meter a = new Meter(5);
        Meter b = new Meter(8);
        a.reset();
        a.reset();
        System.out.println(Meter.getTotal());
    }
}
`,
    options: ['13', '3', '8', '-2'],
    answer: 2,
    proof: 'output',
    why: {
      en: 'The total is 13. The first `reset` removes 5 and sets `value` to 0. The second removes 0. The result is 8.',
      ar: 'المجموع 13. تحذف `reset` الأولى 5 وتجعل `value` صفرًا. والثانية تحذف 0. الناتج 8.',
    },
  },
  {
    id: 'q6',
    prompt: 'Which is the best setter for a private int age field?',
    options: [
      'public void setAge(int age) { age = age; }',
      'public int setAge() { return age; }',
      'public void setAge(int age) { if (age >= 0) this.age = age; }',
      'private void setAge(int age) { this.age = age; }',
    ],
    answer: 2,
    why: {
      en: 'It is public, it uses `this.age` for the field, and it rejects negative values. The first one changes nothing.',
      ar: 'لأنها عامة وتستخدم `this.age` للحقل وترفض القيم السالبة. أما الأولى فلا تغيّر شيئًا.',
    },
  },
  {
    id: 'q7',
    prompt: 'Why does this fail to compile?',
    code: java`
abstract class Vehicle {
    abstract int wheels();
    abstract String name();
}

class Bike extends Vehicle {
    @Override
    int wheels() {
        return 2;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Bike().wheels());
    }
}
`,
    options: ['Bike does not write name()', 'wheels() must be public', 'An abstract class needs a field', '@Override is not allowed here'],
    answer: 0,
    proof: 'does not compile',
    why: {
      en: '`Bike` must write every abstract method it inherits, or be `abstract` itself. `name()` is missing.',
      ar: 'يجب أن يكتب `Bike` كل دالة مجردة ورثها، أو يكون هو نفسه `abstract`. والدالة `name()` ناقصة.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'Shared counter, separate ids',
    level: 'easy',
    files: {
      'Main.java': java`
class Order {
    private static int count = 100;
    private int number;

    Order() {
        number = count;
        count += 10;
    }

    int getNumber() {
        return number;
    }

    static int getCount() {
        return count;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(Order.getCount());
        Order a = new Order();
        Order b = new Order();
        System.out.println(a.getNumber());
        System.out.println(b.getNumber());
        System.out.println(Order.getCount());
    }
}
`,
    },
    steps: [
      { line: 'println(Order.getCount())', nth: 1, say: { en: 'No object is needed to call a static method. This is the first time the program uses `Order`.', ar: 'لا نحتاج إلى كائن لاستدعاء دالة ثابتة (static). وهذا أول استخدام للصنف `Order` في البرنامج.' } },
      { line: 'private static int count = 100;', say: { en: 'So Java sets the static fields now, once for the whole class.', ar: 'لذلك تعيّن Java الحقول الثابتة مثل `count` الآن، مرة واحدة للصنف كله.' } },
      { line: 'return count;', say: { en: '`getCount()` returns 100.', ar: 'ترجع `getCount()` القيمة 100.' } },
      { line: 'number = count;', say: { en: 'The first order takes 100.', ar: 'يأخذ الطلب الأول `number` بقيمة 100.' } },
      { line: 'count += 10;', say: { en: 'The shared counter moves to 110.', ar: 'ينتقل العداد المشترك `count` إلى 110.' } },
      { line: 'number = count;', say: { en: 'The second order takes 110. Then `count` becomes 120.', ar: 'يأخذ الطلب الثاني 110. ثم تصبح `count` بقيمة 120.' } },
      { line: 'println(a.getNumber())', say: { en: 'Each order kept the number it got at creation.', ar: 'احتفظ كل طلب بالرقم `number` الذي أخذه عند إنشائه.' } },
      { line: 'println(b.getNumber())', say: { en: 'The second order has 110.', ar: 'الطلب الثاني رقمه `number` هو 110.' } },
      { line: 'println(Order.getCount())', nth: 2, say: { en: 'The class counter is now 120.', ar: 'أصبح عداد الصنف `count` بقيمة 120.' } },
    ],
  },
  {
    id: 't2',
    title: 'Constructor chain with this(...)',
    level: 'medium',
    files: {
      'Main.java': java`
class Pizza {
    private String size;
    private int toppings = 1;

    Pizza() {
        this("medium");
        System.out.println("default");
    }

    Pizza(String size) {
        this(size, 2);
        System.out.println("size only");
    }

    Pizza(String size, int toppings) {
        System.out.println("start " + this.toppings);
        this.size = size;
        this.toppings = toppings;
    }

    String info() {
        return size + "/" + toppings;
    }
}

public class Main {
    public static void main(String[] args) {
        Pizza p = new Pizza();
        System.out.println(p.info());
        Pizza q = new Pizza("large");
        System.out.println(q.info());
    }
}
`,
    },
    steps: [
      { line: 'this("medium");', say: { en: 'The first line passes the work to the constructor with one String.', ar: 'ينقل السطر الأول العمل إلى المُنشئ الذي يأخذ نصًا واحدًا: `Pizza(String)`.' } },
      { line: 'this(size, 2);', say: { en: 'That one passes it on again. Nothing has printed yet.', ar: 'وهذا ينقله مرة أخرى باستخدام `this(size, 2)`. لم يُطبع شيء بعد.' } },
      { line: 'private int toppings = 1;', say: { en: 'Field values are set only in the constructor that does not call `this(...)`.', ar: 'تُعيّن قيم الحقول فقط في المُنشئ الذي لا يستدعي `this(...)`.' } },
      { line: 'println("start " + this.toppings)', say: { en: '`this.toppings` is the field, still 1. The parameter `toppings` is 2.', ar: 'تعني `this.toppings` الحقل وقيمته ما زالت 1. أما المعامل `toppings` فقيمته 2.' } },
      { line: 'this.toppings = toppings;', say: { en: 'Now the field becomes 2.', ar: 'الآن يصبح الحقل `this.toppings` بقيمة 2.' } },
      { line: 'println("size only")', say: { en: 'Control goes back up the chain, one constructor at a time.', ar: 'يعود التنفيذ إلى أعلى السلسلة، مُنشئًا بعد الآخر. نحن الآن في `Pizza(String)`.' } },
      { line: 'println("default")', say: { en: 'The constructor that was called first finishes last.', ar: 'المُنشئ الذي استُدعي أولًا `Pizza()` ينتهي أخيرًا.' } },
      { line: 'println(p.info())', say: { en: 'The object holds medium and 2.', ar: 'في الكائن القيمتان medium و2. راجع `info()`.' } },
      { line: 'Pizza q = new Pizza("large");', say: { en: 'This starts in the middle of the chain, so "default" is not printed.', ar: 'يبدأ هذا من منتصف السلسلة عند `Pizza(String)`، لذلك لا تُطبع "default".' } },
      { line: 'println("start " + this.toppings)', say: { en: 'A new object has its own field, which starts at 1 again.', ar: 'الكائن الجديد له حقل خاص `toppings` يبدأ من 1 مرة أخرى.' } },
      { line: 'println("size only")', say: { en: 'Then the one-String constructor finishes.', ar: 'ثم ينتهي المُنشئ `Pizza(String)`.' } },
      { line: 'println(q.info())', say: { en: 'This object holds large and 2.', ar: 'في هذا الكائن القيمتان large و2. راجع `info()`.' } },
    ],
  },
  {
    id: 't3',
    title: 'A setter that says no',
    level: 'medium',
    files: {
      'Main.java': java`
class Volume {
    private int level;
    private int rejected;

    Volume(int level) {
        setLevel(level);
    }

    void setLevel(int level) {
        if (level < 0 || level > 10) {
            rejected++;
            return;
        }
        this.level = level;
    }

    @Override
    public String toString() {
        return level + " (" + rejected + ")";
    }
}

public class Main {
    public static void main(String[] args) {
        Volume v = new Volume(15);
        System.out.println(v);
        v.setLevel(7);
        v.setLevel(-1);
        System.out.println(v);
        Volume w = v;
        w.setLevel(10);
        System.out.println(v);
    }
}
`,
    },
    steps: [
      { line: 'setLevel(level);', say: { en: 'The constructor uses the setter, so the same rule applies from the start.', ar: 'يستخدم المُنشئ `setLevel`، لذلك تُطبق القاعدة نفسها من البداية.' } },
      { line: 'rejected++;', say: { en: '15 is above 10. It is rejected, and `return` leaves the method. `level` stays at its default 0.', ar: 'القيمة 15 أكبر من 10 فتُرفض، وتخرج `return` من الدالة. وتبقى `level` بقيمتها الابتدائية 0.' } },
      { line: 'System.out.println(v);', nth: 1, say: { en: '`println` calls `toString()`: level 0, rejected 1.', ar: 'تستدعي `println` الدالة `toString()`: المستوى 0 والمرفوض 1.' } },
      { line: 'this.level = level;', say: { en: '7 is allowed, so the field changes.', ar: 'القيمة 7 مسموحة، لذلك يتغير الحقل `this.level`.' } },
      { line: 'rejected++;', say: { en: '-1 is below 0. The level stays 7 and `rejected` becomes 2.', ar: 'القيمة -1 أقل من 0. يبقى المستوى 7 وتصبح `rejected` بقيمة 2.' } },
      { line: 'System.out.println(v);', nth: 2, say: { en: 'Level 7, rejected 2.', ar: 'المستوى `level` هو 7 والمرفوض `rejected` هو 2.' } },
      { line: 'Volume w = v;', say: { en: 'No new object. `w` is another name for the same one.', ar: 'لا يوجد كائن جديد. `w` اسم آخر للكائن نفسه.' } },
      { line: 'this.level = level;', say: { en: '10 is the limit and is allowed.', ar: 'القيمة 10 هي الحد الأعلى وهي مسموحة، فيتغير `this.level`.' } },
      { line: 'System.out.println(v);', nth: 3, say: { en: 'The change made through `w` is visible through `v`.', ar: 'يظهر التغيير الذي حدث عبر `w` عند استخدام `v`.' } },
    ],
  },
  {
    id: 't4',
    title: 'Abstract class at work',
    level: 'exam',
    files: {
      'Main.java': java`
abstract class Drink {
    private static int served = 0;
    protected int price;

    Drink(int price) {
        this.price = price;
        served++;
        System.out.println("Drink " + served);
    }

    abstract String name();

    int cost() {
        return price;
    }

    public String toString() {
        return name() + "=" + cost();
    }
}

class Coffee extends Drink {
    Coffee() {
        super(12);
        System.out.println("Coffee");
    }

    String name() {
        return "coffee";
    }
}

class Latte extends Coffee {
    int cost() {
        return price + 5;
    }

    String name() {
        return "latte";
    }
}

public class Main {
    public static void main(String[] args) {
        Coffee c = new Coffee();
        System.out.println(c);
        Latte l = new Latte();
        System.out.println(l);
    }
}
`,
    },
    steps: [
      { line: 'super(12);', say: { en: 'A subclass constructor first runs the superclass constructor.', ar: 'يشغّل مُنشئ الصنف الفرعي أولًا مُنشئ الصنف الأب باستخدام `super(12)`.' } },
      { line: 'println("Drink " + served)', say: { en: 'You cannot write `new Drink(...)`, but its constructor still runs for every subclass object.', ar: 'لا يمكنك كتابة `new Drink(...)`، لكن مُنشئه يعمل مع كل كائن من صنف فرعي.' } },
      { line: 'println("Coffee")', say: { en: 'Then the rest of the `Coffee` constructor runs.', ar: 'ثم تعمل بقية مُنشئ `Coffee`.' } },
      { line: 'System.out.println(c);', say: { en: '`toString` was written in `Drink` and is inherited.', ar: 'كُتبت `toString` في `Drink` وورثها `Coffee`.' } },
      { line: 'return name() + "=" + cost();', say: { en: 'The object is a `Coffee`, so its `name()` runs. `cost()` comes from `Drink`: 12.', ar: 'الكائن من نوع `Coffee`، لذلك تعمل `name()` الخاصة به. وتأتي `cost()` من `Drink`: القيمة 12.' } },
      { line: 'class Latte extends Coffee', say: { en: '`Latte` has no constructor, so Java adds one that calls `super()`.', ar: 'ليس في `Latte` مُنشئ، لذلك تضيف Java مُنشئًا يستدعي `super()`.' } },
      { line: 'println("Drink " + served)', say: { en: '`served` is static, so it continues to 2.', ar: 'الحقل `served` ثابت (static)، لذلك يستمر العد إلى 2.' } },
      { line: 'println("Coffee")', say: { en: 'The order is always superclass first: `Drink`, then `Coffee`, then `Latte`.', ar: 'الترتيب دائمًا يبدأ بالأب: `Drink` ثم `Coffee` ثم `Latte`.' } },
      { line: 'System.out.println(l);', say: { en: 'The inherited `toString` runs again, this time for a `Latte`.', ar: 'تعمل `toString` الموروثة مرة أخرى، وهذه المرة لكائن `Latte`.' } },
      { line: 'return price + 5;', say: { en: '`Latte` overrides both methods, so its versions run: latte and 12 + 5 = 17.', ar: 'أعاد `Latte` تعريف الدالتين، لذلك تعمل نسختاه: latte و 12 + 5 = 17. راجع `cost()`.' } },
    ],
  },
  {
    id: 't5',
    title: 'Static blocks and field order',
    level: 'exam',
    files: {
      'Main.java': java`
class Config {
    static int loads = 0;
    int id = next();

    static {
        System.out.println("class ready");
        loads = 5;
    }

    Config() {
        System.out.println("object " + id);
    }

    static int next() {
        loads++;
        return loads;
    }
}

public class Main {
    static Config shared;

    public static void main(String[] args) {
        System.out.println("main");
        System.out.println(shared == null);
        Config a = new Config();
        shared = new Config();
        System.out.println(a.id + " " + shared.id);
        System.out.println(a.loads);
    }
}
`,
    },
    steps: [
      { line: 'println("main")', say: { en: '`Config` has not been used yet, so its static block has not run. Declaring a variable does not count as use.', ar: 'لم يُستخدم `Config` بعد، لذلك لم تعمل كتلة static الخاصة به. وتعريف متغير لا يُعد استخدامًا.' } },
      { line: 'println(shared == null)', say: { en: 'A static field also gets a default value, which is `null` here.', ar: 'يحصل الحقل الثابت أيضًا على قيمة ابتدائية وهي هنا `null`.' } },
      { line: 'static int loads = 0;', say: { en: 'The first `new Config()` uses the class, so its static parts run from top to bottom.', ar: 'أول `new Config()` يستخدم الصنف، لذلك تعمل أجزاؤه الثابتة من الأعلى إلى الأسفل.' } },
      { line: 'println("class ready")', say: { en: 'The static block runs once only, before any object is built.', ar: 'تعمل كتلة `static` مرة واحدة فقط قبل بناء أي كائن.' } },
      { line: 'loads = 5;', say: { en: '`loads` is now 5.', ar: 'أصبحت `loads` بقيمة 5.' } },
      { line: 'int id = next();', say: { en: 'Now the object is built. Its field calls `next()`, which makes `loads` 6 and returns 6.', ar: 'الآن يُبنى الكائن. يستدعي حقله الدالة `next()` فتصبح `loads` بقيمة 6 وترجع 6.' } },
      { line: 'println("object " + id)', say: { en: 'The constructor body runs after the fields are ready.', ar: 'يعمل جسم المُنشئ بعد تجهيز الحقول مثل `id`.' } },
      { line: 'int id = next();', say: { en: 'The second object skips the static block and gets 7.', ar: 'الكائن الثاني لا يشغّل كتلة static مرة أخرى، ويأخذ `id` بقيمة 7.' } },
      { line: 'println("object " + id)', say: { en: 'It prints its own id.', ar: 'يطبع `id` الخاص به.' } },
      { line: 'a.id + " " + shared.id', say: { en: 'Each object kept its own `id`.', ar: 'احتفظ كل كائن بقيمة `id` الخاصة به.' } },
      { line: 'println(a.loads)', say: { en: 'It is written through `a`, but `loads` belongs to the class: 7. `Config.loads` is the clearer way to write it.', ar: 'كُتب عبر `a` لكن `loads` يخص الصنف: القيمة 7. والأوضح كتابة `Config.loads`.' } },
    ],
  },
]
