import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'Inheritance lets a new class start from an existing one. You write only what is different. The existing class is the superclass, and the new one is the subclass.',
    ar: 'تتيح الوراثة لصنف جديد أن يبدأ من صنف موجود، فتكتب الاختلاف فقط. الصنف الموجود هو الأب (superclass)، والجديد هو الابن (subclass).',
  },
  sections: [
    {
      title: 'extends gives you everything the superclass has',
      body: {
        en: '`class Car extends Vehicle` means a car is a vehicle. A `Car` object has the fields and methods of `Vehicle` and also its own. The other direction does not work: a `Vehicle` knows nothing about `Car`.',
        ar: 'تعني `class Car extends Vehicle` أن السيارة مركبة. كائن `Car` يملك حقول `Vehicle` ودواله ومعها ما يخصه. والعكس غير صحيح: لا يعرف `Vehicle` شيئًا عن `Car`.',
      },
      code: java`
class Vehicle {
    int speed = 0;

    void accelerate(int by) {
        speed += by;
    }
}

class Car extends Vehicle {
    int doors = 4;
}

public class Main {
    public static void main(String[] args) {
        Car c = new Car();
        c.accelerate(60);
        System.out.println(c.speed + " " + c.doors);
    }
}
`,
    },
    {
      title: 'Private fields are there, but out of reach',
      body: {
        en: 'A subclass object still contains the private fields of its superclass. The code of the subclass cannot use them by name. It goes through the public methods, such as a getter.',
        ar: 'يحتوي كائن الصنف الابن على الحقول الخاصة `private` للأب. لكن كود الابن لا يستطيع استخدامها بالاسم، بل يمر عبر الدوال العامة مثل getter.',
      },
      code: java`
class Person {
    private String name = "Lama";

    public String getName() {
        return name;
    }
}

class Student extends Person {
    String card() {
        return "Student: " + getName();
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Student().card());
    }
}
`,
    },
    {
      title: 'super(...) builds the superclass part first',
      body: {
        en: 'Constructors are not inherited. The first line of a subclass constructor calls one from the superclass with `super(...)`. If you leave it out, Java adds `super()` without arguments. The superclass part is always finished first.',
        ar: 'لا تورث المُنشئات. السطر الأول في مُنشئ الابن يستدعي مُنشئ الأب باستخدام `super(...)`. وإذا لم تكتبه تضيف Java الاستدعاء `super()` بدون قيم. ويكتمل جزء الأب أولًا دائمًا.',
      },
      code: java`
class Person {
    private String name;

    Person(String name) {
        this.name = name;
        System.out.println("Person ready");
    }
}

class Student extends Person {
    private int id;

    Student(String name, int id) {
        super(name);
        this.id = id;
        System.out.println("Student ready");
    }
}

public class Main {
    public static void main(String[] args) {
        new Student("Omar", 7);
    }
}
`,
    },
    {
      title: 'super.method() reuses the old version',
      body: {
        en: 'When you override a method, `super.price()` still runs the version from the superclass. Use it to add to the old result, not to copy its code.',
        ar: 'عندما تعيد تعريف دالة، تشغّل `super.price()` نسخة الأب. استخدمها لتضيف إلى النتيجة القديمة بدل نسخ الكود.',
      },
      code: java`
class Pizza {
    double price() {
        return 30;
    }
}

class CheesePizza extends Pizza {
    @Override
    double price() {
        return super.price() + 5;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new CheesePizza().price());
    }
}
`,
    },
    {
      title: 'Object is at the top of every class',
      body: {
        en: 'A class without `extends` extends `Object`. That is why every object has `toString()` and `equals()`. Until you override them, `toString()` gives the class name with a code, and `equals()` is true only for the same object.',
        ar: 'الصنف الذي بلا `extends` يرث من `Object`. لذلك يملك كل كائن `toString()` و`equals()`. وقبل أن تعيد تعريفهما تعطي `toString()` اسم الصنف مع رمز، وتكون `equals()` صحيحة للكائن نفسه فقط.',
      },
      code: java`
class Key {
    int number = 3;
}

public class Main {
    public static void main(String[] args) {
        Key a = new Key();
        Key b = new Key();
        System.out.println(a.toString().startsWith("Key@"));
        System.out.println(a.equals(b));
        System.out.println(a.equals(a));
    }
}
`,
    },
    {
      title: '"Is a" or "has a"?',
      body: {
        en: 'Say the sentence. "A manager is an employee" sounds right, so `Manager extends Employee`. "A car is an engine" is wrong: a car has an engine, so `Car` gets a field of type `Engine`. A class can extend only one class.',
        ar: 'قل الجملة. "المدير موظف" صحيحة، إذن `Manager extends Employee`. أما "السيارة محرك" فخطأ: السيارة تملك محركًا، إذن يأخذ `Car` حقلًا من نوع `Engine`. ويرث الصنف من صنف واحد فقط.',
      },
    },
  ],
  example: {
    title: 'A phone is a device',
    files: {
      'Device.java': java`
public class Device {
    private String brand;
    private int battery = 100;

    public Device(String brand) {
        this.brand = brand;
    }

    public int getBattery() {
        return battery;
    }

    public void use(int minutes) {
        battery = Math.max(0, battery - minutes / 10);
    }

    @Override
    public String toString() {
        return brand + " " + battery + "%";
    }
}
`,
      'Phone.java': java`
public class Phone extends Device {
    private int calls = 0;

    public Phone(String brand) {
        super(brand);
    }

    public void call(int minutes) {
        calls++;
        use(minutes * 2);
    }

    @Override
    public String toString() {
        return super.toString() + ", calls: " + calls;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        Device radio = new Device("Sony");
        Phone phone = new Phone("Nova");
        radio.use(95);
        phone.use(95);
        phone.call(30);
        System.out.println(radio);
        System.out.println(phone);
        System.out.println(phone.getBattery());
    }
}
`,
    },
    notes: {
      en: '`Phone` never mentions `battery`, because that field is private in `Device`. It changes it through the inherited `use`. `toString` starts with the text from `super.toString()` and adds the calls. `radio.call(5)` would not compile, because a `Device` has no `call`.',
      ar: 'لا يذكر `Phone` الحقل `battery` لأنه خاص في `Device`، بل يغيّره عبر الدالة الموروثة `use`. وتبدأ `toString` بنص `super.toString()` ثم تضيف المكالمات. أما `radio.call(5)` فلا تترجم لأن `Device` لا يملك `call`.',
    },
  },
  mistakes: [
    {
      wrong: java`
class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }
}

class Dog extends Animal {
    Dog(String name) {
        this.name = name;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Dog("Rex").name);
    }
}
`,
      right: java`
class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Dog("Rex").name);
    }
}
`,
      result: 'does not compile',
      why: {
        en: 'Java adds `super()` to the `Dog` constructor, but `Animal` has only a constructor with a `String`. Call it yourself with `super(name)`.',
        ar: 'تضيف Java الاستدعاء `super()` إلى مُنشئ `Dog`، لكن `Animal` لا يملك إلا مُنشئًا يأخذ `String`. استدعه بنفسك باستخدام `super(name)`.',
      },
    },
    {
      wrong: java`
class Game {
    double price() {
        return 200;
    }
}

class SaleGame extends Game {
    @Override
    double price() {
        return price() / 2;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new SaleGame().price());
    }
}
`,
      right: java`
class Game {
    double price() {
        return 200;
    }
}

class SaleGame extends Game {
    @Override
    double price() {
        return super.price() / 2;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new SaleGame().price());
    }
}
`,
      result: 'crashes',
      why: {
        en: 'Without `super.`, `price()` calls itself again and again until Java stops with `StackOverflowError`.',
        ar: 'بدون `super.` تستدعي `price()` نفسها مرة بعد مرة حتى تتوقف Java بخطأ `StackOverflowError`.',
      },
    },
    {
      wrong: java`
class Player {
    private int lives = 3;

    int getLives() {
        return lives;
    }
}

class ProPlayer extends Player {
    private int lives = 5;
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new ProPlayer().getLives());
    }
}
`,
      right: java`
class Player {
    private int lives;

    Player(int lives) {
        this.lives = lives;
    }

    int getLives() {
        return lives;
    }
}

class ProPlayer extends Player {
    ProPlayer() {
        super(5);
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new ProPlayer().getLives());
    }
}
`,
      result: 'wrong output',
      why: {
        en: 'Fields are not overridden. The second `lives` is a new field, and `getLives()` in `Player` still reads the first one. Pass the value to the superclass instead.',
        ar: 'الحقول لا يعاد تعريفها. `lives` الثاني حقل جديد، وما زالت `getLives()` في `Player` تقرأ الأول. مرر القيمة إلى الأب بدلًا من ذلك.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
class Vehicle {
    Vehicle() {
        System.out.print("V");
    }
}

class Car extends Vehicle {
    Car() {
        System.out.print("C");
    }
}

class Taxi extends Car {
    Taxi() {
        System.out.print("T");
    }
}

public class Main {
    public static void main(String[] args) {
        new Taxi();
    }
}
`,
      options: ['TCV', 'VCT', 'T', 'CT'],
      answer: 1,
      proof: 'output',
      why: {
        en: 'Each constructor starts with a hidden `super()`. So the top class finishes first, then `Car`, then `Taxi`.',
        ar: 'يبدأ كل مُنشئ باستدعاء مخفي `super()`. لذلك ينتهي الصنف الأعلى أولًا ثم `Car` ثم `Taxi`.',
      },
    },
    {
      id: 'c2',
      prompt: 'Which pair should use inheritance?',
      options: ['Engine extends Car', 'Person extends Teacher', 'Teacher extends Person', 'Classroom extends Student'],
      answer: 2,
      why: {
        en: 'A teacher is a person. Not every person is a teacher, a car has an engine, and a classroom has students.',
        ar: 'المعلم شخص. لكن ليس كل شخص معلمًا، والسيارة تملك محركًا، والفصل يحتوي على طلاب.',
      },
    },
    {
      id: 'c3',
      prompt: 'Why does this fail to compile?',
      code: java`
class Account {
    private double balance = 50;
}

class Savings extends Account {
    double withInterest() {
        return balance * 1.05;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Savings().withInterest());
    }
}
`,
      options: ['balance is private in Account', 'Savings has no constructor', 'Private fields are not part of a Savings object', 'super(balance) is missing'],
      answer: 0,
      proof: 'does not compile',
      why: {
        en: 'The object contains `balance`, but only code inside `Account` may use the name. Add `getBalance()` to `Account`.',
        ar: 'يحتوي الكائن على `balance`، لكن الكود داخل `Account` فقط يستطيع استخدام هذا الاسم. أضف `getBalance()` إلى `Account`.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
class Coffee {
    int price() {
        return 10;
    }
}

class Latte extends Coffee {
    @Override
    int price() {
        return super.price() + 4;
    }
}

class BigLatte extends Latte {
    @Override
    int price() {
        return super.price() * 2;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new BigLatte().price());
    }
}
`,
    options: ['20', '24', '28', '14'],
    answer: 2,
    proof: 'output',
    why: {
      en: 'In `BigLatte`, `super.price()` means the version in `Latte`, which gives 10 + 4 = 14. Then 14 * 2 = 28.',
      ar: 'في `BigLatte` تعني `super.price()` النسخة الموجودة في `Latte`، وهي تعطي 10 + 4 = 14. ثم 14 * 2 = 28.',
    },
  },
  {
    id: 'q2',
    prompt: 'Why does this fail to compile?',
    code: java`
class Shape {
    private String color;

    Shape(String color) {
        this.color = color;
    }
}

class Circle extends Shape {
    double radius = 1;
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Circle().radius);
    }
}
`,
    options: [
      'Circle must override something',
      'color must be public',
      'radius needs a getter',
      'Circle gets a hidden super(), but Shape needs a String',
    ],
    answer: 3,
    proof: 'does not compile',
    why: {
      en: 'Java gives `Circle` a default constructor that calls `super()`. `Shape` has no constructor without parameters, so `Circle` needs its own with `super("red")`, for example.',
      ar: 'تعطي Java الصنف `Circle` مُنشئًا افتراضيًا يستدعي `super()`. لكن `Shape` لا يملك مُنشئًا بلا معاملات، لذلك يحتاج `Circle` إلى مُنشئ خاص فيه مثلًا `super("red")`.',
    },
  },
  {
    id: 'q3',
    prompt: 'What does every Java class inherit from Object?',
    options: ['A main method', 'toString() and equals()', 'A getter for each field', 'A name field'],
    answer: 1,
    why: {
      en: 'All classes extend `Object` directly or indirectly, so all objects have `toString()`, `equals()`, `getClass()` and a few more.',
      ar: 'ترث كل الأصناف من `Object` مباشرة أو بشكل غير مباشر، لذلك تملك كل الكائنات `toString()` و`equals()` و`getClass()` وغيرها.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does this print?',
    code: java`
class Coin {
    int value;

    Coin(int value) {
        this.value = value;
    }
}

public class Main {
    public static void main(String[] args) {
        Coin a = new Coin(5);
        Coin b = new Coin(5);
        Coin c = a;
        System.out.println(a.equals(b) + " " + a.equals(c));
    }
}
`,
    options: ['true true', 'true false', 'false true', 'false false'],
    answer: 2,
    proof: 'output',
    why: {
      en: '`Coin` does not override `equals`, so the version from `Object` runs. It asks only whether both names mean the same object.',
      ar: 'لا يعيد `Coin` تعريف `equals`، لذلك تعمل نسخة `Object`. وهي تسأل فقط هل يشير الاسمان إلى الكائن نفسه.',
    },
  },
  {
    id: 'q5',
    prompt: 'What does this print?',
    code: java`
class Robot {
    String job() {
        return "nothing";
    }

    void greet() {
        System.out.println("I do " + job());
    }
}

class Chef extends Robot {
    @Override
    String job() {
        return "cooking";
    }
}

public class Main {
    public static void main(String[] args) {
        new Chef().greet();
    }
}
`,
    options: ['I do cooking', 'I do nothing', 'I do nothing cooking', 'I do null'],
    answer: 0,
    proof: 'output',
    why: {
      en: '`greet` is written in `Robot`, but the object is a `Chef`. The call `job()` always starts at the class of the real object.',
      ar: 'كُتبت `greet` في `Robot` لكن الكائن من `Chef`. والاستدعاء `job()` يبدأ دائمًا من صنف الكائن الحقيقي.',
    },
  },
  {
    id: 'q6',
    prompt: 'Why does this fail to compile in Java 8?',
    code: java`
class Card {
    int number;

    Card(int number) {
        this.number = number;
    }
}

class GiftCard extends Card {
    GiftCard(int number) {
        System.out.println("new gift card");
        super(number);
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new GiftCard(8).number);
    }
}
`,
    options: ['number is not private', 'super(...) must be the first line', 'GiftCard must repeat the number field', 'A constructor cannot print'],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: 'The superclass part must be ready before anything else. Move `super(number);` above the `println`.',
      ar: 'يجب أن يكتمل جزء الأب قبل أي شيء آخر. انقل `super(number);` إلى ما قبل `println`.',
    },
  },
  {
    id: 'q7',
    prompt: 'What does this print?',
    code: java`
class Counter {
    private int count = 0;

    void add() {
        count++;
    }

    int getCount() {
        return count;
    }
}

class DoubleCounter extends Counter {
    @Override
    void add() {
        super.add();
        super.add();
    }

    void addMore() {
        add();
        super.add();
    }
}

public class Main {
    public static void main(String[] args) {
        DoubleCounter d = new DoubleCounter();
        d.addMore();
        d.add();
        System.out.println(d.getCount());
    }
}
`,
    options: ['3', '4', '6', '5'],
    answer: 3,
    proof: 'output',
    why: {
      en: '`add()` in `DoubleCounter` counts 2 and `super.add()` counts 1. So `addMore()` gives 3, and the last `add()` gives 2 more.',
      ar: 'تعد `add()` في `DoubleCounter` اثنين، وتعد `super.add()` واحدًا. لذلك تعطي `addMore()` القيمة 3، وتضيف `add()` الأخيرة 2.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'The superclass part first',
    level: 'easy',
    files: {
      'Main.java': java`
class Animal {
    private String name;

    Animal(String name) {
        this.name = name;
        System.out.println("Animal " + name);
    }

    String getName() {
        return name;
    }
}

class Cat extends Animal {
    private int lives = 9;

    Cat(String name) {
        super(name);
        System.out.println("Cat " + lives);
        lives--;
    }

    int getLives() {
        return lives;
    }
}

public class Main {
    public static void main(String[] args) {
        Cat c = new Cat("Mishmish");
        System.out.println(c.getName() + " " + c.getLives());
    }
}
`,
    },
    steps: [
      { line: 'Cat c = new Cat("Mishmish");', say: { en: 'This calls the `Cat` constructor.', ar: 'يستدعي هذا السطر مُنشئ `Cat`.' } },
      { line: 'super(name);', say: { en: 'Before anything else, the `Animal` part is built.', ar: 'قبل أي شيء آخر يُبنى جزء `Animal`.' } },
      { line: 'this.name = name;', say: { en: 'The private field `name` gets its value inside `Animal`.', ar: 'يأخذ الحقل الخاص `name` قيمته داخل `Animal`.' } },
      { line: 'println("Animal " + name)', say: { en: 'So the `Animal` line is printed first.', ar: 'لذلك يُطبع سطر `Animal` أولًا.' } },
      { line: 'private int lives = 9;', say: { en: 'Only now do the fields of `Cat` get their values.', ar: 'الآن فقط تأخذ حقول `Cat` قيمها.' } },
      { line: 'println("Cat " + lives)', say: { en: 'The rest of the `Cat` constructor runs with `lives` at 9.', ar: 'تعمل بقية مُنشئ `Cat` والحقل `lives` يساوي 9.' } },
      { line: 'lives--;', say: { en: '`lives` becomes 8.', ar: 'يصبح `lives` بقيمة 8.' } },
      { line: 'println(c.getName()', say: { en: '`getName()` is inherited and `getLives()` is its own. Both work on the same object.', ar: 'الدالة `getName()` موروثة و`getLives()` خاصة به. وكلتاهما تعملان على الكائن نفسه.' } },
    ],
  },
  {
    id: 't2',
    title: 'Old method, new total',
    level: 'medium',
    files: {
      'Main.java': java`
class Ticket {
    private int price;

    Ticket(int price) {
        this.price = price;
    }

    int total() {
        return price;
    }

    String info() {
        return "Total " + total();
    }
}

class VipTicket extends Ticket {
    private int lounge = 50;

    VipTicket(int price) {
        super(price * 2);
    }

    @Override
    int total() {
        return super.total() + lounge;
    }

    @Override
    String info() {
        return "VIP. " + super.info();
    }
}

public class Main {
    public static void main(String[] args) {
        Ticket a = new Ticket(100);
        VipTicket b = new VipTicket(100);
        System.out.println(a.info());
        System.out.println(b.info());
    }
}
`,
    },
    steps: [
      { line: 'Ticket a = new Ticket(100);', say: { en: 'A normal ticket with price 100.', ar: 'تذكرة عادية `Ticket` بسعر 100.' } },
      { line: 'super(price * 2);', say: { en: 'The VIP ticket passes 200 to `Ticket`. That is what the private field stores.', ar: 'تمرر تذكرة VIP القيمة 200 إلى `Ticket`، وهي ما يخزنه الحقل الخاص.' } },
      { line: 'println(a.info())', say: { en: '`a` is a plain `Ticket`, so only the methods of `Ticket` run.', ar: 'الكائن `a` من `Ticket` فقط، لذلك تعمل دوال `Ticket` وحدها.' } },
      { line: 'return price;', say: { en: '`total()` returns 100.', ar: 'ترجع `total()` القيمة 100.' } },
      { line: 'return "VIP. " + super.info();', say: { en: 'For `b`, the new `info()` runs. It asks the old version for the rest of the text.', ar: 'مع `b` تعمل `info()` الجديدة، وتطلب بقية النص من النسخة القديمة.' } },
      { line: 'return "Total " + total();', say: { en: 'We are in `Ticket`, but the object is a `VipTicket`. So `total()` means the new version.', ar: 'نحن في `Ticket` لكن الكائن من `VipTicket`. لذلك تعني `total()` النسخة الجديدة.' } },
      { line: 'return super.total() + lounge;', say: { en: 'The new version starts with the old one and adds 50.', ar: 'تبدأ النسخة الجديدة بالقديمة `super.total()` ثم تضيف 50.' } },
      { line: 'return price;', say: { en: 'The old version returns 200, so the total is 250.', ar: 'ترجع النسخة القديمة `price` وهي 200، فيصبح المجموع 250.' } },
    ],
  },
  {
    id: 't3',
    title: 'The hidden super()',
    level: 'medium',
    files: {
      'Main.java': java`
class Shape {
    private String color = "gray";

    Shape() {
    }

    Shape(String color) {
        this.color = color;
    }

    @Override
    public String toString() {
        return "in " + color;
    }
}

class Circle extends Shape {
    private int radius;

    Circle(int radius) {
        this.radius = radius;
    }

    Circle(String color, int radius) {
        super(color);
        this.radius = radius;
    }

    @Override
    public String toString() {
        return "circle " + radius + " " + super.toString();
    }
}

class Dot extends Circle {
    Dot() {
        super("pink", 1);
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Circle(4));
        System.out.println(new Dot());
    }
}
`,
    },
    steps: [
      { line: 'println(new Circle(4))', say: { en: 'One number, so the first `Circle` constructor is used.', ar: 'قيمة واحدة، لذلك يُستخدم مُنشئ `Circle` الأول.' } },
      { line: 'Circle(int radius) {', say: { en: 'There is no `super` line here, so Java calls `super()`.', ar: 'لا يوجد سطر `super` هنا، لذلك تستدعي Java `super()`.' } },
      { line: 'private String color = "gray";', say: { en: '`Shape()` has an empty body, but the field still gets its start value.', ar: 'جسم `Shape()` فارغ، لكن الحقل يأخذ قيمته الابتدائية.' } },
      { line: 'this.radius = radius;', nth: 1, say: { en: 'Then the circle stores its radius, 4.', ar: 'ثم تخزن الدائرة نصف القطر `radius` وهو 4.' } },
      { line: 'return "circle "', say: { en: '`println` calls the `toString` of the real object.', ar: 'تستدعي `println` الدالة `toString` الخاصة بالكائن الحقيقي.' } },
      { line: 'return "in " + color;', say: { en: '`super.toString()` adds the color. `Circle` could not read it directly.', ar: 'تضيف `super.toString()` اللون. ولا يستطيع `Circle` قراءته مباشرة.' } },
      { line: 'super("pink", 1);', say: { en: '`Dot` has no fields. It only picks values for the circle.', ar: 'لا يملك `Dot` حقولًا، بل يختار القيم للدائرة فقط.' } },
      { line: 'super(color);', say: { en: 'The circle passes the color up once more.', ar: 'تمرر الدائرة اللون إلى الأعلى مرة أخرى عبر `super(color)`.' } },
      { line: 'this.color = color;', say: { en: 'The color was gray for a moment. Now it is pink.', ar: 'كان اللون gray للحظة، والآن أصبح `color` بقيمة pink.' } },
      { line: 'this.radius = radius;', nth: 2, say: { en: 'The radius is 1.', ar: 'نصف القطر `radius` هو 1.' } },
      { line: 'return "circle "', say: { en: '`Dot` has no `toString`, so Java uses the nearest one above it, in `Circle`.', ar: 'لا يملك `Dot` الدالة `toString`، لذلك تستخدم Java أقرب نسخة فوقه وهي في `Circle`.' } },
    ],
  },
  {
    id: 't4',
    title: 'Two fields with one name',
    level: 'exam',
    files: {
      'Main.java': java`
class Base {
    int value = 1;

    int getValue() {
        return value;
    }

    void grow() {
        value += 10;
    }
}

class Extra extends Base {
    int value = 5;

    void change() {
        value++;
        super.value++;
        grow();
    }
}

public class Main {
    public static void main(String[] args) {
        Extra e = new Extra();
        System.out.println(e.value + " " + e.getValue());
        e.change();
        System.out.println(e.value + " " + e.getValue());
    }
}
`,
    },
    steps: [
      { line: 'int value = 1;', say: { en: 'The `Base` part of the object has its own `value`.', ar: 'جزء `Base` من الكائن له `value` خاص به.' } },
      { line: 'int value = 5;', say: { en: '`Extra` adds a second field with the same name. Now the object holds both.', ar: 'يضيف `Extra` حقلًا ثانيًا بالاسم نفسه `value`. أصبح في الكائن حقلان.' } },
      { line: 'println(e.value', nth: 1, say: { en: '`e` is declared as `Extra`, so `e.value` is 5.', ar: 'المتغير `e` معرّف من نوع `Extra`، لذلك `e.value` هي 5.' } },
      { line: 'return value;', say: { en: 'This code is in `Base`. It only knows the first field, which is 1.', ar: 'هذا الكود في `Base` ولا يعرف إلا الحقل الأول وقيمته 1.' } },
      { line: 'value++;', nth: 1, say: { en: 'In `Extra`, `value` means its own field: 6.', ar: 'في `Extra` يعني `value` الحقل الخاص به: 6.' } },
      { line: 'super.value++;', say: { en: '`super.value` is the field from `Base`: 2.', ar: 'أما `super.value` فهو حقل `Base`: 2.' } },
      { line: 'value += 10;', say: { en: '`grow` is written in `Base`, so it changes the `Base` field: 12.', ar: 'كُتبت `grow` في `Base`، لذلك تغيّر حقل `Base`: 12.' } },
      { line: 'println(e.value', nth: 2, say: { en: '6 from `Extra` and 12 from `Base`. Real code should never use the same name twice.', ar: 'القيمة 6 من `Extra` والقيمة 12 من `Base`. وفي الكود الحقيقي لا تكرر اسم الحقل أبدًا.' } },
    ],
  },
  {
    id: 't5',
    title: 'Every withdrawal has a fee',
    level: 'exam',
    files: {
      'Main.java': java`
class Account {
    private int balance;

    Account(int balance) {
        this.balance = balance;
    }

    int getBalance() {
        return balance;
    }

    boolean withdraw(int amount) {
        if (amount > balance) {
            return false;
        }
        balance -= amount;
        return true;
    }
}

class FeeAccount extends Account {
    private int fees = 0;

    FeeAccount(int balance) {
        super(balance);
    }

    @Override
    boolean withdraw(int amount) {
        if (super.withdraw(amount + 2)) {
            fees += 2;
            return true;
        }
        return false;
    }

    int getFees() {
        return fees;
    }
}

public class Main {
    public static void main(String[] args) {
        FeeAccount f = new FeeAccount(100);
        int[] amounts = {50, 47, 46};
        for (int a : amounts) {
            System.out.println(a + " " + f.withdraw(a));
        }
        System.out.println(f.getBalance() + " " + f.getFees());
    }
}
`,
    },
    steps: [
      { line: 'super(balance);', say: { en: 'The balance of 100 is stored in `Account`.', ar: 'يُخزن الرصيد 100 في `Account`.' } },
      { line: 'if (super.withdraw(amount + 2)) {', say: { en: 'For 50, the old method is asked for 52.', ar: 'عند سحب 50 يُطلب من الدالة القديمة `super.withdraw` مبلغ 52.' } },
      { line: 'balance -= amount;', say: { en: '52 is not more than 100, so the balance becomes 48.', ar: 'المبلغ 52 ليس أكبر من 100، فيصبح `balance` بقيمة 48.' } },
      { line: 'fees += 2;', say: { en: 'The withdrawal worked, so the fee is counted.', ar: 'نجح السحب، لذلك تُحسب الرسوم في `fees`.' } },
      { line: 'if (super.withdraw(amount + 2)) {', say: { en: 'For 47, it asks for 49.', ar: 'عند سحب 47 يُطلب من `super.withdraw` مبلغ 49.' } },
      { line: 'return false;', nth: 1, say: { en: '49 is more than 48. Nothing changes in `Account`.', ar: 'المبلغ 49 أكبر من 48، فلا يتغير شيء في `Account`.' } },
      { line: 'return false;', nth: 2, say: { en: 'The new method also returns false and adds no fee.', ar: 'ترجع الدالة الجديدة `false` أيضًا ولا تضيف رسومًا.' } },
      { line: 'balance -= amount;', say: { en: 'For 46, it takes 48. That is exactly the balance, so 0 is left.', ar: 'عند سحب 46 يؤخذ 48، وهو الرصيد تمامًا، فيبقى `balance` بقيمة 0.' } },
      { line: 'fees += 2;', say: { en: 'The second fee makes 4.', ar: 'الرسوم الثانية تجعل `fees` بقيمة 4.' } },
      { line: 'println(f.getBalance()', say: { en: 'Balance 0, fees 4.', ar: 'الرصيد 0 والرسوم `fees` هي 4.' } },
    ],
  },
]
