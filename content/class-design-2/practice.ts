import { java, type Bug, type Files, type Problem } from '../types.ts'

const demo = (code: string): Files => ({ 'Main.java': `public class Main {\n    public static void main(String[] args) {\n${code.replace(/^(?=.)/gm, '        ')}    }\n}\n` })

const allPrivate = (type: string) => ({
  name: 'Every field is private',
  code: `for (java.lang.reflect.Field f : ${type}.class.getDeclaredFields()) {
    if (!java.lang.reflect.Modifier.isPrivate(f.getModifiers())) {
        System.out.println("Not private: " + f.getName());
    }
}
System.out.println("Checked");
`,
})

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'Person with safe fields',
    level: 'easy',
    prompt: 'Write the class `Person` with private fields `name` and `age`.\n\nThe constructor takes both. Write `getName`, `getAge`, `setName` and `setAge`. `setAge` ignores values below 0 or above 120. `setName` ignores `null` and empty text. The constructor must follow the same rules. If a value is refused there, the name is `unknown` and the age is 0.',
    starter: { 'Person.java': java`
public class Person {
    private String name = "unknown";
    private int age;

    public Person(String name, int age) {
    }

    public String getName() {
        return name;
    }

    public int getAge() {
        return age;
    }
}
`, ...demo('Person p = new Person("Reem", 20);\nSystem.out.println(p.getName() + " " + p.getAge());\n') },
    solution: { 'Person.java': java`
public class Person {
    private String name = "unknown";
    private int age;

    public Person(String name, int age) {
        setName(name);
        setAge(age);
    }

    public String getName() {
        return name;
    }

    public int getAge() {
        return age;
    }

    public void setName(String name) {
        if (name != null && !name.isEmpty()) {
            this.name = name;
        }
    }

    public void setAge(int age) {
        if (age >= 0 && age <= 120) {
            this.age = age;
        }
    }
}
` },
    tests: [
      { name: 'Good values', code: java`
Person p = new Person("Reem", 20);
p.setAge(21);
p.setName("Reem S");
System.out.println(p.getName() + " " + p.getAge());
` },
      { name: 'Setters refuse bad values', code: java`
Person p = new Person("Reem", 20);
p.setAge(-1);
p.setAge(121);
p.setName("");
p.setName(null);
System.out.println(p.getName() + " " + p.getAge());
` },
      { name: 'The constructor refuses bad values', code: java`
Person p = new Person("", 500);
System.out.println(p.getName() + " " + p.getAge());
` },
      { name: 'Limits are allowed', code: java`
Person p = new Person("A", 120);
System.out.println(p.getAge());
p.setAge(0);
System.out.println(p.getAge());
` },
      allPrivate('Person'),
    ],
    hints: [
      { en: 'When the parameter is also called `age`, how do you reach the field?', ar: 'إذا كان اسم المعامل أيضًا `age` فكيف تصل إلى الحقل؟' },
      { en: 'Check first, then write `this.age = age;` inside the `if`.', ar: 'افحص أولًا، ثم اكتب `this.age = age;` داخل `if`.' },
      { en: 'Call the setters from the constructor. Then the rules are written only once.', ar: 'استدعِ `setName` و`setAge` من المُنشئ. عندها تُكتب القواعد مرة واحدة.' },
    ],
    note: { en: 'Check `name != null` before `name.isEmpty()`. The other order would crash for `null`.', ar: 'افحص `name != null` قبل `name.isEmpty()`. الترتيب المعاكس يوقف البرنامج مع `null`.' },
  },
  {
    id: 'p2',
    title: 'Visitor numbers',
    level: 'easy',
    prompt: 'Write the class `Visitor`. Each new visitor gets the next number: 1, 2, 3 and so on.\n\n`getNumber()` returns the number of this visitor. The static method `getTotal()` returns how many visitors were created.',
    starter: { 'Visitor.java': java`
public class Visitor {
    private int number;

    public int getNumber() {
        return number;
    }
}
`, ...demo('Visitor a = new Visitor();\nVisitor b = new Visitor();\nSystem.out.println(a.getNumber() + " " + b.getNumber());\n') },
    solution: { 'Visitor.java': java`
public class Visitor {
    private static int total = 0;
    private final int number;

    public Visitor() {
        total++;
        number = total;
    }

    public int getNumber() {
        return number;
    }

    public static int getTotal() {
        return total;
    }
}
` },
    tests: [
      { name: 'Numbers go up', code: java`
Visitor a = new Visitor();
Visitor b = new Visitor();
System.out.println(a.getNumber() + " " + b.getNumber());
` },
      { name: 'Total before and after', code: java`
System.out.println(Visitor.getTotal());
new Visitor();
new Visitor();
new Visitor();
System.out.println(Visitor.getTotal());
` },
      { name: 'Old numbers stay the same', code: java`
Visitor first = new Visitor();
new Visitor();
new Visitor();
System.out.println(first.getNumber());
` },
    ],
    hints: [
      { en: 'One value belongs to each visitor. Another belongs to the whole class.', ar: 'توجد قيمة تخص كل زائر، وقيمة أخرى تخص الصنف كله، أي `static`.' },
      { en: 'The shared counter is a `private static int`.', ar: 'العداد المشترك هو `private static int`.' },
      { en: 'In the constructor, add 1 to the counter and copy it into `number`.', ar: 'في المُنشئ أضف 1 إلى العداد ثم انسخه إلى `number`.' },
    ],
    note: { en: 'If `number` were static too, every visitor would show the last number. `final` is optional and says that the number never changes.', ar: 'لو كان `number` أيضًا static لأظهر كل زائر آخر رقم. والكلمة `final` اختيارية وتعني أن الرقم لا يتغير.' },
  },
  {
    id: 'p3',
    title: 'Point as text',
    level: 'easy',
    prompt: 'Complete the class `Point` with private `int` fields `x` and `y`.\n\nThe constructor `Point(int x, int y)` must use the parameter names `x` and `y`. A second constructor without parameters creates the point (0, 0) by calling the first one.\n\nOverride `toString` so that printing a point shows `(3, 4)`.',
    starter: { 'Point.java': java`
public class Point {
    private int x;
    private int y;

    public Point(int x, int y) {
        x = x;
        y = y;
    }
}
`, ...demo('Point p = new Point(3, 4);\nSystem.out.println(p);\n') },
    solution: { 'Point.java': java`
public class Point {
    private int x;
    private int y;

    public Point(int x, int y) {
        this.x = x;
        this.y = y;
    }

    public Point() {
        this(0, 0);
    }

    @Override
    public String toString() {
        return "(" + x + ", " + y + ")";
    }
}
` },
    tests: [
      { name: 'Printing a point', code: java`
System.out.println(new Point(3, 4));
` },
      { name: 'No parameters', code: java`
System.out.println(new Point());
` },
      { name: 'Joined with text', code: java`
Point p = new Point(-1, 7);
System.out.println("P = " + p + ".");
` },
    ],
    hints: [
      { en: 'Why does `x = x` leave the field at 0? Both names mean the parameter.', ar: 'لماذا يبقى الحقل 0 مع `x = x`؟ لأن الاسمين يعنيان المعامل.' },
      { en: '`this.x` is the field. `this(0, 0)` calls the other constructor.', ar: 'تعني `this.x` الحقل. وتستدعي `this(0, 0)` المُنشئ الآخر.' },
      { en: 'The header must be exactly `public String toString()`, and the method returns text instead of printing it.', ar: 'يجب أن يكون الرأس تمامًا `public String toString()`، وترجع الدالة النص بدل طباعته.' },
    ],
    note: { en: '`println` and `+` both call `toString()` for you. Without your version, they print the class name, `@` and a number.', ar: 'تستدعي `println` و`+` الدالة `toString()` تلقائيًا. وبدون نسختك تطبعان اسم الصنف ثم `@` ثم رقمًا.' },
  },
  {
    id: 'p4',
    title: 'Temperature in two units',
    level: 'medium',
    prompt: 'Write the class `Temperature`. It stores only degrees Celsius in one private `double` field.\n\nThe constructor takes Celsius. Write `getCelsius`, `getFahrenheit` and `setFahrenheit`. The static method `toFahrenheit(double celsius)` returns celsius * 9 / 5 + 32.\n\nNothing may go below -273.15 Celsius. Any smaller value becomes -273.15, in the constructor and in the setter.',
    starter: { 'Temperature.java': java`
public class Temperature {
    private double celsius;

    public double getCelsius() {
        return celsius;
    }
}
`, ...demo('System.out.println("Try your class here.");\n') },
    solution: { 'Temperature.java': java`
public class Temperature {
    private static final double LOWEST = -273.15;

    private double celsius;

    public Temperature(double celsius) {
        this.celsius = Math.max(celsius, LOWEST);
    }

    public static double toFahrenheit(double celsius) {
        return celsius * 9 / 5 + 32;
    }

    public double getCelsius() {
        return celsius;
    }

    public double getFahrenheit() {
        return toFahrenheit(celsius);
    }

    public void setFahrenheit(double fahrenheit) {
        double value = (fahrenheit - 32) * 5 / 9;
        celsius = Math.max(value, LOWEST);
    }
}
` },
    tests: [
      { name: 'Static conversion without an object', code: java`
System.out.println(Temperature.toFahrenheit(100));
System.out.println(Temperature.toFahrenheit(-40));
` },
      { name: 'One object, two units', code: java`
Temperature t = new Temperature(25);
System.out.println(t.getCelsius() + " " + t.getFahrenheit());
` },
      { name: 'Setting Fahrenheit changes Celsius', code: java`
Temperature t = new Temperature(0);
t.setFahrenheit(212);
System.out.println(t.getCelsius());
` },
      { name: 'Below the limit', code: java`
Temperature t = new Temperature(-500);
System.out.println(t.getCelsius());
t.setFahrenheit(-1000);
System.out.println(t.getCelsius());
` },
    ],
    hints: [
      { en: 'Store one value only. Calculate the other when someone asks for it.', ar: 'خزّن قيمة واحدة فقط `celsius`، واحسب الأخرى عندما تُطلب.' },
      { en: '`getFahrenheit` can call the static method with the field.', ar: 'تستطيع `getFahrenheit` استدعاء الدالة الثابتة `toFahrenheit` مع الحقل.' },
      { en: 'Celsius is `(fahrenheit - 32) * 5 / 9`. `Math.max(value, -273.15)` applies the limit.', ar: 'الدرجة المئوية هي `(fahrenheit - 32) * 5 / 9`. وتطبق `Math.max(value, -273.15)` الحد الأدنى.' },
    ],
    note: { en: 'Two fields could disagree with each other after a change. With one field that cannot happen, and callers never notice because the field is private.', ar: 'قد يختلف حقلان عن بعضهما بعد تغيير أحدهما. مع حقل واحد `celsius` لا يحدث ذلك، ولا يلاحظ المستخدمون لأنه private.' },
  },
  {
    id: 'p5',
    title: 'Shapes with an abstract class',
    level: 'medium',
    prompt: '`Shape` is given and is abstract. Write `Circle` with the constructor `Circle(double radius)` and `Rect` with the constructor `Rect(double width, double height)`. Both extend `Shape`.\n\n`area()` returns the area. `name()` returns `Circle` or `Rect`. Use `Math.PI` for the circle. Do not change `Shape`.',
    starter: {
      'Circle.java': java`
public class Circle {
}
`,
      'Rect.java': java`
public class Rect {
}
`,
      'Shape.java': java`
public abstract class Shape {
    public abstract double area();

    public abstract String name();

    public String describe() {
        return String.format("%s %.2f", name(), area());
    }
}
`,
      ...demo('System.out.println("Try your shapes here.");\n'),
    },
    solution: {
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

    @Override
    public String name() {
        return "Circle";
    }
}
`,
      'Rect.java': java`
public class Rect extends Shape {
    private double width;
    private double height;

    public Rect(double width, double height) {
        this.width = width;
        this.height = height;
    }

    @Override
    public double area() {
        return width * height;
    }

    @Override
    public String name() {
        return "Rect";
    }
}
`,
    },
    tests: [
      { name: 'Circle', code: java`
System.out.println(new Circle(1).describe());
System.out.println(new Circle(2.5).describe());
` },
      { name: 'Rect', code: java`
System.out.println(new Rect(3, 4.5).describe());
` },
      { name: 'Area alone', code: java`
System.out.println(new Rect(2, 2).area());
System.out.println(new Circle(0).area());
` },
    ],
    hints: [
      { en: 'Write `extends Shape` after the class name. Which methods does the compiler then ask for?', ar: 'اكتب `extends Shape` بعد اسم الصنف. ما الدوال التي يطلبها المترجم عندها؟' },
      { en: 'Copy the headers without `abstract` and with a body: `public double area() { ... }`.', ar: 'انسخ رؤوس الدوال بدون `abstract` ومع جسم: `public double area() { ... }`.' },
      { en: 'You do not write `describe`. It is inherited and calls your methods.', ar: 'لا تكتب `describe`. فهي موروثة وتستدعي دوالك.' },
    ],
    note: { en: '`describe` was written before `Circle` existed, and still works with it. This is the main reason for abstract classes.', ar: 'كُتبت `describe` قبل وجود `Circle` ومع ذلك تعمل معه. هذا هو السبب الأهم لاستخدام الأصناف المجردة.' },
  },
  {
    id: 'p6',
    title: 'Playlist that protects its data',
    level: 'medium',
    prompt: 'Write the class `Playlist`. The constructor takes the largest number of songs.\n\n`add(title)` returns `false` when the list is full or already has this title. `getCount()` returns the number of songs. `getSongs()` returns an array with exactly the stored songs. Changing that array must not change the playlist.\n\nAll fields must be private.',
    starter: { 'Playlist.java': java`
public class Playlist {

    public Playlist(int max) {
    }

    public boolean add(String title) {
        return false;
    }

    public int getCount() {
        return 0;
    }

    public String[] getSongs() {
        return new String[0];
    }
}
`, ...demo('Playlist list = new Playlist(3);\nlist.add("Rain");\nSystem.out.println(list.getCount());\n') },
    solution: { 'Playlist.java': java`
public class Playlist {
    private String[] songs;
    private int count;

    public Playlist(int max) {
        songs = new String[max];
    }

    public boolean add(String title) {
        if (count == songs.length || contains(title)) {
            return false;
        }
        songs[count] = title;
        count++;
        return true;
    }

    private boolean contains(String title) {
        for (int i = 0; i < count; i++) {
            if (songs[i].equals(title)) {
                return true;
            }
        }
        return false;
    }

    public int getCount() {
        return count;
    }

    public String[] getSongs() {
        String[] copy = new String[count];
        for (int i = 0; i < count; i++) {
            copy[i] = songs[i];
        }
        return copy;
    }
}
` },
    tests: [
      { name: 'Add and count', code: java`
Playlist list = new Playlist(3);
System.out.println(list.add("Rain") + " " + list.add("Sun"));
System.out.println(list.getCount());
System.out.println(Arrays.toString(list.getSongs()));
` },
      { name: 'Same title twice', code: java`
Playlist list = new Playlist(3);
list.add("Rain");
System.out.println(list.add(new String("Rain")));
System.out.println(list.getCount());
` },
      { name: 'Full list', code: java`
Playlist list = new Playlist(1);
System.out.println(list.add("A") + " " + list.add("B"));
System.out.println(Arrays.toString(list.getSongs()));
` },
      { name: 'The returned array is a copy', code: java`
Playlist list = new Playlist(2);
list.add("Rain");
list.getSongs()[0] = "Noise";
System.out.println(list.getSongs()[0]);
` },
      allPrivate('Playlist'),
    ],
    hints: [
      { en: 'You need an array and a counter, both private. Create the array in the constructor.', ar: 'تحتاج إلى مصفوفة وعداد، وكلاهما `private`. أنشئ المصفوفة في المُنشئ.' },
      { en: 'Compare titles with `equals`, and only for the first `count` places.', ar: 'قارن العناوين باستخدام `equals` ولأول `count` مكان فقط.' },
      { en: '`getSongs` should create `new String[count]` and copy the songs into it.', ar: 'يجب أن تنشئ `getSongs` المصفوفة `new String[count]` وتنسخ الأغاني إليها.' },
    ],
    note: { en: 'Returning `songs` directly would give everyone a reference to the private array. Private fields protect the variable, not the object behind it.', ar: 'إرجاع `songs` مباشرة يعطي الجميع مرجعًا إلى المصفوفة الخاصة. الكلمة `private` تحمي المتغير لا الكائن الذي يشير إليه.' },
  },
  {
    id: 'p7',
    title: 'Payroll',
    level: 'exam',
    prompt: 'Complete `Employee`, `Manager` and `Seller`.\n\n`Employee` is abstract. It keeps a private name, has `getName()`, the abstract method `double pay()`, and a `toString` that returns text such as `Hana: 9500.0`.\n\n`Manager(String name, double salary, double bonus)` is paid salary plus bonus. `Seller(String name, double salary, double sales)` is paid the salary plus 10 percent of the sales.\n\nThe static method `Employee.total(Employee[] staff)` returns the sum of all pay and skips `null` places.',
    starter: {
      'Employee.java': java`
public abstract class Employee {
    private String name;

    public Employee(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }
}
`,
      'Manager.java': java`
public class Manager extends Employee {
    public Manager(String name, double salary, double bonus) {
        super(name);
    }
}
`,
      'Seller.java': java`
public class Seller extends Employee {
    public Seller(String name, double salary, double sales) {
        super(name);
    }
}
`,
      ...demo('Employee e = new Manager("Hana", 9000, 500);\nSystem.out.println(e);\n'),
    },
    solution: {
      'Employee.java': java`
public abstract class Employee {
    private String name;

    public Employee(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }

    public abstract double pay();

    @Override
    public String toString() {
        return name + ": " + pay();
    }

    public static double total(Employee[] staff) {
        double sum = 0;
        for (Employee e : staff) {
            if (e != null) {
                sum += e.pay();
            }
        }
        return sum;
    }
}
`,
      'Manager.java': java`
public class Manager extends Employee {
    private double salary;
    private double bonus;

    public Manager(String name, double salary, double bonus) {
        super(name);
        this.salary = salary;
        this.bonus = bonus;
    }

    @Override
    public double pay() {
        return salary + bonus;
    }
}
`,
      'Seller.java': java`
public class Seller extends Employee {
    private double salary;
    private double sales;

    public Seller(String name, double salary, double sales) {
        super(name);
        this.salary = salary;
        this.sales = sales;
    }

    @Override
    public double pay() {
        return salary + sales * 0.1;
    }
}
`,
    },
    tests: [
      { name: 'Manager', code: java`
Manager m = new Manager("Hana", 9000, 500);
System.out.println(m.getName() + " " + m.pay());
` },
      { name: 'Seller', code: java`
System.out.println(new Seller("Ali", 4000, 20000).pay());
` },
      { name: 'toString for both', code: java`
System.out.println(new Manager("Hana", 9000, 500));
System.out.println(new Seller("Ali", 4000, 5000));
` },
      { name: 'Total skips empty places', code: java`
Employee[] staff = new Employee[4];
staff[0] = new Manager("Hana", 9000, 500);
staff[2] = new Seller("Ali", 4000, 5000);
System.out.println(Employee.total(staff));
System.out.println(Employee.total(new Employee[0]));
` },
    ],
    hints: [
      { en: 'Start with `Employee`: add `public abstract double pay();`. The compiler then tells you what the subclasses need.', ar: 'ابدأ مع `Employee`: أضف `public abstract double pay();`. عندها يخبرك المترجم بما تحتاجه الأصناف الفرعية.' },
      { en: 'Each subclass stores its own numbers in private fields and calculates `pay()` from them.', ar: 'يخزّن كل صنف فرعي أرقامه في حقول private ويحسب منها `pay()`.' },
      { en: '`toString` in `Employee` can call `pay()`, although `Employee` has no body for it.', ar: 'تستطيع `toString` في `Employee` استدعاء `pay()` مع أن `Employee` لا يملك جسمًا لها.' },
    ],
    note: { en: '`total` does not ask which kind of employee it has. A new kind can be added later without changing it.', ar: 'لا تسأل `total` عن نوع الموظف. ويمكن إضافة نوع جديد لاحقًا بدون تغييرها.' },
  },
  {
    id: 'p8',
    title: 'Parking lot',
    level: 'exam',
    prompt: 'Write the class `ParkingLot`. The constructor takes the number of places. Places are numbered from 1. All fields must be private.\n\n`park(plate)` puts the car in the lowest free place and returns the place number. It returns -1 when the lot is full or the car is already inside.\n\n`leave(plate)` frees the place and returns `true`, or returns `false` when the car is not inside. `getFree()` returns the number of free places.\n\nThe static method `getTotalParked()` returns how many times any car was parked in any lot.',
    starter: { 'ParkingLot.java': java`
public class ParkingLot {

    public ParkingLot(int places) {
    }

    public int park(String plate) {
        return -1;
    }

    public boolean leave(String plate) {
        return false;
    }

    public int getFree() {
        return 0;
    }

    public static int getTotalParked() {
        return 0;
    }
}
`, ...demo('ParkingLot lot = new ParkingLot(2);\nSystem.out.println(lot.park("ABC"));\nSystem.out.println(lot.getFree());\n') },
    solution: { 'ParkingLot.java': java`
public class ParkingLot {
    private static int totalParked = 0;

    private String[] plates;

    public ParkingLot(int places) {
        plates = new String[places];
    }

    private int find(String plate) {
        for (int i = 0; i < plates.length; i++) {
            if (plate.equals(plates[i])) {
                return i;
            }
        }
        return -1;
    }

    public int park(String plate) {
        if (find(plate) != -1) {
            return -1;
        }
        for (int i = 0; i < plates.length; i++) {
            if (plates[i] == null) {
                plates[i] = plate;
                totalParked++;
                return i + 1;
            }
        }
        return -1;
    }

    public boolean leave(String plate) {
        int place = find(plate);
        if (place == -1) {
            return false;
        }
        plates[place] = null;
        return true;
    }

    public int getFree() {
        int free = 0;
        for (String plate : plates) {
            if (plate == null) {
                free++;
            }
        }
        return free;
    }

    public static int getTotalParked() {
        return totalParked;
    }
}
` },
    tests: [
      { name: 'Places in order', code: java`
ParkingLot lot = new ParkingLot(2);
System.out.println(lot.getFree());
System.out.println(lot.park("ABC") + " " + lot.park("XYZ"));
System.out.println(lot.park("NEW") + " " + lot.getFree());
` },
      { name: 'The lowest free place is used again', code: java`
ParkingLot lot = new ParkingLot(3);
lot.park("A");
lot.park("B");
lot.park("C");
System.out.println(lot.leave("B") + " " + lot.getFree());
System.out.println(lot.park("D"));
` },
      { name: 'Already inside, or not inside', code: java`
ParkingLot lot = new ParkingLot(3);
lot.park("A");
System.out.println(lot.park(new String("A")));
System.out.println(lot.leave("Z") + " " + lot.getFree());
` },
      { name: 'Total over all lots', code: java`
ParkingLot a = new ParkingLot(1);
ParkingLot b = new ParkingLot(1);
a.park("A");
a.park("B");
b.park("B");
b.leave("B");
b.park("C");
System.out.println(ParkingLot.getTotalParked());
` },
      allPrivate('ParkingLot'),
    ],
    hints: [
      { en: 'A `String[]` is enough: the index is the place, and `null` means free.', ar: 'تكفي مصفوفة `String[]`: الموقع هو المكان، و`null` تعني أنه فارغ.' },
      { en: '`park` and `leave` both need to find a car. Write a private helper that returns its index or -1.', ar: 'تحتاج `park` و`leave` إلى البحث عن سيارة. اكتب دالة private مساعدة ترجع موقعها أو -1.' },
      { en: 'Write `plate.equals(plates[i])`, not the other way round, because `plates[i]` can be `null`. Add 1 to the index for the place number.', ar: 'اكتب `plate.equals(plates[i])` وليس العكس لأن `plates[i]` قد تكون `null`. وأضف 1 إلى الموقع للحصول على رقم المكان.' },
    ],
    note: { en: 'Count only successful parking in `totalParked`. `getFree` can also use a counter field, but then `park` and `leave` must both keep it correct.', ar: 'عد في `totalParked` عمليات الوقوف الناجحة فقط. ويمكن لـ `getFree` استخدام حقل عداد، لكن عندها يجب أن تحافظ `park` و`leave` على صحته.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'The name stays null',
    level: 'easy',
    task: 'The program should print the name of the city.',
    files: {
      'City.java': java`
public class City {
    private String name;

    public City(String name) {
        name = name;
    }

    public String getName() {
        return name;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        System.out.println(new City("Taif").getName());
    }
}
`,
    },
    line: 'name = name;',
    fix: 'this.name = name;',
    result: 'wrong output',
    why: { en: 'Both names mean the parameter. `this.name` is the field.', ar: 'الاسمان يعنيان المعامل. أما `this.name` فهو الحقل.' },
  },
  {
    id: 'b2',
    title: 'Every ticket is number 1',
    level: 'easy',
    task: 'Each new ticket should get the next number.',
    files: {
      'Ticket.java': java`
public class Ticket {
    private int last = 0;
    private int number;

    public Ticket() {
        last++;
        number = last;
    }

    public int getNumber() {
        return number;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        Ticket a = new Ticket();
        Ticket b = new Ticket();
        System.out.println(a.getNumber() + " " + b.getNumber());
    }
}
`,
    },
    line: 'private int last = 0;',
    fix: 'private static int last = 0;',
    result: 'wrong output',
    why: { en: 'Without `static`, each ticket has its own `last` that starts at 0. One shared counter is needed.', ar: 'بدون `static` يملك كل كائن `last` خاصًا به يبدأ من 0. نحتاج إلى عداد واحد مشترك.' },
  },
  {
    id: 'b3',
    title: 'A setter that never ends',
    level: 'medium',
    task: 'The setter should store only prices that are not negative.',
    files: {
      'Meal.java': java`
public class Meal {
    private double price;

    public void setPrice(double price) {
        if (price >= 0) {
            setPrice(price);
        }
    }

    public double getPrice() {
        return price;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        Meal m = new Meal();
        m.setPrice(-5);
        System.out.println(m.getPrice());
        m.setPrice(18);
        System.out.println(m.getPrice());
    }
}
`,
    },
    line: '            setPrice(price);',
    fix: 'this.price = price;',
    result: 'crashes',
    why: { en: 'The method calls itself with the same value again and again, until the memory for calls is full. That gives `StackOverflowError`. It should store the value in the field.', ar: 'تستدعي الدالة نفسها بالقيمة نفسها مرة بعد مرة حتى تمتلئ ذاكرة الاستدعاءات، فيظهر `StackOverflowError`. كان يجب أن تخزّن القيمة في الحقل.' },
  },
  {
    id: 'b4',
    title: 'The abstract method is still missing',
    level: 'exam',
    task: '`Bus` should be a complete `Vehicle`.',
    files: {
      'Vehicle.java': java`
public abstract class Vehicle {
    private String plate;

    public Vehicle(String plate) {
        this.plate = plate;
    }

    public abstract double fee(int hours);

    public String bill(int hours) {
        return plate + " " + fee(hours);
    }
}
`,
      'Bus.java': java`
public class Bus extends Vehicle {
    public Bus(String plate) {
        super(plate);
    }

    public double fee(double hours) {
        return 10 + hours * 4;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        System.out.println(new Bus("RKB 12").bill(3));
    }
}
`,
    },
    line: 'public double fee(double hours) {',
    fix: 'public double fee(int hours) {',
    result: 'does not compile',
    why: { en: 'A method with another parameter type is a new, overloaded method. It does not replace `fee(int)`. `@Override` would have shown the mistake on this line.', ar: 'الدالة التي يختلف نوع معاملها هي دالة جديدة (overloading) ولا تستبدل `fee(int)`. ولو كُتبت `@Override` لظهر الخطأ في هذا السطر.' },
  },
]
