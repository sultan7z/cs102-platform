import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'Polymorphism means one call and many behaviours: the object decides what happens. Interfaces take this further. They let classes from different families promise the same methods.',
    ar: 'تعدد الأشكال (polymorphism) يعني استدعاءً واحدًا وسلوكيات كثيرة: الكائن هو من يقرر. وتوسّع الواجهات (interfaces) هذه الفكرة، فتتيح لأصناف من عائلات مختلفة أن تَعِد بالدوال نفسها.',
  },
  sections: [
    {
      title: 'Upcasting is free, downcasting is a claim',
      body: {
        en: 'Going up to the superclass happens by itself: `Animal a = new Dog();`. Going down needs a cast: `Dog d = (Dog) a;`. The compiler believes your claim, but Java checks it while running. If the object is not a `Dog`, you get a `ClassCastException`. A cast never changes the object.',
        ar: 'الصعود إلى الأب (upcasting) يحدث تلقائيًا: `Animal a = new Dog();`. أما النزول (downcasting) فيحتاج إلى تحويل: `Dog d = (Dog) a;`. يصدّقك المترجم لكن Java تتحقق أثناء التشغيل. إذا لم يكن الكائن `Dog` يظهر `ClassCastException`. والتحويل لا يغيّر الكائن أبدًا.',
      },
      code: java`
class Animal {
}

class Dog extends Animal {
    void bark() {
        System.out.println("Woof");
    }
}

public class Main {
    public static void main(String[] args) {
        Animal a = new Dog();
        Dog d = (Dog) a;
        d.bark();
        System.out.println(a == d);
    }
}
`,
    },
    {
      title: 'getClass() gives the exact class',
      body: {
        en: '`instanceof` is also true for subclasses. `a.getClass()` returns only the real class of the object. Use `getClass() == other.getClass()` when both objects must have exactly the same type, and `getClass().getSimpleName()` for the name.',
        ar: 'تكون `instanceof` صحيحة مع الأبناء أيضًا. أما `a.getClass()` فترجع الصنف الحقيقي للكائن فقط. استخدم `getClass() == other.getClass()` عندما يجب أن يتطابق النوعان تمامًا، و`getClass().getSimpleName()` للحصول على الاسم.',
      },
      code: java`
class Animal {
}

class Dog extends Animal {
}

public class Main {
    public static void main(String[] args) {
        Animal a = new Dog();
        Animal b = new Animal();
        System.out.println(a.getClass().getSimpleName());
        System.out.println(a instanceof Animal);
        System.out.println(a.getClass() == b.getClass());
    }
}
`,
    },
    {
      title: 'Abstract methods force every subclass to answer',
      body: {
        en: 'An `abstract` method has no body. Every normal subclass must override it, or it does not compile. You cannot create an object of an abstract class, but you can use it as a variable type.',
        ar: 'الدالة `abstract` ليس لها جسم. ويجب على كل صنف ابن عادي أن يعيد تعريفها وإلا فلن يُترجم. لا يمكنك إنشاء كائن من صنف مجرد، لكن يمكنك استخدامه نوعًا للمتغير.',
      },
      code: java`
abstract class Payment {
    protected double amount;

    Payment(double amount) {
        this.amount = amount;
    }

    abstract double fee();

    double total() {
        return amount + fee();
    }
}

class CardPayment extends Payment {
    CardPayment(double amount) {
        super(amount);
    }

    @Override
    double fee() {
        return amount * 0.02;
    }
}

public class Main {
    public static void main(String[] args) {
        Payment p = new CardPayment(100);
        System.out.println(p.total());
    }
}
`,
    },
    {
      title: 'An interface is a promise',
      body: {
        en: 'An interface lists methods without saying how they work. A class says `implements` and must write them all as `public`. A class can extend only one class, but it can implement many interfaces. An interface can also have constants, and `default` methods with a body.',
        ar: 'تسرد الواجهة (interface) الدوال ولا تقول كيف تعمل. ويكتب الصنف `implements` ثم يجب أن يكتبها كلها `public`. يرث الصنف من صنف واحد فقط لكنه ينفذ واجهات كثيرة. وقد تحتوي الواجهة على ثوابت وعلى دوال `default` لها جسم.',
      },
      code: java`
interface Chargeable {
    int FULL = 100;

    int level();

    default boolean isFull() {
        return level() == FULL;
    }
}

class Watch implements Chargeable {
    @Override
    public int level() {
        return 100;
    }
}

class Bike implements Chargeable {
    @Override
    public int level() {
        return 35;
    }
}

public class Main {
    public static void main(String[] args) {
        Chargeable[] all = {new Watch(), new Bike()};
        for (Chargeable c : all) {
            System.out.println(c.level() + " " + c.isFull());
        }
    }
}
`,
    },
    {
      title: 'Comparable: the natural order of a class',
      body: {
        en: 'A class that implements `Comparable<T>` writes `compareTo`. The result is negative if this object comes first, 0 if both are equal, and positive if it comes later. Then `Arrays.sort` can sort an array of it. Use `Integer.compare(a, b)` or `Double.compare(a, b)` instead of subtracting.',
        ar: 'الصنف الذي ينفذ `Comparable<T>` يكتب `compareTo`. تكون النتيجة سالبة إذا جاء هذا الكائن أولًا، و0 عند التساوي، وموجبة إذا جاء بعده. عندها تستطيع `Arrays.sort` ترتيب مصفوفة منه. استخدم `Integer.compare(a, b)` أو `Double.compare(a, b)` بدل الطرح.',
      },
      code: java`
import java.util.Arrays;

class Player implements Comparable<Player> {
    String name;
    int score;

    Player(String name, int score) {
        this.name = name;
        this.score = score;
    }

    @Override
    public int compareTo(Player other) {
        return Integer.compare(score, other.score);
    }

    @Override
    public String toString() {
        return name + " " + score;
    }
}

public class Main {
    public static void main(String[] args) {
        Player[] team = {
            new Player("Saad", 30), new Player("Ali", 12)
        };
        Arrays.sort(team);
        System.out.println(Arrays.toString(team));
    }
}
`,
    },
    {
      title: 'Comparator: any other order',
      body: {
        en: 'A `Comparator<T>` is a separate object with one method, `compare(a, b)`. Pass it to `Arrays.sort(array, comparator)`. That way one class can have many orders. For the opposite order, swap `a` and `b`.',
        ar: 'المقارن `Comparator<T>` كائن منفصل له دالة واحدة `compare(a, b)`. مرره إلى `Arrays.sort(array, comparator)`. بهذا يكون للصنف الواحد أكثر من ترتيب. وللترتيب العكسي بدّل بين `a` و`b`.',
      },
      code: java`
import java.util.Arrays;
import java.util.Comparator;

class ByLength implements Comparator<String> {
    @Override
    public int compare(String a, String b) {
        return Integer.compare(a.length(), b.length());
    }
}

public class Main {
    public static void main(String[] args) {
        String[] words = {"banana", "fig", "date"};
        Arrays.sort(words, new ByLength());
        System.out.println(Arrays.toString(words));
    }
}
`,
    },
    {
      title: 'SAM interfaces and a first look at lambdas',
      body: {
        en: 'SAM means single abstract method. `Comparator` is one, because only `compare` must be written. For a SAM interface, Java 8 accepts a lambda in place of a whole class: `(a, b) -> a.length() - b.length()`. The parameters stand before the arrow, the result after it.',
        ar: 'تعني SAM واجهة لها دالة مجردة واحدة. و`Comparator` منها لأن `compare` وحدها يجب كتابتها. مع هذه الواجهات تقبل Java 8 تعبير lambda بدل صنف كامل: `(a, b) -> a.length() - b.length()`. المعاملات قبل السهم والنتيجة بعده.',
      },
      code: java`
interface Discount {
    double apply(double price);
}

public class Main {
    static void show(double price, Discount d) {
        System.out.println(d.apply(price));
    }

    public static void main(String[] args) {
        show(80, p -> p / 2);
        show(80, p -> p - 10);
    }
}
`,
    },
  ],
  example: {
    title: 'Rooms and cars that can be rented',
    files: {
      'Rentable.java': java`
public interface Rentable {
    double pricePerDay();

    String label();

    default double priceFor(int days) {
        double total = days * pricePerDay();
        return days >= 7 ? total * 0.8 : total;
    }
}
`,
      'Room.java': java`
public class Room implements Rentable {
    private int number;
    private int beds;

    public Room(int number, int beds) {
        this.number = number;
        this.beds = beds;
    }

    @Override
    public double pricePerDay() {
        return 100 + beds * 50;
    }

    @Override
    public String label() {
        return "Room " + number;
    }
}
`,
      'RentalCar.java': java`
public class RentalCar implements Rentable {
    private String model;

    public RentalCar(String model) {
        this.model = model;
    }

    @Override
    public double pricePerDay() {
        return 120;
    }

    @Override
    public String label() {
        return model;
    }
}
`,
      'Main.java': java`
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        Rentable[] offers = {
            new Room(12, 2), new RentalCar("Elantra"), new Room(3, 1)
        };
        Arrays.sort(offers, (a, b) ->
                Double.compare(a.pricePerDay(), b.pricePerDay()));
        for (Rentable r : offers) {
            System.out.println(r.label() + ": " + r.priceFor(2)
                    + ", a week " + r.priceFor(7));
        }
    }
}
`,
    },
    notes: {
      en: '`Room` and `RentalCar` share no superclass except `Object`, but both are `Rentable`, so one array can hold them. `priceFor` is written once in the interface. The lambda in `Arrays.sort` is a `Comparator` that puts the cheapest first.',
      ar: 'لا يجمع `Room` و`RentalCar` أب مشترك غير `Object`، لكن كليهما `Rentable` فتجمعهما مصفوفة واحدة. وكُتبت `priceFor` مرة واحدة في الواجهة. وتعبير lambda في `Arrays.sort` هو `Comparator` يضع الأرخص أولًا.',
    },
  },
  mistakes: [
    {
      wrong: java`
interface Printable {
    String text();
}

class Invoice implements Printable {
    String text() {
        return "Invoice";
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Invoice().text());
    }
}
`,
      right: java`
interface Printable {
    String text();
}

class Invoice implements Printable {
    @Override
    public String text() {
        return "Invoice";
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Invoice().text());
    }
}
`,
      result: 'does not compile',
      why: {
        en: 'Methods of an interface are `public`, even when the word is missing there. In the class you must write `public`.',
        ar: 'دوال الواجهة `public` حتى لو لم تُكتب الكلمة هناك. أما في الصنف فيجب أن تكتب `public`.',
      },
    },
    {
      wrong: java`
class Shape {
}

class Circle extends Shape {
    double radius = 2;
}

public class Main {
    public static void main(String[] args) {
        Shape s = new Shape();
        Circle c = (Circle) s;
        System.out.println(c.radius);
    }
}
`,
      right: java`
class Shape {
}

class Circle extends Shape {
    double radius = 2;
}

public class Main {
    public static void main(String[] args) {
        Shape s = new Shape();
        if (s instanceof Circle) {
            System.out.println(((Circle) s).radius);
        } else {
            System.out.println("Not a circle");
        }
    }
}
`,
      result: 'crashes',
      why: {
        en: 'The cast compiles, because a `Shape` variable could hold a `Circle`. Here it does not, so Java throws a `ClassCastException`. Check with `instanceof` first.',
        ar: 'يُترجم التحويل لأن متغير `Shape` قد يحمل `Circle`. لكنه هنا لا يحمله، فترمي Java الخطأ `ClassCastException`. افحص باستخدام `instanceof` أولًا.',
      },
    },
    {
      wrong: java`
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        Integer[] n = {2000000000, -2000000000, 5};
        Arrays.sort(n, (a, b) -> a - b);
        System.out.println(Arrays.toString(n));
    }
}
`,
      right: java`
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        Integer[] n = {2000000000, -2000000000, 5};
        Arrays.sort(n, (a, b) -> Integer.compare(a, b));
        System.out.println(Arrays.toString(n));
    }
}
`,
      result: 'wrong output',
      why: {
        en: 'The difference of two large numbers does not fit in an `int`, so the sign flips and the order is wrong. `Integer.compare` is always safe.',
        ar: 'الفرق بين عددين كبيرين لا يتسع له `int`، فتنقلب الإشارة ويصبح الترتيب خطأ. أما `Integer.compare` فآمنة دائمًا.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What happens when this runs?',
      code: java`
class Animal {
}

class Dog extends Animal {
}

class Cat extends Animal {
}

public class Main {
    public static void main(String[] args) {
        Animal a = new Cat();
        Dog d = (Dog) a;
        System.out.println("Done");
    }
}
`,
      options: [
        'It prints Done',
        'It does not compile',
        'It crashes with a ClassCastException',
        'The cat becomes a dog',
      ],
      answer: 2,
      proof: 'crashes',
      why: {
        en: 'An `Animal` variable might hold a `Dog`, so the compiler allows the cast. The object is a `Cat`, and Java notices that while running.',
        ar: 'قد يحمل متغير `Animal` كائن `Dog`، لذلك يسمح المترجم بالتحويل. لكن الكائن `Cat` وتكتشف Java ذلك أثناء التشغيل.',
      },
    },
    {
      id: 'c2',
      prompt: 'Which statement about interfaces is true?',
      options: [
        'A class can implement many interfaces',
        'A class can extend many classes',
        'You create interface objects with new',
        'Interface methods are private',
      ],
      answer: 0,
      why: {
        en: 'A class has one superclass at most, but any number of interfaces after `implements`. The methods of an interface are `public`.',
        ar: 'للصنف أب واحد على الأكثر، لكن له أي عدد من الواجهات بعد `implements`. ودوال الواجهة `public`.',
      },
    },
    {
      id: 'c3',
      prompt: 'compareTo returns a negative number. What does that mean?',
      options: [
        'The objects cannot be compared',
        'This object comes before the other one',
        'This object comes after the other one',
        'Both objects are equal',
      ],
      answer: 1,
      why: {
        en: 'Negative means this one first, 0 means equal, positive means later. `Arrays.sort` uses only the sign of `compareTo`.',
        ar: 'السالب يعني أن هذا الكائن أولًا، و0 يعني التساوي، والموجب يعني أنه بعد الآخر. وتستخدم `Arrays.sort` إشارة `compareTo` فقط.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
class Vehicle {
}

class Car extends Vehicle {
}

class Taxi extends Car {
}

public class Main {
    public static void main(String[] args) {
        Vehicle v = new Taxi();
        Car c = (Car) v;
        System.out.println(c.getClass().getSimpleName());
    }
}
`,
    options: ['Vehicle', 'Car', 'Taxi', 'It crashes'],
    answer: 2,
    proof: 'output',
    why: {
      en: 'A cast changes only how you look at the object. It was created as a `Taxi`, and `getClass()` always tells the truth.',
      ar: 'التحويل يغيّر طريقة نظرك إلى الكائن فقط. أُنشئ الكائن `Taxi`، و`getClass()` ترجع الحقيقة دائمًا.',
    },
  },
  {
    id: 'q2',
    prompt: 'Why does this fail to compile?',
    code: java`
interface Shape {
    double area();

    double border();
}

class Square implements Shape {
    private double side = 2;

    @Override
    public double area() {
        return side * side;
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Square().area());
    }
}
`,
    options: [
      'side must be public',
      'Square must write border() too',
      'An interface cannot have two methods',
      'Square must extend Shape',
    ],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: 'A normal class must write every abstract method it promises. Without `border()`, `Square` would have to be `abstract`.',
      ar: 'يجب على الصنف العادي أن يكتب كل دالة مجردة وعد بها. بدون `border()` يجب أن يكون `Square` من نوع `abstract`.',
    },
  },
  {
    id: 'q3',
    prompt: 'What does this print?',
    code: java`
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        String[] w = {"kiwi", "fig", "plum"};
        Arrays.sort(w, (a, b) -> b.compareTo(a));
        System.out.println(Arrays.toString(w));
    }
}
`,
    options: ['[fig, kiwi, plum]', '[plum, kiwi, fig]', '[kiwi, fig, plum]', '[fig, plum, kiwi]'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`a.compareTo(b)` gives alphabetical order. Here `a` and `b` are swapped, so the order is reversed.',
      ar: 'تعطي `a.compareTo(b)` الترتيب الأبجدي. وهنا بُدّل `a` و`b` فأصبح الترتيب معكوسًا.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does this print?',
    code: java`
interface Greeter {
    default String greet() {
        return "Hello";
    }
}

class English implements Greeter {
}

class French implements Greeter {
    @Override
    public String greet() {
        return "Bonjour";
    }
}

public class Main {
    public static void main(String[] args) {
        Greeter[] all = {new French(), new English()};
        for (Greeter g : all) {
            System.out.print(g.greet() + " ");
        }
    }
}
`,
    options: ['Bonjour Bonjour', 'Hello Hello', 'Bonjour Hello', 'It does not compile'],
    answer: 2,
    proof: 'output',
    why: {
      en: 'A `default` method is used when the class does not write its own. `French` overrides it, `English` does not.',
      ar: 'تُستخدم دالة `default` عندما لا يكتب الصنف نسخته. يعيد `French` تعريفها ولا يفعل `English` ذلك.',
    },
  },
  {
    id: 'q5',
    prompt: 'Which of these is a SAM interface, so that a lambda can stand for it?',
    options: [
      'An interface with two abstract methods',
      'An abstract class with one abstract method',
      'An interface with one abstract method and two default methods',
      'An interface with only default methods',
    ],
    answer: 2,
    why: {
      en: 'Only abstract methods count, and there must be exactly one. `default` methods already have a body. An abstract class is never a target for a lambda.',
      ar: 'تُحسب الدوال المجردة فقط ويجب أن تكون واحدة بالضبط. دوال `default` لها جسم أصلًا. ولا يمكن استخدام lambda مع صنف مجرد.',
    },
  },
  {
    id: 'q6',
    prompt: 'What does this print?',
    code: java`
abstract class Report {
    String build() {
        return title() + "|" + body();
    }

    String title() {
        return "Report";
    }

    abstract String body();
}

class Sales extends Report {
    @Override
    String body() {
        return "42";
    }

    @Override
    String title() {
        return "Sales";
    }
}

public class Main {
    public static void main(String[] args) {
        Report r = new Sales();
        System.out.println(r.build());
    }
}
`,
    options: ['Report|42', 'Sales|42', 'Report|', 'It does not compile'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`build()` is inherited, but both calls inside it go to the real object, which is a `Sales`.',
      ar: 'الدالة `build()` موروثة، لكن الاستدعاءين داخلها يذهبان إلى الكائن الحقيقي وهو `Sales`.',
    },
  },
  {
    id: 'q7',
    prompt: 'Why does this fail to compile?',
    code: java`
interface Swimmer {
    void swim();
}

class Duck implements Swimmer {
    @Override
    public void swim() {
        System.out.println("Paddling");
    }

    public void fly() {
        System.out.println("Flapping");
    }
}

public class Main {
    public static void main(String[] args) {
        Swimmer s = new Duck();
        s.swim();
        s.fly();
    }
}
`,
    options: [
      'You cannot use an interface as a variable type',
      'swim must not be public',
      'The type Swimmer has no fly()',
      'Duck needs a constructor',
    ],
    answer: 2,
    proof: 'does not compile',
    why: {
      en: 'The compiler checks the variable type, and `Swimmer` promises only `swim()`. A cast to `Duck` would allow `fly()`.',
      ar: 'يفحص المترجم نوع المتغير، و`Swimmer` تَعِد بالدالة `swim()` فقط. التحويل إلى `Duck` يسمح باستدعاء `fly()`.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'Up and down again',
    level: 'easy',
    files: { 'Main.java': java`
class Device {
    String name() {
        return "Device";
    }
}

class Camera extends Device {
    int photos = 0;

    @Override
    String name() {
        return "Camera";
    }

    void shoot() {
        photos++;
    }
}

public class Main {
    public static void main(String[] args) {
        Device d = new Camera();
        System.out.println(d.name());
        Camera c = (Camera) d;
        c.shoot();
        c.shoot();
        System.out.println(((Camera) d).photos);
        System.out.println(d.getClass() == c.getClass());
    }
}
` },
    steps: [
      { line: 'Device d = new Camera()', say: { en: 'Upcasting: a `Camera` object in a `Device` variable.', ar: 'صعود (upcasting): كائن `Camera` في متغير `Device`.' } },
      { line: 'System.out.println(d.name())', say: { en: 'The object decides, so the version in `Camera` runs.', ar: 'الكائن يقرر، لذلك تعمل نسخة `Camera`.' } },
      { line: 'Camera c = (Camera) d', say: { en: 'Downcasting: the object really is a `Camera`, so this works. No new object is created.', ar: 'نزول (downcasting): الكائن `Camera` فعلًا فينجح التحويل. ولا يُنشأ كائن جديد.' } },
      { line: 'photos++', say: { en: '`shoot()` runs twice, so `photos` becomes 2.', ar: 'تعمل `shoot()` مرتين فيصبح `photos` يساوي 2.' } },
      { line: 'System.out.println(((Camera) d)', say: { en: '`d` and `c` point to the same object, so `d` sees the 2 photos as well.', ar: 'يشير `d` و`c` إلى الكائن نفسه، لذلك يرى `d` الصورتين أيضًا.' } },
      { line: 'System.out.println(d.getClass()', say: { en: 'Same object, same class: `true`.', ar: 'الكائن نفسه والصنف نفسه: `true`.' } },
    ],
  },
  {
    id: 't2',
    title: 'Two classes, one interface',
    level: 'easy',
    files: { 'Main.java': java`
interface Switchable {
    void press();

    boolean isOn();
}

class Lamp implements Switchable {
    private boolean on;

    public void press() {
        on = !on;
    }

    public boolean isOn() {
        return on;
    }
}

class Fan implements Switchable {
    private int speed;

    public void press() {
        speed = (speed + 1) % 3;
    }

    public boolean isOn() {
        return speed > 0;
    }
}

public class Main {
    public static void main(String[] args) {
        Switchable[] all = {new Lamp(), new Fan()};
        for (Switchable s : all) {
            s.press();
            s.press();
            System.out.println(s.isOn());
        }
    }
}
` },
    steps: [
      { line: 'Switchable[] all', say: { en: 'A lamp and a fan share one array, because both are `Switchable`.', ar: 'المصباح والمروحة في مصفوفة واحدة لأن كليهما `Switchable`.' } },
      { line: 'on = !on', say: { en: 'First press: the lamp goes on. Second press: it goes off again.', ar: 'الضغطة الأولى تجعل `on` صحيحة، والثانية تعيدها إلى `false`.' } },
      { line: 'System.out.println(s.isOn())', say: { en: 'The lamp is off: `false`.', ar: 'المصباح مطفأ: `false`.' } },
      { line: 'speed = (speed + 1) % 3', say: { en: 'The fan counts instead: `speed` goes to 1 and then to 2.', ar: 'المروحة تعدّ بدلًا من ذلك: يصبح `speed` يساوي 1 ثم 2.' } },
      { line: 'System.out.println(s.isOn())', say: { en: 'A speed of 2 is above 0, so it prints `true`.', ar: 'السرعة 2 أكبر من 0، لذلك تُطبع `true`.' } },
    ],
  },
  {
    id: 't3',
    title: 'Which object is smaller?',
    level: 'medium',
    files: { 'Main.java': java`
class Version implements Comparable<Version> {
    int major;
    int minor;

    Version(int major, int minor) {
        this.major = major;
        this.minor = minor;
    }

    @Override
    public int compareTo(Version other) {
        if (major != other.major) {
            return Integer.compare(major, other.major);
        }
        return Integer.compare(minor, other.minor);
    }
}

public class Main {
    static Version newer(Version a, Version b) {
        return a.compareTo(b) >= 0 ? a : b;
    }

    public static void main(String[] args) {
        Version x = new Version(1, 9);
        Version y = new Version(2, 0);
        Version z = new Version(2, 4);
        System.out.println(x.compareTo(y));
        System.out.println(z.compareTo(y));
        Version best = newer(newer(x, y), z);
        System.out.println(best.major + "." + best.minor);
    }
}
` },
    steps: [
      { line: 'System.out.println(x.compareTo(y))', say: { en: '1.9 is compared with 2.0.', ar: 'تقارن `compareTo` بين 1.9 و2.0.' } },
      { line: 'return Integer.compare(major', say: { en: 'The first numbers differ. 1 is smaller than 2, so the result is -1. The 9 does not matter.', ar: 'العددان `major` مختلفان. 1 أصغر من 2 فالنتيجة -1. ولا يهم العدد 9.' } },
      { line: 'System.out.println(z.compareTo(y))', say: { en: 'Now 2.4 is compared with 2.0.', ar: 'الآن تقارن `compareTo` بين 2.4 و2.0.' } },
      { line: 'return Integer.compare(minor', say: { en: 'Both start with 2, so the second numbers decide. 4 is larger than 0, so the result is 1.', ar: 'كلاهما يبدأ بالعدد 2، لذلك يقرر `minor`. 4 أكبر من 0 فالنتيجة 1.' } },
      { line: 'Version best', say: { en: 'The inner `newer(x, y)` runs first and gives 2.0. Then 2.0 is compared with 2.4.', ar: 'تعمل `newer(x, y)` الداخلية أولًا وتعطي 2.0. ثم يُقارن 2.0 مع 2.4.' } },
      { line: 'System.out.println(best.major', say: { en: 'The newest is 2.4.', ar: 'قيمة `best` هي الأحدث: 2.4.' } },
    ],
  },
  {
    id: 't4',
    title: 'Sorted twice',
    level: 'exam',
    files: { 'Main.java': java`
import java.util.Arrays;
import java.util.Comparator;

class City implements Comparable<City> {
    String name;
    int people;

    City(String name, int people) {
        this.name = name;
        this.people = people;
    }

    @Override
    public int compareTo(City other) {
        return Integer.compare(other.people, people);
    }

    @Override
    public String toString() {
        return name;
    }
}

public class Main {
    public static void main(String[] args) {
        City[] c = {
            new City("Abha", 4), new City("Riyadh", 9),
            new City("Dammam", 6), new City("Taif", 4)
        };
        Arrays.sort(c);
        System.out.println(Arrays.toString(c));
        Comparator<City> byName =
                (a, b) -> a.name.length() - b.name.length();
        Arrays.sort(c, byName);
        System.out.println(Arrays.toString(c));
        System.out.println(byName.compare(c[0], c[1]));
    }
}
` },
    steps: [
      { line: 'Arrays.sort(c);', say: { en: 'Without a comparator, `compareTo` is used. It starts with `other.people`, so the largest city comes first.', ar: 'بدون مقارن تُستخدم `compareTo`. وهي تبدأ بـ `other.people`، لذلك تأتي المدينة الأكبر أولًا.' } },
      { line: 'System.out.println(Arrays.toString(c))', nth: 1, say: { en: '9, 6, 4, 4. Abha and Taif are equal, and `Arrays.sort` keeps equal objects in their old order.', ar: 'الترتيب 9 ثم 6 ثم 4 ثم 4. تتساوى Abha وTaif، وتُبقي `Arrays.sort` الكائنات المتساوية بترتيبها السابق.' } },
      { line: '(a, b) -> a.name.length()', nth: 1, say: { en: 'This comparator looks only at the length of the name. It also tells `sort` which of two cities comes first.', ar: 'ينظر هذا المقارن إلى طول الاسم فقط، ويخبر `sort` أي المدينتين أولًا.' } },
      { line: 'System.out.println(Arrays.toString(c))', nth: 2, say: { en: 'Abha 4, Taif 4, then Riyadh 6 and Dammam 6. Equal lengths keep the order from the first sort.', ar: 'Abha وTaif طولهما 4، ثم Riyadh وDammam طولهما 6. تُبقي `sort` ترتيب الأسماء المتساوية من المرة الأولى.' } },
      { line: 'System.out.println(byName.compare', say: { en: 'Both names have 4 letters, so `compare` returns 0.', ar: 'الاسمان من 4 أحرف، لذلك ترجع `compare` القيمة 0.' } },
    ],
  },
  {
    id: 't5',
    title: 'Abstract class and interface together',
    level: 'exam',
    files: { 'Main.java': java`
interface Taxed {
    double RATE = 0.15;

    double net();

    default double gross() {
        return net() + net() * RATE;
    }
}

abstract class Product {
    static int made = 0;

    Product() {
        made++;
    }

    abstract String code();

    public String toString() {
        return code() + made;
    }
}

class Laptop extends Product implements Taxed {
    String code() {
        return "L";
    }

    public double net() {
        return 2000;
    }
}

class Book extends Product {
    String code() {
        return "B";
    }
}

public class Main {
    public static void main(String[] args) {
        Product[] cart = {new Laptop(), new Book()};
        for (Product p : cart) {
            System.out.println(p);
            if (p instanceof Taxed) {
                Taxed t = (Taxed) p;
                System.out.println(t.gross());
            }
        }
        System.out.println(cart[1] instanceof Taxed);
    }
}
` },
    steps: [
      { line: 'Product[] cart', say: { en: 'Both objects are created before the loop. The shared counter `made` is already 2.', ar: 'يُنشأ الكائنان قبل الحلقة. والعداد المشترك `made` يساوي 2 من الآن.' } },
      { line: 'System.out.println(p)', say: { en: 'Printing calls `toString()`, which is written in `Product`.', ar: 'تستدعي الطباعة `toString()` المكتوبة في `Product`.' } },
      { line: 'return code() + made', say: { en: '`code()` comes from `Laptop`, and `made` is 2: `L2`.', ar: 'تأتي `code()` من `Laptop` وقيمة `made` هي 2: `L2`.' } },
      { line: 'Taxed t = (Taxed) p', say: { en: 'The laptop is also `Taxed`, so the check is true and the cast works.', ar: 'اللابتوب `Taxed` أيضًا، فالشرط صحيح وينجح التحويل.' } },
      { line: 'return net() + net() * RATE', say: { en: '2000 plus 15 percent is 2300.', ar: 'تعطي `net()` العدد 2000، ومع 15 بالمئة يصبح 2300.' } },
      { line: 'System.out.println(p)', say: { en: 'The book prints `B2`. It is not `Taxed`, so nothing more happens.', ar: 'يطبع الكتاب `B2`. وهو ليس `Taxed` فلا يحدث شيء آخر.' } },
      { line: 'System.out.println(cart[1]', say: { en: 'The same check once more: `false`.', ar: 'الفحص نفسه باستخدام `instanceof` مرة أخرى: `false`.' } },
    ],
  },
]
