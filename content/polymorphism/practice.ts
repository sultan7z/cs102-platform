import { allPrivate, demo, java, type Bug, type Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'Drinks with a price',
    level: 'easy',
    prompt: 'The abstract class `Drink` is given. Write two classes that extend it.\n\n`Coffee(int shots)` has the name `coffee` and costs 8.0 plus 3.0 for each shot. `Juice(boolean large)` has the name `juice` and costs 12.0, or 16.0 when large. Do not change `Drink`.',
    starter: {
      'Coffee.java': java`
public class Coffee {
}
`,
      'Juice.java': java`
public class Juice {
}
`,
      'Drink.java': java`
public abstract class Drink {
    public abstract String name();

    public abstract double price();

    public String receipt() {
        return name() + ": " + price();
    }
}
`,
      ...demo('System.out.println("Order your drinks here.");\n'),
    },
    solution: {
      'Coffee.java': java`
public class Coffee extends Drink {
    private int shots;

    public Coffee(int shots) {
        this.shots = shots;
    }

    @Override
    public String name() {
        return "coffee";
    }

    @Override
    public double price() {
        return 8 + 3 * shots;
    }
}
`,
      'Juice.java': java`
public class Juice extends Drink {
    private boolean large;

    public Juice(boolean large) {
        this.large = large;
    }

    @Override
    public String name() {
        return "juice";
    }

    @Override
    public double price() {
        return large ? 16 : 12;
    }
}
`,
    },
    tests: [
      { name: 'Coffee', code: java`
Drink d = new Coffee(2);
System.out.println(d.receipt());
System.out.println(new Coffee(0).price());
` },
      { name: 'Juice', code: java`
System.out.println(new Juice(true).receipt());
System.out.println(new Juice(false).receipt());
` },
      { name: 'One order', code: java`
Drink[] order = {new Coffee(1), new Juice(true)};
double sum = 0;
for (Drink d : order) {
    sum += d.price();
}
System.out.println(sum);
` },
    ],
    hints: [
      { en: 'Each class needs `extends Drink`, one private field and a constructor.', ar: 'يحتاج كل صنف إلى `extends Drink` وحقل خاص ومُنشئ.' },
      { en: 'You must write both `name()` and `price()`, because they are `abstract` in `Drink`.', ar: 'يجب أن تكتب `name()` و`price()` لأنهما `abstract` في `Drink`.' },
      { en: '`receipt()` is ready. It will call your two methods.', ar: 'الدالة `receipt()` جاهزة، وستستدعي دالتيك.' },
    ],
    note: { en: '`receipt()` was written before any drink existed. Abstract methods made that possible.', ar: 'كُتبت `receipt()` قبل وجود أي مشروب. الدوال المجردة `abstract` جعلت ذلك ممكنًا.' },
  },
  {
    id: 'p2',
    title: 'A safe with a code',
    level: 'easy',
    prompt: 'The interface `Lockable` is given. Write the class `Safe`, which implements it.\n\nThe constructor `Safe(int code)` makes a locked safe. `unlock(int attempt)` opens it if the code is right and returns whether it is open afterwards. `lock()` closes it again. `isLocked()` tells the state. All fields must be private.',
    starter: {
      'Safe.java': java`
public class Safe {
}
`,
      'Lockable.java': java`
public interface Lockable {
    void lock();

    boolean unlock(int attempt);

    boolean isLocked();
}
`,
      ...demo('System.out.println("Try your safe here.");\n'),
    },
    solution: { 'Safe.java': java`
public class Safe implements Lockable {
    private int code;
    private boolean locked = true;

    public Safe(int code) {
        this.code = code;
    }

    @Override
    public void lock() {
        locked = true;
    }

    @Override
    public boolean unlock(int attempt) {
        if (attempt == code) {
            locked = false;
        }
        return !locked;
    }

    @Override
    public boolean isLocked() {
        return locked;
    }
}
` },
    tests: [
      { name: 'Starts locked', code: java`
Lockable s = new Safe(1234);
System.out.println(s.isLocked());
` },
      { name: 'Wrong code, then right code', code: java`
Lockable s = new Safe(1234);
System.out.println(s.unlock(1111) + " " + s.isLocked());
System.out.println(s.unlock(1234) + " " + s.isLocked());
` },
      { name: 'Lock again', code: java`
Lockable s = new Safe(7);
s.unlock(7);
s.lock();
System.out.println(s.isLocked() + " " + s.unlock(8));
` },
      { name: 'A wrong code does not close an open safe', code: java`
Lockable s = new Safe(7);
s.unlock(7);
System.out.println(s.unlock(8) + " " + s.isLocked());
` },
      allPrivate('Safe'),
    ],
    hints: [
      { en: 'Write `implements Lockable`. All three methods must be `public`.', ar: 'اكتب `implements Lockable`. ويجب أن تكون الدوال الثلاث `public`.' },
      { en: 'You need two fields: the code and a `boolean locked` that starts as `true`.', ar: 'تحتاج إلى حقلين: الرمز `code` ومتغير `boolean locked` يبدأ بالقيمة `true`.' },
      { en: 'In `unlock`, only change the state when the code is right. At the end, `return !locked;`.', ar: 'في `unlock` غيّر الحالة فقط عندما يكون الرمز صحيحًا. وفي النهاية `return !locked;`.' },
    ],
    note: { en: 'The tests use the type `Lockable`, not `Safe`. They would also work with a door or a phone that keeps the same promise.', ar: 'تستخدم الاختبارات النوع `Lockable` وليس `Safe`. وستعمل أيضًا مع باب أو جوال ينفذ الوعد نفسه.' },
  },
  {
    id: 'p3',
    title: 'Movies in order',
    level: 'easy',
    prompt: 'Complete `Movie` so that `Arrays.sort` can sort an array of movies. The older movie comes first. Movies from the same year are sorted by title in alphabetical order.',
    starter: {
      'Movie.java': java`
public class Movie {
    private String title;
    private int year;

    public Movie(String title, int year) {
        this.title = title;
        this.year = year;
    }

    @Override
    public String toString() {
        return title + " " + year;
    }
}
`,
      ...demo('Movie[] list = {new Movie("Up", 2009), new Movie("Cars", 2006)};\n// java.util.Arrays.sort(list);\nSystem.out.println(java.util.Arrays.toString(list));\n'),
    },
    solution: { 'Movie.java': java`
public class Movie implements Comparable<Movie> {
    private String title;
    private int year;

    public Movie(String title, int year) {
        this.title = title;
        this.year = year;
    }

    @Override
    public int compareTo(Movie other) {
        if (year != other.year) {
            return Integer.compare(year, other.year);
        }
        return title.compareTo(other.title);
    }

    @Override
    public String toString() {
        return title + " " + year;
    }
}
` },
    tests: [
      { name: 'By year', code: java`
Movie[] list = {new Movie("Wadjda", 2012), new Movie("Up", 2009),
    new Movie("Cars", 2006)};
Arrays.sort(list);
System.out.println(Arrays.toString(list));
` },
      { name: 'Same year', code: java`
Movie[] list = {new Movie("Soul", 2020), new Movie("Onward", 2020),
    new Movie("Coco", 2017)};
Arrays.sort(list);
System.out.println(Arrays.toString(list));
` },
      { name: 'The sign of compareTo', code: java`
Movie a = new Movie("Up", 2009);
Movie b = new Movie("Coco", 2017);
System.out.println(a.compareTo(b) < 0);
System.out.println(b.compareTo(a) > 0);
System.out.println(a.compareTo(new Movie("Up", 2009)));
` },
      { name: 'It is a Comparable', code: java`
Object m = new Movie("Up", 2009);
System.out.println(m instanceof Comparable);
` },
    ],
    hints: [
      { en: 'The class line becomes `public class Movie implements Comparable<Movie>`.', ar: 'يصبح سطر الصنف `public class Movie implements Comparable<Movie>`.' },
      { en: 'Write `public int compareTo(Movie other)`. If the years differ, return `Integer.compare(year, other.year)`.', ar: 'اكتب `public int compareTo(Movie other)`. إذا اختلفت السنتان أرجع `Integer.compare(year, other.year)`.' },
      { en: 'Otherwise the titles decide. `String` already has a `compareTo`.', ar: 'وإلا يقرر العنوان. الصنف `String` يملك `compareTo` جاهزة.' },
    ],
    note: { en: '`other.year` works although `year` is private, because the code is inside the same class.', ar: 'تعمل `other.year` مع أن `year` خاص، لأن الكود داخل الصنف نفسه.' },
  },
  {
    id: 'p4',
    title: 'What did I get?',
    level: 'medium',
    prompt: 'Complete `describe(Object o)` in `Inspector`. It returns a text that depends on the object:\n\n- `null` gives `nothing`\n- an `Integer` gives `number`, a space and its double, so 21 gives `number 42`\n- a `String` gives `text of 4` for a text with 4 characters\n- an `int[]` gives `array of 3` for an array of length 3\n- anything else gives `a` and the simple name of its class, such as `a Double`',
    starter: {
      'Inspector.java': java`
public class Inspector {
    public static String describe(Object o) {
        return "";
    }
}
`,
      ...demo('System.out.println(Inspector.describe(21));\nSystem.out.println(Inspector.describe("java"));\n'),
    },
    solution: { 'Inspector.java': java`
public class Inspector {
    public static String describe(Object o) {
        if (o == null) {
            return "nothing";
        }
        if (o instanceof Integer) {
            return "number " + (Integer) o * 2;
        }
        if (o instanceof String) {
            return "text of " + ((String) o).length();
        }
        if (o instanceof int[]) {
            return "array of " + ((int[]) o).length;
        }
        return "a " + o.getClass().getSimpleName();
    }
}
` },
    tests: [
      { name: 'Integer', code: java`
System.out.println(Inspector.describe(21));
System.out.println(Inspector.describe(-3));
` },
      { name: 'String', code: java`
System.out.println(Inspector.describe("java"));
System.out.println(Inspector.describe(""));
` },
      { name: 'Array', code: java`
System.out.println(Inspector.describe(new int[] {4, 5, 6}));
` },
      { name: 'Other classes', code: java`
System.out.println(Inspector.describe(2.5));
System.out.println(Inspector.describe('x'));
System.out.println(Inspector.describe(new StringBuilder("ab")));
` },
      { name: 'null', code: java`
System.out.println(Inspector.describe(null));
` },
    ],
    hints: [
      { en: 'Test for `null` first. `o.getClass()` would crash on it.', ar: 'افحص `null` أولًا، لأن `o.getClass()` تتوقف بخطأ معها.' },
      { en: 'Each case is a check and a cast: `o instanceof String` and then `((String) o).length()`.', ar: 'كل حالة فحص ثم تحويل: `o instanceof String` ثم `((String) o).length()`.' },
      { en: 'The outer brackets matter. In `(String) o.length()`, Java looks for `length()` in `Object` first.', ar: 'الأقواس الخارجية مهمة. في `(String) o.length()` تبحث Java عن `length()` في `Object` أولًا.' },
    ],
    note: { en: 'The number 21 is an `int`, but an `Object` variable needs an object. Java wraps it in an `Integer` by itself.', ar: 'العدد 21 من نوع `int` لكن متغير `Object` يحتاج إلى كائن. تغلّفه Java في `Integer` تلقائيًا.' },
  },
  {
    id: 'p5',
    title: 'Top students',
    level: 'medium',
    prompt: '`Student` is given. Write `ByGrade`, which implements `Comparator<Student>`. The higher grade comes first. Equal grades are sorted by name in alphabetical order.\n\nThen complete `top(Student[] students, int n)` in `Honors`. It returns a new array with the best `n` students in that order, or all of them if there are fewer than `n`. The given array must stay unchanged.',
    starter: {
      'ByGrade.java': java`
public class ByGrade {
}
`,
      'Honors.java': java`
import java.util.Arrays;

public class Honors {
    public static Student[] top(Student[] students, int n) {
        return students;
    }
}
`,
      'Student.java': java`
public class Student {
    private String name;
    private double grade;

    public Student(String name, double grade) {
        this.name = name;
        this.grade = grade;
    }

    public String getName() {
        return name;
    }

    public double getGrade() {
        return grade;
    }

    @Override
    public String toString() {
        return name + " " + grade;
    }
}
`,
      ...demo('Student a = new Student("Omar", 80);\nStudent b = new Student("Hind", 95);\nStudent[] best = Honors.top(new Student[] {a, b}, 1);\nSystem.out.println(java.util.Arrays.toString(best));\n'),
    },
    solution: {
      'ByGrade.java': java`
import java.util.Comparator;

public class ByGrade implements Comparator<Student> {
    @Override
    public int compare(Student a, Student b) {
        if (a.getGrade() != b.getGrade()) {
            return Double.compare(b.getGrade(), a.getGrade());
        }
        return a.getName().compareTo(b.getName());
    }
}
`,
      'Honors.java': java`
import java.util.Arrays;

public class Honors {
    public static Student[] top(Student[] students, int n) {
        Student[] sorted = Arrays.copyOf(students, students.length);
        Arrays.sort(sorted, new ByGrade());
        return Arrays.copyOf(sorted, Math.min(n, sorted.length));
    }
}
`,
    },
    tests: [
      { name: 'Comparator', code: java`
Comparator<Student> c = new ByGrade();
Student a = new Student("Omar", 80);
Student b = new Student("Hind", 80.5);
System.out.println(c.compare(b, a) < 0);
System.out.println(c.compare(a, b) > 0);
System.out.println(c.compare(a, new Student("Omar", 80)));
` },
      { name: 'The best two', code: java`
Student[] all = {new Student("Omar", 80), new Student("Hind", 95),
    new Student("Zaid", 91), new Student("Amal", 60)};
System.out.println(Arrays.toString(Honors.top(all, 2)));
` },
      { name: 'Equal grades', code: java`
Student[] all = {new Student("Omar", 90), new Student("Hind", 90),
    new Student("Zaid", 91)};
System.out.println(Arrays.toString(Honors.top(all, 3)));
` },
      { name: 'Fewer students than n', code: java`
Student[] all = {new Student("Omar", 80)};
System.out.println(Arrays.toString(Honors.top(all, 5)));
` },
      { name: 'The given array stays the same', code: java`
Student[] all = {new Student("Omar", 80), new Student("Hind", 95)};
Honors.top(all, 2);
System.out.println(Arrays.toString(all));
` },
    ],
    hints: [
      { en: '`ByGrade` needs `import java.util.Comparator;` and the method `public int compare(Student a, Student b)`.', ar: 'يحتاج `ByGrade` إلى `import java.util.Comparator;` والدالة `public int compare(Student a, Student b)`.' },
      { en: 'For the highest first, swap the two: `Double.compare(b.getGrade(), a.getGrade())`.', ar: 'ليأتي الأعلى أولًا بدّل بينهما: `Double.compare(b.getGrade(), a.getGrade())`.' },
      { en: 'Sort a copy: `Arrays.copyOf(students, students.length)`. A second `copyOf` with `Math.min(n, ...)` cuts it to size.', ar: 'رتّب نسخة: `Arrays.copyOf(students, students.length)`. ثم تقصّها `copyOf` ثانية مع `Math.min(n, ...)`.' },
    ],
    note: { en: 'Never write `(int) (b.getGrade() - a.getGrade())`. A difference of 0.5 becomes 0, and the two would count as equal.', ar: 'لا تكتب أبدًا `(int) (b.getGrade() - a.getGrade())`. الفرق 0.5 يصبح 0 فيُحسب الاثنان متساويين.' },
  },
  {
    id: 'p6',
    title: 'Your own rule',
    level: 'medium',
    prompt: 'Write the interface `NumberRule` with one method, `boolean accepts(int n)`. The tests will pass lambdas for it.\n\nThen complete two methods in `Filter`. `count(int[] numbers, NumberRule rule)` returns how many numbers the rule accepts. `keep(int[] numbers, NumberRule rule)` returns a new array with only those numbers, in the same order.',
    starter: {
      'NumberRule.java': java`
public interface NumberRule {
}
`,
      'Filter.java': java`
public class Filter {
    public static int count(int[] numbers, NumberRule rule) {
        return 0;
    }

    public static int[] keep(int[] numbers, NumberRule rule) {
        return numbers;
    }
}
`,
      ...demo('int[] numbers = {3, 8, 5, 10};\n// System.out.println(Filter.count(numbers, n -> n > 4));\nSystem.out.println(numbers.length);\n'),
    },
    solution: {
      'NumberRule.java': java`
public interface NumberRule {
    boolean accepts(int n);
}
`,
      'Filter.java': java`
public class Filter {
    public static int count(int[] numbers, NumberRule rule) {
        int count = 0;
        for (int n : numbers) {
            if (rule.accepts(n)) {
                count++;
            }
        }
        return count;
    }

    public static int[] keep(int[] numbers, NumberRule rule) {
        int[] result = new int[count(numbers, rule)];
        int next = 0;
        for (int n : numbers) {
            if (rule.accepts(n)) {
                result[next] = n;
                next++;
            }
        }
        return result;
    }
}
`,
    },
    tests: [
      { name: 'Count', code: java`
int[] numbers = {3, 8, 5, 10};
System.out.println(Filter.count(numbers, n -> n > 4));
System.out.println(Filter.count(numbers, n -> n % 2 == 0));
` },
      { name: 'Keep', code: java`
int[] numbers = {3, 8, 5, 10};
int[] even = Filter.keep(numbers, n -> n % 2 == 0);
System.out.println(Arrays.toString(even));
System.out.println(Arrays.toString(numbers));
` },
      { name: 'Nothing accepted', code: java`
int[] numbers = {1, 2};
System.out.println(Filter.count(numbers, n -> false));
System.out.println(Filter.keep(numbers, n -> false).length);
` },
      { name: 'A class as the rule', code: java`
class Near implements NumberRule {
    public boolean accepts(int n) {
        return Math.abs(n - 10) <= 2;
    }
}
int[] numbers = {8, 13, 12, 7};
System.out.println(Arrays.toString(Filter.keep(numbers, new Near())));
` },
    ],
    hints: [
      { en: 'Inside the interface you need only one line: `boolean accepts(int n);`.', ar: 'تحتاج داخل الواجهة إلى سطر واحد فقط: `boolean accepts(int n);`.' },
      { en: 'The rule is an object. Ask it for each number: `if (rule.accepts(n))`.', ar: 'القاعدة كائن. اسألها عن كل عدد: `if (rule.accepts(n))`.' },
      { en: 'The new array needs a length first. `count(numbers, rule)` gives it.', ar: 'تحتاج المصفوفة الجديدة إلى الطول أولًا، وتعطيك إياه `count(numbers, rule)`.' },
    ],
    note: { en: 'A lambda is only a short way to write an object with one method. Java 8 has a ready interface like yours, called `IntPredicate`.', ar: 'تعبير lambda طريقة قصيرة لكتابة كائن له دالة واحدة. وفي Java 8 واجهة جاهزة مثل واجهتك اسمها `IntPredicate`.' },
  },
  {
    id: 'p7',
    title: 'Shapes that grow',
    level: 'exam',
    prompt: '`Resizable` is given. Write the abstract class `Shape`, which implements `Comparable<Shape>`. It has the abstract method `double area()`, and the smaller area comes first in `compareTo`. Its `toString` gives the class name and the area with one decimal place, such as `Square 9.0`.\n\n`Square(double side)` extends `Shape` and implements `Resizable`. `Hexagon(double area)` extends `Shape` only.\n\nIn `ShapeTools`, complete `growAll(Shape[] shapes, double factor)`. It resizes every shape that is `Resizable` and returns how many were resized. Resizing a square multiplies its side by the factor. A factor of 0 or less changes nothing, and the method returns 0.',
    starter: {
      'Shape.java': java`
public class Shape {
}
`,
      'Square.java': java`
public class Square {
}
`,
      'Hexagon.java': java`
public class Hexagon {
}
`,
      'ShapeTools.java': java`
public class ShapeTools {
    public static int growAll(Shape[] shapes, double factor) {
        return 0;
    }
}
`,
      'Resizable.java': java`
public interface Resizable {
    void resize(double factor);
}
`,
      ...demo('System.out.println("Draw your shapes here.");\n'),
    },
    solution: {
      'Shape.java': java`
public abstract class Shape implements Comparable<Shape> {
    public abstract double area();

    @Override
    public int compareTo(Shape other) {
        return Double.compare(area(), other.area());
    }

    @Override
    public String toString() {
        String name = getClass().getSimpleName();
        return String.format("%s %.1f", name, area());
    }
}
`,
      'Square.java': java`
public class Square extends Shape implements Resizable {
    private double side;

    public Square(double side) {
        this.side = side;
    }

    @Override
    public double area() {
        return side * side;
    }

    @Override
    public void resize(double factor) {
        side *= factor;
    }
}
`,
      'Hexagon.java': java`
public class Hexagon extends Shape {
    private double area;

    public Hexagon(double area) {
        this.area = area;
    }

    @Override
    public double area() {
        return area;
    }
}
`,
      'ShapeTools.java': java`
public class ShapeTools {
    public static int growAll(Shape[] shapes, double factor) {
        if (factor <= 0) {
            return 0;
        }
        int resized = 0;
        for (Shape s : shapes) {
            if (s instanceof Resizable) {
                ((Resizable) s).resize(factor);
                resized++;
            }
        }
        return resized;
    }
}
`,
    },
    tests: [
      { name: 'Text of each shape', code: java`
Shape[] all = {new Square(3), new Hexagon(7.26)};
System.out.println(all[0]);
System.out.println(all[1]);
` },
      { name: 'Sorted by area', code: java`
Shape[] all = {new Square(3), new Hexagon(7.5), new Square(1)};
Arrays.sort(all);
System.out.println(Arrays.toString(all));
System.out.println(new Square(2).compareTo(new Hexagon(4)));
` },
      { name: 'Grow', code: java`
Shape[] all = {new Square(3), new Hexagon(7.5), new Square(1)};
System.out.println(ShapeTools.growAll(all, 2));
System.out.println(Arrays.toString(all));
` },
      { name: 'Factor 0', code: java`
Shape[] all = {new Square(3)};
System.out.println(ShapeTools.growAll(all, 0) + " " + all[0]);
System.out.println(ShapeTools.growAll(all, -2) + " " + all[0]);
` },
      { name: 'Shape is abstract', code: java`
System.out.println(java.lang.reflect.Modifier.isAbstract(
        Shape.class.getModifiers()));
System.out.println(new Hexagon(1) instanceof Resizable);
` },
    ],
    hints: [
      { en: 'Start with `public abstract class Shape implements Comparable<Shape>`. `compareTo` can already call `area()`.', ar: 'ابدأ بالسطر `public abstract class Shape implements Comparable<Shape>`. تستطيع `compareTo` استدعاء `area()` من الآن.' },
      { en: 'The name comes from `getClass().getSimpleName()`, and `String.format("%.1f", x)` gives one decimal place.', ar: 'يأتي الاسم من `getClass().getSimpleName()`، وتعطي `String.format("%.1f", x)` خانة عشرية واحدة.' },
      { en: 'The array has the type `Shape`, which has no `resize`. Check and cast to the interface: `((Resizable) s).resize(factor)`.', ar: 'المصفوفة من نوع `Shape` الذي لا يملك `resize`. افحص ثم حوّل إلى الواجهة: `((Resizable) s).resize(factor)`.' },
    ],
    note: { en: 'You cast to an interface, not to `Square`. A new class that is `Resizable` will work without any change in `ShapeTools`.', ar: 'حوّلت إلى واجهة وليس إلى `Square`. أي صنف جديد من نوع `Resizable` سيعمل بدون تغيير في `ShapeTools`.' },
  },
  {
    id: 'p8',
    title: 'Sort it yourself',
    level: 'exam',
    prompt: '`Task` is given. In `TaskSorter`, write `sort(Task[] tasks, Comparator<Task> order)` without `Arrays.sort` or any other ready sort. Tasks that are equal for the comparator must keep their old order.\n\nComplete `Task` so that it implements `Comparable<Task>`: the higher priority comes first, and equal priorities are ordered by fewer minutes.\n\nThen write `sort(Task[] tasks)`, which uses that natural order and calls your first method.',
    starter: {
      'TaskSorter.java': java`
import java.util.Comparator;

public class TaskSorter {
    public static void sort(Task[] tasks, Comparator<Task> order) {
    }
}
`,
      'Task.java': java`
public class Task {
    private String name;
    private int priority;
    private int minutes;

    public Task(String name, int priority, int minutes) {
        this.name = name;
        this.priority = priority;
        this.minutes = minutes;
    }

    public String getName() {
        return name;
    }

    public int getMinutes() {
        return minutes;
    }

    @Override
    public String toString() {
        return name;
    }
}
`,
      ...demo('Task[] all = {new Task("read", 1, 30), new Task("code", 3, 60)};\nTaskSorter.sort(all, (a, b) -> a.getMinutes() - b.getMinutes());\nSystem.out.println(java.util.Arrays.toString(all));\n'),
    },
    solution: {
      'TaskSorter.java': java`
import java.util.Comparator;

public class TaskSorter {
    public static void sort(Task[] tasks, Comparator<Task> order) {
        for (int i = 1; i < tasks.length; i++) {
            Task current = tasks[i];
            int j = i - 1;
            while (j >= 0 && order.compare(tasks[j], current) > 0) {
                tasks[j + 1] = tasks[j];
                j--;
            }
            tasks[j + 1] = current;
        }
    }

    public static void sort(Task[] tasks) {
        sort(tasks, (a, b) -> a.compareTo(b));
    }
}
`,
      'Task.java': java`
public class Task implements Comparable<Task> {
    private String name;
    private int priority;
    private int minutes;

    public Task(String name, int priority, int minutes) {
        this.name = name;
        this.priority = priority;
        this.minutes = minutes;
    }

    public String getName() {
        return name;
    }

    public int getMinutes() {
        return minutes;
    }

    @Override
    public int compareTo(Task other) {
        if (priority != other.priority) {
            return Integer.compare(other.priority, priority);
        }
        return Integer.compare(minutes, other.minutes);
    }

    @Override
    public String toString() {
        return name;
    }
}
`,
    },
    tests: [
      { name: 'By minutes', code: java`
Task[] all = {new Task("read", 1, 30), new Task("code", 3, 60),
    new Task("mail", 2, 5)};
TaskSorter.sort(all,
        (a, b) -> Integer.compare(a.getMinutes(), b.getMinutes()));
System.out.println(Arrays.toString(all));
` },
      { name: 'Equal tasks keep their order', code: java`
Task[] all = {new Task("d", 1, 9), new Task("b", 1, 5),
    new Task("a", 1, 9), new Task("c", 1, 5)};
TaskSorter.sort(all,
        (x, y) -> Integer.compare(x.getMinutes(), y.getMinutes()));
System.out.println(Arrays.toString(all));
` },
      { name: 'Natural order', code: java`
Task[] all = {new Task("read", 1, 30), new Task("code", 3, 60),
    new Task("mail", 2, 5), new Task("test", 3, 20)};
TaskSorter.sort(all);
System.out.println(Arrays.toString(all));
Arrays.sort(all);
System.out.println(Arrays.toString(all));
` },
      { name: 'Empty array and one task', code: java`
Task[] none = {};
Task[] one = {new Task("read", 1, 30)};
TaskSorter.sort(none);
TaskSorter.sort(one);
System.out.println(Arrays.toString(none) + Arrays.toString(one));
` },
      { name: 'By name, reversed', code: java`
Task[] all = {new Task("b", 1, 1), new Task("c", 1, 1),
    new Task("a", 1, 1), new Task("d", 1, 1)};
TaskSorter.sort(all, (x, y) -> y.getName().compareTo(x.getName()));
System.out.println(Arrays.toString(all));
` },
    ],
    hints: [
      { en: 'Insertion sort fits well: take each task and move it left while the one before it is larger.', ar: 'ترتيب الإدراج مناسب: خذ كل مهمة وحرّكها يسارًا ما دامت `order.compare` تقول إن السابقة أكبر.' },
      { en: 'Move only while `order.compare(tasks[j], current) > 0`. With `>= 0`, equal tasks would change places.', ar: 'حرّك فقط ما دام `order.compare(tasks[j], current) > 0`. ومع `>= 0` تتبدل المهام المتساوية.' },
      { en: 'The second method needs one line. A lambda can turn the natural order into a comparator: `(a, b) -> a.compareTo(b)`.', ar: 'تحتاج الدالة الثانية إلى سطر واحد. يحوّل تعبير lambda الترتيب الطبيعي إلى مقارن: `(a, b) -> a.compareTo(b)`.' },
    ],
    note: { en: 'The sorting code knows nothing about priorities or minutes. The comparator holds that decision, so one method covers every order.', ar: 'لا يعرف كود الترتيب شيئًا عن الأولوية أو الدقائق. القرار داخل `Comparator`، لذلك تكفي دالة واحدة لكل ترتيب.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'One wrong word',
    level: 'easy',
    task: 'The robot should be a `Worker` and print `Welding`.',
    files: { 'Main.java': java`
interface Worker {
    String work();
}

class Machine {
    protected int hours = 0;
}

class Robot extends Machine, Worker {
    @Override
    public String work() {
        hours++;
        return "Welding";
    }
}

public class Main {
    public static void main(String[] args) {
        Worker w = new Robot();
        System.out.println(w.work());
    }
}
` },
    line: 'class Robot extends Machine, Worker {',
    fix: 'class Robot extends Machine implements Worker {',
    result: 'does not compile',
    why: { en: 'After `extends` there is room for one class only. Interfaces come after `implements`, and there may be several, separated by commas.', ar: 'بعد `extends` يُسمح بصنف واحد فقط. أما الواجهات فتأتي بعد `implements`، ويمكن أن تكون عدة واجهات تفصل بينها فواصل.' },
  },
  {
    id: 'b2',
    title: 'Upside-down ranking',
    level: 'easy',
    task: 'The team with the most points should come first: `[Noor 9, Fajr 7, Badr 4]`.',
    files: { 'Main.java': java`
import java.util.Arrays;

class Team {
    String name;
    int points;

    Team(String name, int points) {
        this.name = name;
        this.points = points;
    }

    @Override
    public String toString() {
        return name + " " + points;
    }
}

public class Main {
    public static void main(String[] args) {
        Team[] table = {
            new Team("Fajr", 7), new Team("Badr", 4),
            new Team("Noor", 9)
        };
        Arrays.sort(table, (a, b) ->
                Integer.compare(a.points, b.points));
        System.out.println(Arrays.toString(table));
    }
}
` },
    line: 'Integer.compare(a.points, b.points));',
    fix: 'Integer.compare(b.points, a.points));',
    result: 'wrong output',
    why: { en: '`compare(a, b)` with `a` first gives the smallest first. Swap the two for the largest first.', ar: 'تعطي `compare(a, b)` مع `a` أولًا الأصغر في البداية. بدّل بينهما ليأتي الأكبر أولًا.' },
  },
  {
    id: 'b3',
    title: 'It has compareTo, but it crashes',
    level: 'medium',
    task: 'The program should print the parcels from light to heavy.',
    files: {
      'Parcel.java': java`
public class Parcel {
    private int grams;

    public Parcel(int grams) {
        this.grams = grams;
    }

    public int compareTo(Parcel other) {
        return Integer.compare(grams, other.grams);
    }

    @Override
    public String toString() {
        return grams + "g";
    }
}
`,
      'Main.java': java`
import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        Parcel[] all = {
            new Parcel(900), new Parcel(250), new Parcel(400)
        };
        System.out.println("Sorting " + all.length);
        Arrays.sort(all);
        System.out.println(Arrays.toString(all));
    }
}
`,
    },
    line: 'public class Parcel {',
    fix: 'public class Parcel implements Comparable<Parcel> {',
    result: 'crashes',
    why: { en: '`Arrays.sort` casts each object to `Comparable`. A method with the right name is not enough, the class must also say `implements`. `@Override` on `compareTo` would have shown this at compile time.', ar: 'تحوّل `Arrays.sort` كل كائن إلى `Comparable`. لا يكفي وجود دالة بالاسم الصحيح، بل يجب أن يكتب الصنف `implements`. ولو كتبت `@Override` فوق `compareTo` لظهر الخطأ عند الترجمة.' },
  },
  {
    id: 'b4',
    title: 'The discount nobody gets',
    level: 'exam',
    task: 'Members get 10 percent off. The program should print `180.0` and then `200.0`.',
    files: { 'Main.java': java`
interface Customer {
    default double pay(double price) {
        return price;
    }
}

class Guest implements Customer {
}

class Member implements Customer {
    public double pay(int price) {
        return price * 0.9;
    }
}

public class Main {
    public static void main(String[] args) {
        Customer[] line = {new Member(), new Guest()};
        for (Customer c : line) {
            System.out.println(c.pay(200));
        }
    }
}
` },
    line: 'public double pay(int price) {',
    fix: 'public double pay(double price) {',
    result: 'wrong output',
    why: { en: 'The parameter types differ, so `pay(int)` is a new method and not an override. Through a `Customer` variable, only `pay(double)` exists. `@Override` would have caught it.', ar: 'نوع المعامل مختلف، لذلك `pay(int)` دالة جديدة وليست إعادة تعريف. ومن خلال متغير `Customer` لا توجد إلا `pay(double)`. كانت `@Override` ستكشف الخطأ.' },
  },
]
