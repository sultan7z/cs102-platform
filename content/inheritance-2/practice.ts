import { demo, java, type Bug, type Problem } from '../types.ts'

const shapes = {
  'Shape.java': java`
public class Shape {
    public double area() {
        return 0;
    }
}
`,
  'Circle.java': java`
public class Circle extends Shape {
    private double radius;

    public Circle(double radius) {
        this.radius = radius;
    }

    @Override
    public double area() {
        return Math.PI * radius * radius;
    }
}
`,
  'Square.java': java`
public class Square extends Shape {
    private double side;

    public Square(double side) {
        this.side = side;
    }

    @Override
    public double area() {
        return side * side;
    }
}
`,
}

const animals = {
  'Animal.java': java`
public class Animal {
    private String name;

    public Animal(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }
}
`,
  'Dog.java': java`
public class Dog extends Animal {
    public Dog(String name) {
        super(name);
    }
}
`,
  'Puppy.java': java`
public class Puppy extends Dog {
    public Puppy(String name) {
        super(name);
    }
}
`,
  'Cat.java': java`
public class Cat extends Animal {
    public Cat(String name) {
        super(name);
    }
}
`,
}

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'The largest shape',
    level: 'easy',
    prompt: '`Shape`, `Circle` and `Square` are given. In `ShapeTools`, complete `largest(Shape[] shapes)`. It returns the shape with the largest area. If two are equal, it returns the first one. The array has at least one shape.',
    starter: {
      'ShapeTools.java': java`
public class ShapeTools {
    public static Shape largest(Shape[] shapes) {
        return shapes[0];
    }
}
`,
      ...shapes,
      ...demo('Shape[] all = {new Square(2), new Circle(1), new Square(3)};\nSystem.out.println(ShapeTools.largest(all).area());\n'),
    },
    solution: { 'ShapeTools.java': java`
public class ShapeTools {
    public static Shape largest(Shape[] shapes) {
        Shape best = shapes[0];
        for (Shape s : shapes) {
            if (s.area() > best.area()) {
                best = s;
            }
        }
        return best;
    }
}
` },
    tests: [
      { name: 'Mixed shapes', code: java`
Shape[] all = {new Square(2), new Circle(1), new Square(3)};
System.out.println(ShapeTools.largest(all).area());
` },
      { name: 'It returns the object itself', code: java`
Shape big = new Circle(5);
Shape[] all = {new Square(4), big};
System.out.println(ShapeTools.largest(all) == big);
` },
      { name: 'Equal areas', code: java`
Shape first = new Square(4);
Shape[] all = {new Square(1), first, new Square(4)};
System.out.println(ShapeTools.largest(all) == first);
` },
      { name: 'Only one', code: java`
Shape[] all = {new Shape()};
System.out.println(ShapeTools.largest(all).area());
` },
    ],
    hints: [
      { en: 'Keep the best shape so far in a variable of type `Shape`.', ar: 'احتفظ بأفضل شكل حتى الآن في متغير من نوع `Shape`.' },
      { en: 'You do not need `instanceof`. Every shape has `area()`.', ar: 'لا تحتاج إلى `instanceof`، فكل شكل يملك `area()`.' },
      { en: 'Replace the best only when `s.area() > best.area()`. With `>=`, the last of two equal shapes would win.', ar: 'استبدل الأفضل فقط عندما `s.area() > best.area()`. ومع `>=` يفوز الشكل الأخير عند التساوي.' },
    ],
    note: { en: 'This method will also work with a `Triangle` class that nobody has written yet.', ar: 'ستعمل هذه الدالة أيضًا مع صنف `Triangle` لم يكتبه أحد بعد.' },
  },
  {
    id: 'p2',
    title: 'Dogs in the shelter',
    level: 'easy',
    prompt: '`Animal`, `Dog`, `Puppy` and `Cat` are given. `Puppy` extends `Dog`. In `Shelter`, complete `dogNames(Animal[] animals)`. It returns the names of all dogs, each followed by one space, such as `Rex Bobby `. A puppy is a dog too. Some places in the array may be `null`.',
    starter: {
      'Shelter.java': java`
public class Shelter {
    public static String dogNames(Animal[] animals) {
        return "";
    }
}
`,
      ...animals,
      ...demo('Animal[] all = {new Dog("Rex"), new Cat("Mimi")};\nSystem.out.println(Shelter.dogNames(all));\n'),
    },
    solution: { 'Shelter.java': java`
public class Shelter {
    public static String dogNames(Animal[] animals) {
        String names = "";
        for (Animal a : animals) {
            if (a instanceof Dog) {
                names += a.getName() + " ";
            }
        }
        return names;
    }
}
` },
    tests: [
      { name: 'Dogs and cats', code: java`
Animal[] all = {new Dog("Rex"), new Cat("Mimi"), new Dog("Bobby")};
System.out.println("[" + Shelter.dogNames(all) + "]");
` },
      { name: 'Puppies count', code: java`
Animal[] all = {new Puppy("Tiny"), new Cat("Mimi")};
System.out.println("[" + Shelter.dogNames(all) + "]");
` },
      { name: 'Empty places', code: java`
Animal[] all = {null, new Dog("Max"), null};
System.out.println("[" + Shelter.dogNames(all) + "]");
` },
      { name: 'No dogs', code: java`
Animal[] all = {new Cat("Mimi"), new Animal("Koko")};
System.out.println("[" + Shelter.dogNames(all) + "]");
` },
    ],
    hints: [
      { en: 'Start with an empty text and loop over all animals.', ar: 'ابدأ بنص فارغ `""` ومر على كل الحيوانات.' },
      { en: '`a instanceof Dog` is also true for a `Puppy`, and false for `null`.', ar: 'تكون `a instanceof Dog` صحيحة مع `Puppy` أيضًا، وغير صحيحة مع `null`.' },
      { en: '`getName()` is in `Animal`, so `a.getName()` needs no cast.', ar: 'الدالة `getName()` موجودة في `Animal`، لذلك لا تحتاج `a.getName()` إلى تحويل.' },
    ],
    note: { en: 'The `instanceof` check also protected you from a `NullPointerException`.', ar: 'حماك فحص `instanceof` أيضًا من الخطأ `NullPointerException`.' },
  },
  {
    id: 'p3',
    title: 'A car with turbo',
    level: 'easy',
    prompt: '`Car` is given. Its field `speed` is `protected`, and `MAX` is the highest speed of any car. Write `TurboCar`, which extends it.\n\n`turbo()` doubles the speed, but never above `MAX`. `brake()` is overridden: a turbo car slows down by 30 instead of 10, and never below 0. Do not change `Car`.',
    starter: {
      'TurboCar.java': java`
public class TurboCar {
}
`,
      'Car.java': java`
public class Car {
    public static final int MAX = 200;

    protected int speed;

    public void accelerate(int by) {
        speed = Math.min(MAX, speed + by);
    }

    public void brake() {
        speed = Math.max(0, speed - 10);
    }

    public int getSpeed() {
        return speed;
    }
}
`,
      ...demo('Car c = new Car();\nc.accelerate(50);\nc.brake();\nSystem.out.println(c.getSpeed());\n'),
    },
    solution: { 'TurboCar.java': java`
public class TurboCar extends Car {
    public void turbo() {
        speed = Math.min(MAX, speed * 2);
    }

    @Override
    public void brake() {
        speed = Math.max(0, speed - 30);
    }
}
` },
    tests: [
      { name: 'Turbo doubles', code: java`
TurboCar t = new TurboCar();
t.accelerate(60);
t.turbo();
System.out.println(t.getSpeed());
` },
      { name: 'Never above the maximum', code: java`
TurboCar t = new TurboCar();
t.accelerate(150);
t.turbo();
System.out.println(t.getSpeed());
` },
      { name: 'Brakes through a Car variable', code: java`
Car c = new TurboCar();
c.accelerate(100);
c.brake();
System.out.println(c.getSpeed());
` },
      { name: 'Never below 0', code: java`
Car c = new TurboCar();
c.accelerate(20);
c.brake();
System.out.println(c.getSpeed());
` },
      { name: 'No second speed field', code: java`
System.out.println(TurboCar.class.getDeclaredFields().length);
` },
    ],
    hints: [
      { en: '`speed` is `protected`, so you can use it like your own field. Do not declare it again.', ar: 'الحقل `speed` من نوع `protected`، فاستخدمه كأنه حقلك. لا تعرّفه مرة ثانية.' },
      { en: '`Math.min(MAX, ...)` keeps a value from going above the limit.', ar: 'تمنع `Math.min(MAX, ...)` القيمة من تجاوز الحد.' },
      { en: '`Math.max(0, speed - 30)` does the same for the lower end.', ar: 'وتفعل `Math.max(0, speed - 30)` الشيء نفسه مع الحد الأدنى.' },
    ],
    note: { en: '`protected` made this short, but now every subclass can also set `speed` to a wrong value. That is the price of an open field.', ar: 'جعلت `protected` الكود قصيرًا، لكن كل صنف ابن يستطيع الآن وضع قيمة خاطئة في `speed`. هذا ثمن الحقل المفتوح.' },
  },
  {
    id: 'p4',
    title: 'Equal points',
    level: 'medium',
    prompt: 'Complete `Point`. Override `equals` so that two points are equal when both coordinates are the same. It must also work when the variables have the type `Object`, and it returns `false` for `null` or for any other kind of object.\n\nThen complete `indexOf(Object[] items, Object wanted)` in `Finder`. It returns the index of the first item that equals `wanted`, or -1. Items may be `null`, but `wanted` is not.',
    starter: {
      'Point.java': java`
public class Point {
    private int x;
    private int y;

    public Point(int x, int y) {
        this.x = x;
        this.y = y;
    }
}
`,
      'Finder.java': java`
public class Finder {
    public static int indexOf(Object[] items, Object wanted) {
        return -1;
    }
}
`,
      ...demo('System.out.println(new Point(1, 2).equals(new Point(1, 2)));\n'),
    },
    solution: {
      'Point.java': java`
public class Point {
    private int x;
    private int y;

    public Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    @Override
    public boolean equals(Object other) {
        if (!(other instanceof Point)) {
            return false;
        }
        Point p = (Point) other;
        return x == p.x && y == p.y;
    }
}
`,
      'Finder.java': java`
public class Finder {
    public static int indexOf(Object[] items, Object wanted) {
        for (int i = 0; i < items.length; i++) {
            if (wanted.equals(items[i])) {
                return i;
            }
        }
        return -1;
    }
}
`,
    },
    tests: [
      { name: 'Same and different points', code: java`
Point a = new Point(1, 2);
System.out.println(a.equals(new Point(1, 2)));
System.out.println(a.equals(new Point(2, 1)));
System.out.println(a.equals(new Point(1, 3)));
` },
      { name: 'Object variables', code: java`
Object a = new Point(4, 4);
Object b = new Point(4, 4);
System.out.println(a.equals(b) + " " + (a == b));
` },
      { name: 'null and other types', code: java`
Object a = new Point(0, 0);
System.out.println(a.equals(null) + " " + a.equals("(0, 0)"));
` },
      { name: 'Find a point in a mixed array', code: java`
Object[] items = {"a", null, new Point(3, 1), new Point(3, 1)};
System.out.println(Finder.indexOf(items, new Point(3, 1)));
System.out.println(Finder.indexOf(items, new Point(1, 3)));
System.out.println(Finder.indexOf(items, "a"));
` },
    ],
    hints: [
      { en: 'The header must be exactly `public boolean equals(Object other)`. Write `@Override` above it.', ar: 'يجب أن يكون السطر الأول `public boolean equals(Object other)` تمامًا. واكتب فوقه `@Override`.' },
      { en: 'First return `false` if `other` is not an `instanceof Point`. Then cast: `Point p = (Point) other;`.', ar: 'أرجع `false` أولًا إذا لم يكن `other` من نوع `Point` باستخدام `instanceof`. ثم حوّل: `Point p = (Point) other;`.' },
      { en: 'In `indexOf`, call `wanted.equals(items[i])`. The other order crashes when an item is `null`.', ar: 'في `indexOf` استدعِ `wanted.equals(items[i])`. الترتيب العكسي يتوقف بخطأ عندما يكون العنصر `null`.' },
    ],
    note: { en: 'A class that overrides `equals` should also override `hashCode`. You will need that for `HashSet` in the collections topic.', ar: 'الصنف الذي يعيد تعريف `equals` يجب أن يعيد تعريف `hashCode` أيضًا. ستحتاج إلى ذلك مع `HashSet` في موضوع المجموعات.' },
  },
  {
    id: 'p5',
    title: 'Playlist',
    level: 'medium',
    prompt: '`Media` and `Song` are given. A podcast is a third kind: write `Podcast(String title, int seconds, int introSeconds)`, which extends `Media`. Its `playTime()` leaves out the intro.\n\nThen complete `Playlist`. `add(Media m)` returns `false` and adds nothing when the list is full. `totalTime()` adds up all play times. `countSongs()` returns how many items are songs.',
    starter: {
      'Playlist.java': java`
public class Playlist {
    private Media[] items;
    private int size;

    public Playlist(int capacity) {
        items = new Media[capacity];
    }

    public boolean add(Media m) {
        return false;
    }

    public int totalTime() {
        return 0;
    }

    public int countSongs() {
        return 0;
    }
}
`,
      'Podcast.java': java`
public class Podcast {
}
`,
      'Media.java': java`
public class Media {
    private String title;
    private int seconds;

    public Media(String title, int seconds) {
        this.title = title;
        this.seconds = seconds;
    }

    public String getTitle() {
        return title;
    }

    public int playTime() {
        return seconds;
    }
}
`,
      'Song.java': java`
public class Song extends Media {
    private String singer;

    public Song(String title, int seconds, String singer) {
        super(title, seconds);
        this.singer = singer;
    }

    public String getSinger() {
        return singer;
    }
}
`,
      ...demo('Playlist list = new Playlist(3);\nSystem.out.println(list.add(new Song("Sea", 200, "Huda")));\nSystem.out.println(list.totalTime());\n'),
    },
    solution: {
      'Playlist.java': java`
public class Playlist {
    private Media[] items;
    private int size;

    public Playlist(int capacity) {
        items = new Media[capacity];
    }

    public boolean add(Media m) {
        if (size == items.length) {
            return false;
        }
        items[size] = m;
        size++;
        return true;
    }

    public int totalTime() {
        int total = 0;
        for (int i = 0; i < size; i++) {
            total += items[i].playTime();
        }
        return total;
    }

    public int countSongs() {
        int songs = 0;
        for (int i = 0; i < size; i++) {
            if (items[i] instanceof Song) {
                songs++;
            }
        }
        return songs;
    }
}
`,
      'Podcast.java': java`
public class Podcast extends Media {
    private int introSeconds;

    public Podcast(String title, int seconds, int introSeconds) {
        super(title, seconds);
        this.introSeconds = introSeconds;
    }

    @Override
    public int playTime() {
        return super.playTime() - introSeconds;
    }
}
`,
    },
    tests: [
      { name: 'Podcast without its intro', code: java`
Media m = new Podcast("Java talk", 600, 45);
System.out.println(m.getTitle() + " " + m.playTime());
` },
      { name: 'Total of mixed items', code: java`
Playlist list = new Playlist(5);
list.add(new Song("Sea", 200, "Huda"));
list.add(new Podcast("Java talk", 600, 45));
list.add(new Media("Bell", 5));
System.out.println(list.totalTime() + " " + list.countSongs());
` },
      { name: 'A full list', code: java`
Playlist list = new Playlist(1);
System.out.println(list.add(new Song("Sea", 200, "Huda")));
System.out.println(list.add(new Song("Sky", 100, "Huda")));
System.out.println(list.totalTime() + " " + list.countSongs());
` },
      { name: 'An empty list', code: java`
Playlist list = new Playlist(4);
System.out.println(list.totalTime() + " " + list.countSongs());
` },
    ],
    hints: [
      { en: '`size` is the number of used places. The next free index is also `size`.', ar: 'المتغير `size` هو عدد الأماكن المستخدمة، وهو أيضًا رقم المكان الفارغ التالي.' },
      { en: 'Loop only up to `size`. The places after it are `null`.', ar: 'كرر حتى `size` فقط. الأماكن بعده قيمتها `null`.' },
      { en: '`totalTime` calls `items[i].playTime()` and never asks for the type. Only `countSongs` uses `instanceof`.', ar: 'تستدعي `totalTime` الدالة `items[i].playTime()` ولا تسأل عن النوع. وتستخدم `countSongs` وحدها `instanceof`.' },
    ],
    note: { en: 'You added a new class and `totalTime` needed no special case for it. That is the main reason to use superclass references.', ar: 'أضفت صنفًا جديدًا ولم تحتج `totalTime` إلى حالة خاصة له. هذا أهم سبب لاستخدام مرجع من نوع الأب.' },
  },
  {
    id: 'p6',
    title: 'Pay day',
    level: 'medium',
    prompt: '`Employee` is given. Its method `basePay()` is `protected`. Write two subclasses.\n\n`HourlyEmployee(String name, double rate, int hours)`: the base pay is rate times hours, and every hour above 40 counts 1.5 times.\n\n`SalesEmployee(String name, double salary, double sales)`: the base pay is the salary plus 5 percent of the sales.\n\nIn `Payroll`, complete `total(Employee[] staff)`, which adds up `netPay()` of everyone. Do not change `Employee`.',
    starter: {
      'HourlyEmployee.java': java`
public class HourlyEmployee {
}
`,
      'SalesEmployee.java': java`
public class SalesEmployee {
}
`,
      'Payroll.java': java`
public class Payroll {
    public static double total(Employee[] staff) {
        return 0;
    }
}
`,
      'Employee.java': java`
public class Employee {
    private String name;

    public Employee(String name) {
        this.name = name;
    }

    protected double basePay() {
        return 1000;
    }

    public final double netPay() {
        return basePay() * 0.9;
    }

    public String getName() {
        return name;
    }
}
`,
      ...demo('System.out.println(new Employee("Ali").netPay());\n'),
    },
    solution: {
      'HourlyEmployee.java': java`
public class HourlyEmployee extends Employee {
    private double rate;
    private int hours;

    public HourlyEmployee(String name, double rate, int hours) {
        super(name);
        this.rate = rate;
        this.hours = hours;
    }

    @Override
    protected double basePay() {
        int extra = Math.max(0, hours - 40);
        return rate * (hours - extra) + rate * extra * 1.5;
    }
}
`,
      'SalesEmployee.java': java`
public class SalesEmployee extends Employee {
    private double salary;
    private double sales;

    public SalesEmployee(String name, double salary,
            double sales) {
        super(name);
        this.salary = salary;
        this.sales = sales;
    }

    @Override
    protected double basePay() {
        return salary + sales * 0.05;
    }
}
`,
      'Payroll.java': java`
public class Payroll {
    public static double total(Employee[] staff) {
        double total = 0;
        for (Employee e : staff) {
            total += e.netPay();
        }
        return total;
    }
}
`,
    },
    tests: [
      { name: 'Hourly, no extra hours', code: java`
Employee e = new HourlyEmployee("Omar", 50, 40);
System.out.printf("%s %.2f%n", e.getName(), e.netPay());
` },
      { name: 'Hourly, 4 extra hours', code: java`
Employee e = new HourlyEmployee("Omar", 50, 44);
System.out.printf("%.2f%n", e.netPay());
` },
      { name: 'Sales', code: java`
Employee e = new SalesEmployee("Lama", 3000, 20000);
System.out.printf("%s %.2f%n", e.getName(), e.netPay());
` },
      { name: 'Total', code: java`
Employee[] staff = {
    new Employee("Ali"),
    new HourlyEmployee("Omar", 50, 10),
    new SalesEmployee("Lama", 3000, 0)
};
System.out.printf("%.2f%n", Payroll.total(staff));
System.out.printf("%.2f%n", Payroll.total(new Employee[0]));
` },
    ],
    hints: [
      { en: 'You cannot override `netPay()`, because it is `final`. Override `basePay()`, and `netPay()` will use your version.', ar: 'لا يمكنك إعادة تعريف `netPay()` لأنها `final`. أعد تعريف `basePay()` وستستخدم `netPay()` نسختك.' },
      { en: 'The new version must be `protected` or `public`. Without a modifier it would be more closed, and that does not compile.', ar: 'يجب أن تكون النسخة الجديدة `protected` أو `public`. بدون كلمة تصبح أكثر إغلاقًا ولا تُترجم.' },
      { en: 'Extra hours are `Math.max(0, hours - 40)`. Pay `rate * 1.5` for those and `rate` for the rest.', ar: 'الساعات الإضافية هي `Math.max(0, hours - 40)`. أجرها `rate * 1.5` وأجر الباقي `rate`.' },
    ],
    note: { en: '`netPay()` fixes the steps, and subclasses fill in one of them. This pattern has a name: template method.', ar: 'تحدد `netPay()` الخطوات ويكمل الأبناء خطوة منها. لهذا النمط اسم: template method.' },
  },
  {
    id: 'p7',
    title: 'Parking lot',
    level: 'exam',
    prompt: 'Write a small hierarchy. `Vehicle(String plate)` has `getPlate()` and `double fee(int hours)`, which is 5.0 for each hour. `Motorcycle(String plate)` pays half of that. `Truck(String plate, int tons)` pays the normal fee plus 2.0 for each ton, once.\n\nThen write `ParkingLot(int places)`:\n\n- `boolean enter(Vehicle v)` uses the first free place. It returns `false` if there is none, or if a vehicle with the same plate is already inside.\n- `Vehicle leave(String plate)` frees the place and returns the vehicle, or `null` if it is not there.\n- `int countTrucks()` returns how many trucks are inside.\n- `double fees(int hours)` adds up the fees of all vehicles inside.\n\nAll fields must be private.',
    starter: {
      'Vehicle.java': java`
public class Vehicle {
}
`,
      'Motorcycle.java': java`
public class Motorcycle {
}
`,
      'Truck.java': java`
public class Truck {
}
`,
      'ParkingLot.java': java`
public class ParkingLot {
}
`,
      ...demo('System.out.println("Open the parking lot here.");\n'),
    },
    solution: {
      'Vehicle.java': java`
public class Vehicle {
    private String plate;

    public Vehicle(String plate) {
        this.plate = plate;
    }

    public String getPlate() {
        return plate;
    }

    public double fee(int hours) {
        return 5.0 * hours;
    }
}
`,
      'Motorcycle.java': java`
public class Motorcycle extends Vehicle {
    public Motorcycle(String plate) {
        super(plate);
    }

    @Override
    public double fee(int hours) {
        return super.fee(hours) / 2;
    }
}
`,
      'Truck.java': java`
public class Truck extends Vehicle {
    private int tons;

    public Truck(String plate, int tons) {
        super(plate);
        this.tons = tons;
    }

    @Override
    public double fee(int hours) {
        return super.fee(hours) + 2.0 * tons;
    }
}
`,
      'ParkingLot.java': java`
public class ParkingLot {
    private Vehicle[] places;

    public ParkingLot(int places) {
        this.places = new Vehicle[places];
    }

    private int find(String plate) {
        for (int i = 0; i < places.length; i++) {
            if (places[i] != null
                    && places[i].getPlate().equals(plate)) {
                return i;
            }
        }
        return -1;
    }

    public boolean enter(Vehicle v) {
        if (find(v.getPlate()) >= 0) {
            return false;
        }
        for (int i = 0; i < places.length; i++) {
            if (places[i] == null) {
                places[i] = v;
                return true;
            }
        }
        return false;
    }

    public Vehicle leave(String plate) {
        int i = find(plate);
        if (i < 0) {
            return null;
        }
        Vehicle v = places[i];
        places[i] = null;
        return v;
    }

    public int countTrucks() {
        int trucks = 0;
        for (Vehicle v : places) {
            if (v instanceof Truck) {
                trucks++;
            }
        }
        return trucks;
    }

    public double fees(int hours) {
        double sum = 0;
        for (Vehicle v : places) {
            if (v != null) {
                sum += v.fee(hours);
            }
        }
        return sum;
    }
}
`,
    },
    tests: [
      { name: 'Fees of each kind', code: java`
System.out.println(new Vehicle("A1").fee(3));
System.out.println(new Motorcycle("M1").fee(3));
System.out.println(new Truck("T1", 4).fee(3));
` },
      { name: 'Enter until full', code: java`
ParkingLot lot = new ParkingLot(2);
System.out.println(lot.enter(new Vehicle("A1")));
System.out.println(lot.enter(new Truck("T1", 4)));
System.out.println(lot.enter(new Motorcycle("M1")));
System.out.println(lot.countTrucks() + " " + lot.fees(2));
` },
      { name: 'The same plate twice', code: java`
ParkingLot lot = new ParkingLot(3);
lot.enter(new Vehicle("A1"));
String plate = new String("A1");
System.out.println(lot.enter(new Truck(plate, 1)));
System.out.println(lot.countTrucks() + " " + lot.fees(1));
` },
      { name: 'Leave and come back', code: java`
ParkingLot lot = new ParkingLot(2);
Truck t = new Truck("T1", 4);
lot.enter(t);
lot.enter(new Vehicle("A1"));
System.out.println(lot.leave("T1") == t);
System.out.println(lot.leave("T1"));
System.out.println(lot.fees(1) + " " + lot.enter(t));
System.out.println(lot.countTrucks());
` },
      { name: 'Private fields and superclasses', code: java`
Class<?>[] all = {Vehicle.class, Motorcycle.class, Truck.class,
    ParkingLot.class};
for (Class<?> c : all) {
    for (java.lang.reflect.Field f : c.getDeclaredFields()) {
        if (!java.lang.reflect.Modifier.isPrivate(
                f.getModifiers())) {
            System.out.println("Not private: " + f.getName());
        }
    }
    System.out.println(c.getSuperclass().getSimpleName());
}
` },
    ],
    hints: [
      { en: 'Keep a `Vehicle[]`. A free place is `null`, so no size counter is needed.', ar: 'احتفظ بمصفوفة `Vehicle[]`. المكان الفارغ قيمته `null`، فلا حاجة إلى عداد.' },
      { en: 'Write a private helper `find(String plate)` that returns the index or -1. Both `enter` and `leave` need it.', ar: 'اكتب دالة مساعدة خاصة `find(String plate)` ترجع رقم المكان أو -1. تحتاج إليها `enter` و`leave`.' },
      { en: 'Check `places[i] != null` before every method call. Compare plates with `equals`, not `==`.', ar: 'افحص `places[i] != null` قبل كل استدعاء. وقارن اللوحات باستخدام `equals` وليس `==`.' },
    ],
    note: { en: 'Only `countTrucks` asks for the type. The fees come from overriding, so a new kind of vehicle needs no change in `ParkingLot`.', ar: 'تسأل `countTrucks` وحدها عن النوع. أما الرسوم فتأتي من إعادة التعريف، فلا يحتاج `ParkingLot` إلى تغيير مع نوع جديد.' },
  },
  {
    id: 'p8',
    title: 'Fridge check',
    level: 'exam',
    prompt: '`Item` is given. Write `Food(String name, int day)`, which extends it. `day` is the last day on which it is good. `isExpired(int today)` is true after that day. Its `toString` looks like `milk (day 5)`.\n\nWrite `FrozenFood(String name, int day)`, which extends `Food`. It stays good 30 days longer than the given day. The text shows the longer day.\n\nIn `Fridge`, complete `removeExpired(Item[] items, int today)`. It removes expired food, moves the other items to the front in the same order, fills the rest with `null` and returns how many were removed. Items that are not food never expire. The array may already contain `null` anywhere, and those do not count as removed.',
    starter: {
      'Food.java': java`
public class Food {
}
`,
      'FrozenFood.java': java`
public class FrozenFood {
}
`,
      'Fridge.java': java`
public class Fridge {
    public static int removeExpired(Item[] items, int today) {
        return 0;
    }
}
`,
      'Item.java': java`
public class Item {
    private String name;

    public Item(String name) {
        this.name = name;
    }

    @Override
    public String toString() {
        return name;
    }
}
`,
      ...demo('Item[] items = {new Item("ice tray"), null};\nSystem.out.println(Fridge.removeExpired(items, 3));\nSystem.out.println(java.util.Arrays.toString(items));\n'),
    },
    solution: {
      'Food.java': java`
public class Food extends Item {
    private int day;

    public Food(String name, int day) {
        super(name);
        this.day = day;
    }

    public boolean isExpired(int today) {
        return today > day;
    }

    @Override
    public String toString() {
        return super.toString() + " (day " + day + ")";
    }
}
`,
      'FrozenFood.java': java`
public class FrozenFood extends Food {
    public FrozenFood(String name, int day) {
        super(name, day + 30);
    }
}
`,
      'Fridge.java': java`
public class Fridge {
    public static int removeExpired(Item[] items, int today) {
        int kept = 0;
        int removed = 0;
        for (Item item : items) {
            if (item instanceof Food
                    && ((Food) item).isExpired(today)) {
                removed++;
            } else if (item != null) {
                items[kept] = item;
                kept++;
            }
        }
        for (int i = kept; i < items.length; i++) {
            items[i] = null;
        }
        return removed;
    }
}
`,
    },
    tests: [
      { name: 'Food', code: java`
Food f = new Food("milk", 5);
System.out.println(f);
System.out.println(f.isExpired(5) + " " + f.isExpired(6));
` },
      { name: 'Frozen food', code: java`
Food f = new FrozenFood("fish", 5);
System.out.println(f);
System.out.println(f.isExpired(35) + " " + f.isExpired(36));
` },
      { name: 'Mixed fridge', code: java`
Item[] items = {new Food("milk", 5), new Item("tray"),
    new Food("cheese", 9), new Food("rice", 2),
    new FrozenFood("fish", 1)};
System.out.println(Fridge.removeExpired(items, 6));
System.out.println(Arrays.toString(items));
` },
      { name: 'Empty places', code: java`
Item[] items = {null, new Food("egg", 1), null, new Item("tray")};
System.out.println(Fridge.removeExpired(items, 8));
System.out.println(Arrays.toString(items));
` },
      { name: 'Nothing expired', code: java`
Item[] items = {new Food("jam", 90), new Item("tray")};
System.out.println(Fridge.removeExpired(items, 8));
System.out.println(Arrays.toString(items));
System.out.println(Fridge.removeExpired(new Item[0], 8));
` },
    ],
    hints: [
      { en: '`FrozenFood` needs only a constructor: `super(name, day + 30);`.', ar: 'يحتاج `FrozenFood` إلى مُنشئ فقط: `super(name, day + 30);`.' },
      { en: 'Use a second index `kept`. Every item that stays goes to `items[kept]`, and then `kept` grows by 1.', ar: 'استخدم مؤشرًا ثانيًا `kept`. كل عنصر يبقى يوضع في `items[kept]` ثم يزيد `kept` بمقدار 1.' },
      { en: 'Expired means `item instanceof Food && ((Food) item).isExpired(today)`. After the loop, fill from `kept` to the end with `null`.', ar: 'المنتهي هو `item instanceof Food && ((Food) item).isExpired(today)`. وبعد الحلقة املأ من `kept` إلى النهاية بالقيمة `null`.' },
    ],
    note: { en: '`FrozenFood` never appears in `Fridge`. It passes the `instanceof Food` check, and its day was already corrected in the constructor.', ar: 'لا يظهر `FrozenFood` في `Fridge` أبدًا. فهو يجتاز فحص `instanceof Food`، وعُدّل يومه في المُنشئ.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'Locked out of the family',
    level: 'easy',
    task: 'Both subclasses should be able to change `health` directly. Other code should not be able to do that from another package.',
    files: { 'Main.java': java`
class Fighter {
    private int health = 100;

    int getHealth() {
        return health;
    }
}

class Knight extends Fighter {
    void fight() {
        health -= 10;
    }
}

class Archer extends Fighter {
    void fight() {
        health -= 25;
    }
}

public class Main {
    public static void main(String[] args) {
        Knight k = new Knight();
        Archer a = new Archer();
        k.fight();
        a.fight();
        System.out.println(k.getHealth() + " " + a.getHealth());
    }
}
` },
    line: 'private int health = 100;',
    fix: 'protected int health = 100;',
    result: 'does not compile',
    why: { en: 'The compiler complains in `Knight` and `Archer`, but one line causes both errors. `private` keeps subclasses out, and `protected` lets them in.', ar: 'يشتكي المترجم في `Knight` و`Archer` لكن سطرًا واحدًا سبب الخطأين. تمنع `private` الأبناء، وتسمح لهم `protected`.' },
  },
  {
    id: 'b2',
    title: 'The bonus that vanished',
    level: 'easy',
    task: 'A manager gets 2000 more than the given base. The program should print `7000.0`.',
    files: { 'Main.java': java`
class Employee {
    protected double salary;

    Employee(double salary) {
        this.salary = salary;
    }

    double getSalary() {
        return salary;
    }
}

class Manager extends Employee {
    Manager(double base) {
        super(base);
        double salary = base + 2000;
    }
}

public class Main {
    public static void main(String[] args) {
        Employee e = new Manager(5000);
        System.out.println(e.getSalary());
    }
}
` },
    line: 'double salary = base + 2000;',
    fix: 'salary = base + 2000;',
    result: 'wrong output',
    why: { en: 'With `double` in front, the line creates a new local variable that disappears after the constructor. Without it, the line changes the inherited field.', ar: 'مع كلمة `double` في البداية ينشئ السطر متغيرًا محليًا جديدًا يختفي بعد المُنشئ. وبدونها يغيّر السطر الحقل الموروث.' },
  },
  {
    id: 'b3',
    title: 'Twins that never match',
    level: 'medium',
    task: 'The program should find the card with number 7 at index 1.',
    files: {
      'Card.java': java`
public class Card {
    private int number;

    public Card(int number) {
        this.number = number;
    }

    public boolean equals(Card other) {
        return other instanceof Card
                && number == ((Card) other).number;
    }
}
`,
      'Main.java': java`
public class Main {
    static int find(Object[] items, Object wanted) {
        for (int i = 0; i < items.length; i++) {
            if (wanted.equals(items[i])) {
                return i;
            }
        }
        return -1;
    }

    public static void main(String[] args) {
        Card[] cards = {new Card(3), new Card(7)};
        System.out.println(find(cards, new Card(7)));
    }
}
`,
    },
    line: 'public boolean equals(Card other) {',
    fix: 'public boolean equals(Object other) {',
    result: 'wrong output',
    why: { en: '`find` calls the `equals(Object)` that every class inherits. `equals(Card)` is only an extra method beside it, so two different objects are never equal.', ar: 'تستدعي `find` الدالة `equals(Object)` التي يرثها كل صنف. أما `equals(Card)` فمجرد دالة إضافية بجانبها، لذلك لا يتساوى كائنان مختلفان أبدًا.' },
  },
  {
    id: 'b4',
    title: 'Not everything is a phone',
    level: 'exam',
    task: 'Only phones have a number. The program should print the numbers of the phones and the total weight 850.',
    files: { 'Main.java': java`
class Device {
    protected int grams;

    Device(int grams) {
        this.grams = grams;
    }
}

class Phone extends Device {
    private String number;

    Phone(int grams, String number) {
        super(grams);
        this.number = number;
    }

    String getNumber() {
        return number;
    }
}

public class Main {
    public static void main(String[] args) {
        Device[] bag = {
            new Phone(180, "0501"),
            new Device(500),
            new Phone(170, "0502")
        };
        int total = 0;
        for (Device d : bag) {
            total += d.grams;
            if (d instanceof Device) {
                Phone p = (Phone) d;
                System.out.println(p.getNumber());
            }
        }
        System.out.println(total);
    }
}
` },
    line: 'if (d instanceof Device) {',
    fix: 'if (d instanceof Phone) {',
    result: 'crashes',
    why: { en: 'Every object in the bag is a `Device`, so this check lets everything through. The cast to `Phone` then fails with a `ClassCastException`.', ar: 'كل كائن في الحقيبة `Device`، لذلك يمرر هذا الفحص الجميع. ثم يفشل التحويل إلى `Phone` بخطأ `ClassCastException`.' },
  },
]
