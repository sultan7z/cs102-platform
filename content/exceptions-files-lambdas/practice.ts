import { allPrivate, demo, java, type Bug, type Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'Numbers you can trust',
    level: 'easy',
    prompt: 'Complete two methods in `Numbers`.\n\n`parse(String text, int fallback)` returns the whole number in the text. Spaces around it are allowed. If the text is not a whole number or is `null`, it returns the fallback.\n\n`sum(String[] texts)` adds up all whole numbers in the array and ignores everything else.',
    starter: {
      'Numbers.java': java`
public class Numbers {
    public static int parse(String text, int fallback) {
        return Integer.parseInt(text);
    }

    public static int sum(String[] texts) {
        return 0;
    }
}
`,
      ...demo('System.out.println(Numbers.parse("42", 0));\nSystem.out.println(Numbers.parse("4x", -1));\n'),
    },
    solution: { 'Numbers.java': java`
public class Numbers {
    public static int parse(String text, int fallback) {
        if (text == null) {
            return fallback;
        }
        try {
            return Integer.parseInt(text.trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    public static int sum(String[] texts) {
        int sum = 0;
        for (String text : texts) {
            sum += parse(text, 0);
        }
        return sum;
    }
}
` },
    tests: [
      { name: 'Good numbers', code: java`
System.out.println(Numbers.parse("42", 0));
System.out.println(Numbers.parse("  -7 ", 0));
` },
      { name: 'Bad texts', code: java`
System.out.println(Numbers.parse("4x", -1));
System.out.println(Numbers.parse("", 5) + " "
        + Numbers.parse("2.5", 6));
` },
      { name: 'null', code: java`
System.out.println(Numbers.parse(null, 9));
` },
      { name: 'Sum', code: java`
String[] t = {"10", "ten", " 5", null, "-3", "99999999999"};
System.out.println(Numbers.sum(t));
System.out.println(Numbers.sum(new String[0]));
` },
    ],
    hints: [
      { en: 'Put `Integer.parseInt(...)` into a `try` block and return the fallback in the `catch`.', ar: 'ضع `Integer.parseInt(...)` داخل `try` وأرجع القيمة البديلة في `catch`.' },
      { en: 'The type is `NumberFormatException`. `text.trim()` removes the spaces, but it crashes on `null`, so check that first.', ar: 'النوع هو `NumberFormatException`. تحذف `text.trim()` المسافات لكنها تتوقف بخطأ مع `null`، فافحصه أولًا.' },
      { en: '`sum` can use your own method: `parse(text, 0)` adds nothing for a bad text.', ar: 'تستطيع `sum` استخدام دالتك: لا تضيف `parse(text, 0)` شيئًا مع النص الخطأ.' },
    ],
    note: { en: 'Catch only `NumberFormatException` here. A general `Exception` would also hide mistakes in your own code.', ar: 'التقط هنا `NumberFormatException` فقط. النوع العام `Exception` يخفي أيضًا أخطاء كودك أنت.' },
  },
  {
    id: 'p2',
    title: 'An oven with limits',
    level: 'easy',
    prompt: 'Complete `Oven`. A new oven has the temperature 0.\n\n`setTemperature(int t)` throws an `IllegalArgumentException` with a message such as `Bad temperature: 400` if `t` is below 0 or above 250. The old temperature then stays.\n\n`bake(int minutes)` throws an `IllegalStateException` with the message `The oven is cold` if the temperature is below 100. Otherwise it returns a text such as `Baking 20 min at 180`.',
    starter: {
      'Oven.java': java`
public class Oven {
    private int temperature;

    public void setTemperature(int t) {
        temperature = t;
    }

    public int getTemperature() {
        return temperature;
    }

    public String bake(int minutes) {
        return "";
    }
}
`,
      ...demo('Oven oven = new Oven();\noven.setTemperature(180);\nSystem.out.println(oven.bake(20));\n'),
    },
    solution: { 'Oven.java': java`
public class Oven {
    private int temperature;

    public void setTemperature(int t) {
        if (t < 0 || t > 250) {
            throw new IllegalArgumentException(
                    "Bad temperature: " + t);
        }
        temperature = t;
    }

    public int getTemperature() {
        return temperature;
    }

    public String bake(int minutes) {
        if (temperature < 100) {
            throw new IllegalStateException("The oven is cold");
        }
        return "Baking " + minutes + " min at " + temperature;
    }
}
` },
    tests: [
      { name: 'Normal use', code: java`
Oven oven = new Oven();
oven.setTemperature(180);
System.out.println(oven.bake(20));
oven.setTemperature(250);
System.out.println(oven.bake(5));
` },
      { name: 'Bad temperatures', code: java`
Oven oven = new Oven();
oven.setTemperature(120);
for (int t : new int[] {400, -1, 251}) {
    try {
        oven.setTemperature(t);
        System.out.println("no exception");
    } catch (IllegalArgumentException e) {
        System.out.println(e.getMessage());
    }
}
System.out.println(oven.getTemperature());
` },
      { name: 'Cold oven', code: java`
Oven oven = new Oven();
try {
    System.out.println(oven.bake(10));
} catch (IllegalStateException e) {
    System.out.println(e.getMessage());
}
oven.setTemperature(100);
System.out.println(oven.bake(10));
` },
    ],
    hints: [
      { en: 'Check first and change the field last. Then a bad value can never get in.', ar: 'افحص أولًا وغيّر الحقل `temperature` أخيرًا. عندها لا تدخل قيمة خاطئة أبدًا.' },
      { en: 'The pattern is `if (...) { throw new IllegalArgumentException("..."); }`.', ar: 'النمط هو `if (...) { throw new IllegalArgumentException("..."); }`.' },
      { en: 'No `else` is needed. `throw` leaves the method at once.', ar: 'لا حاجة إلى `else`، لأن `throw` تخرج من الدالة فورًا.' },
    ],
    note: { en: 'Both types are unchecked, so the methods need no `throws`. They tell the programmer about a wrong call.', ar: 'النوعان غير مفحوصين، فلا تحتاج الدالتان إلى `throws`. وهما تنبهان المبرمج إلى استدعاء خطأ.' },
  },
  {
    id: 'p3',
    title: 'Save and count',
    level: 'easy',
    prompt: 'Complete three methods in `NameFile`.\n\n- `save(String file, String[] names)` writes one name per line. An old file is replaced.\n- `append(String file, String name)` adds one line at the end. If the file does not exist, it is created.\n- `count(String file)` returns the number of lines that are not empty.\n\nAll three announce `throws IOException`.',
    starter: {
      'NameFile.java': java`
import java.io.*;
import java.util.Scanner;

public class NameFile {
    public static void save(String file, String[] names)
            throws IOException {
    }

    public static void append(String file, String name)
            throws IOException {
    }

    public static int count(String file) throws IOException {
        return 0;
    }
}
`,
      ...demo('NameFile.save("a.txt", new String[] {"Ali", "Sara"});\nSystem.out.println(NameFile.count("a.txt"));\n', 'Exception'),
    },
    solution: { 'NameFile.java': java`
import java.io.*;
import java.util.Scanner;

public class NameFile {
    public static void save(String file, String[] names)
            throws IOException {
        try (PrintWriter out = new PrintWriter(file)) {
            for (String name : names) {
                out.println(name);
            }
        }
    }

    public static void append(String file, String name)
            throws IOException {
        try (PrintWriter out = new PrintWriter(
                new FileWriter(file, true))) {
            out.println(name);
        }
    }

    public static int count(String file) throws IOException {
        int count = 0;
        try (Scanner in = new Scanner(new File(file))) {
            while (in.hasNextLine()) {
                if (!in.nextLine().isEmpty()) {
                    count++;
                }
            }
        }
        return count;
    }
}
` },
    tests: [
      { name: 'Save', code: java`
NameFile.save("a.txt", new String[] {"Ali", "Sara Omar"});
Scanner in = new Scanner(new java.io.File("a.txt"));
while (in.hasNextLine()) {
    System.out.println("[" + in.nextLine() + "]");
}
` },
      { name: 'Save replaces the old file', code: java`
NameFile.save("a.txt", new String[] {"Ali", "Sara", "Omar"});
NameFile.save("a.txt", new String[] {"Hind"});
System.out.println(NameFile.count("a.txt"));
` },
      { name: 'Append', code: java`
NameFile.append("b.txt", "Ali");
NameFile.append("b.txt", "Sara");
Scanner in = new Scanner(new java.io.File("b.txt"));
System.out.println(in.nextLine() + "+" + in.nextLine());
System.out.println(NameFile.count("b.txt"));
` },
      { name: 'Empty lines', code: java`
NameFile.save("a.txt", new String[] {"Ali", "", "Omar", ""});
System.out.println(NameFile.count("a.txt"));
NameFile.save("a.txt", new String[0]);
System.out.println(NameFile.count("a.txt"));
` },
    ],
    hints: [
      { en: 'Open every file in the brackets of a `try (...)`. It is closed for you.', ar: 'افتح كل ملف داخل أقواس `try (...)`، وسيُغلق تلقائيًا.' },
      { en: '`new PrintWriter(file)` replaces the old content. For adding, use `new PrintWriter(new FileWriter(file, true))`.', ar: 'يستبدل `new PrintWriter(file)` المحتوى القديم. وللإضافة استخدم `new PrintWriter(new FileWriter(file, true))`.' },
      { en: 'Write `new Scanner(new File(file))`. `new Scanner(file)` would read the name itself as text.', ar: 'اكتب `new Scanner(new File(file))`. أما `new Scanner(file)` فتقرأ الاسم نفسه كنص.' },
    ],
    note: { en: 'NetBeans creates such files in the folder of the project, next to `src`.', ar: 'ينشئ NetBeans هذه الملفات في مجلد المشروع بجانب `src`.' },
  },
  {
    id: 'p4',
    title: 'Not enough seats',
    level: 'medium',
    prompt: 'Write the checked exception `NoSeatsException`, which extends `Exception`. Its constructor takes the number of seats that are missing. The message is a text such as `3 seats missing`, and `getMissing()` returns the number.\n\nThen complete `Bus`. `book(int seats)` reduces the free seats. If there are not enough, it throws a `NoSeatsException` and changes nothing. Booking 0 or fewer seats throws an `IllegalArgumentException`.\n\n`bookAll(int[] groups)` tries to book every group in order, skips the groups that do not fit, and returns how many groups got their seats. It never throws a `NoSeatsException`.',
    starter: {
      'Bus.java': java`
public class Bus {
    private int free;

    public Bus(int seats) {
        free = seats;
    }

    public int getFree() {
        return free;
    }

    public void book(int seats) {
    }

    public int bookAll(int[] groups) {
        return 0;
    }
}
`,
      'NoSeatsException.java': java`
public class NoSeatsException {
}
`,
      ...demo('Bus bus = new Bus(10);\nbus.book(4);\nSystem.out.println(bus.getFree());\n', 'Exception'),
    },
    solution: {
      'Bus.java': java`
public class Bus {
    private int free;

    public Bus(int seats) {
        free = seats;
    }

    public int getFree() {
        return free;
    }

    public void book(int seats) throws NoSeatsException {
        if (seats <= 0) {
            throw new IllegalArgumentException("Bad number");
        }
        if (seats > free) {
            throw new NoSeatsException(seats - free);
        }
        free -= seats;
    }

    public int bookAll(int[] groups) {
        int booked = 0;
        for (int group : groups) {
            try {
                book(group);
                booked++;
            } catch (NoSeatsException e) {
                continue;
            }
        }
        return booked;
    }
}
`,
      'NoSeatsException.java': java`
public class NoSeatsException extends Exception {
    private int missing;

    public NoSeatsException(int missing) {
        super(missing + " seats missing");
        this.missing = missing;
    }

    public int getMissing() {
        return missing;
    }
}
`,
    },
    tests: [
      { name: 'Enough seats', code: java`
Bus bus = new Bus(10);
bus.book(4);
bus.book(6);
System.out.println(bus.getFree());
` },
      { name: 'Too many', code: java`
Bus bus = new Bus(10);
try {
    bus.book(13);
} catch (NoSeatsException e) {
    System.out.println(e.getMessage() + " " + e.getMissing());
}
System.out.println(bus.getFree());
` },
      { name: 'The exception is checked', code: java`
Exception e = new NoSeatsException(2);
Object o = e;
System.out.println(o instanceof RuntimeException);
System.out.println(e.getMessage());
` },
      { name: 'Zero seats', code: java`
Bus bus = new Bus(10);
try {
    bus.book(0);
} catch (IllegalArgumentException e) {
    System.out.println("refused " + bus.getFree());
}
` },
      { name: 'Several groups', code: java`
Bus bus = new Bus(10);
System.out.println(bus.bookAll(new int[] {6, 5, 3, 1, 1}));
System.out.println(bus.getFree());
` },
    ],
    hints: [
      { en: 'In the exception class, `super(missing + " seats missing");` sets the message.', ar: 'في صنف الاستثناء تحدد `super(missing + " seats missing");` الرسالة.' },
      { en: '`book` needs `throws NoSeatsException` in its header. Check both cases before you change `free`.', ar: 'تحتاج `book` إلى `throws NoSeatsException` في سطرها الأول. افحص الحالتين قبل تغيير `free`.' },
      { en: 'In `bookAll`, the `try` stands inside the loop. Outside of it, the first failure would end everything.', ar: 'في `bookAll` توضع `try` داخل الحلقة. لو كانت خارجها لأنهى أول فشل كل شيء.' },
    ],
    note: { en: 'Not enough seats is a normal situation that the caller should handle, so it is checked. A group of 0 is a mistake in the program, so it is unchecked.', ar: 'نقص المقاعد حالة عادية يجب أن يعالجها من يستدعي الدالة، لذلك الاستثناء `NoSeatsException` مفحوص. أما مجموعة عددها 0 فخطأ في البرنامج، لذلك استثناؤها غير مفحوص.' },
  },
  {
    id: 'p5',
    title: 'A messy file',
    level: 'medium',
    prompt: 'Each line of a file should hold one whole number, but some lines are wrong or empty. Complete `summary(String file)` in `NumberFile`. It never throws an exception.\n\nIt returns a text such as `sum 45, 2 bad`. Empty lines, also lines with only spaces, are ignored and do not count as bad. If the file does not exist, it returns `no file`.',
    starter: {
      'NumberFile.java': java`
import java.io.*;
import java.util.Scanner;

public class NumberFile {
    public static String summary(String file) {
        return "";
    }
}
`,
      ...demo('System.out.println(NumberFile.summary("missing.txt"));\n'),
    },
    solution: { 'NumberFile.java': java`
import java.io.*;
import java.util.Scanner;

public class NumberFile {
    public static String summary(String file) {
        int sum = 0;
        int bad = 0;
        try (Scanner in = new Scanner(new File(file))) {
            while (in.hasNextLine()) {
                String line = in.nextLine().trim();
                if (line.isEmpty()) {
                    continue;
                }
                try {
                    sum += Integer.parseInt(line);
                } catch (NumberFormatException e) {
                    bad++;
                }
            }
        } catch (FileNotFoundException e) {
            return "no file";
        }
        return "sum " + sum + ", " + bad + " bad";
    }
}
` },
    tests: [
      { name: 'Good and bad lines', code: java`
try (java.io.PrintWriter out = new java.io.PrintWriter("n.txt")) {
    out.println("40");
    out.println("abc");
    out.println(" 5 ");
    out.println("7 8");
}
System.out.println(NumberFile.summary("n.txt"));
` },
      { name: 'Empty lines', code: java`
try (java.io.PrintWriter out = new java.io.PrintWriter("n.txt")) {
    out.println("");
    out.println("   ");
    out.println("-3");
}
System.out.println(NumberFile.summary("n.txt"));
` },
      { name: 'Empty file', code: java`
new java.io.PrintWriter("n.txt").close();
System.out.println(NumberFile.summary("n.txt"));
` },
      { name: 'No file', code: java`
System.out.println(NumberFile.summary("missing.txt"));
` },
    ],
    hints: [
      { en: 'You need two `try` blocks: one around the whole file and one around `Integer.parseInt`.', ar: 'تحتاج إلى كتلتي `try`: واحدة حول الملف كله وواحدة حول `Integer.parseInt`.' },
      { en: 'Read with `in.nextLine().trim()` and skip the line if `isEmpty()`.', ar: 'اقرأ باستخدام `in.nextLine().trim()` وتخطَّ السطر إذا كانت `isEmpty()` صحيحة.' },
      { en: 'The outer `catch (FileNotFoundException e)` returns `"no file"`.', ar: 'ترجع `catch (FileNotFoundException e)` الخارجية النص `"no file"`.' },
    ],
    note: { en: 'A loop with `hasNextInt()` would stop at the first bad line. Reading whole lines keeps you in control.', ar: 'الحلقة مع `hasNextInt()` تتوقف عند أول سطر خطأ. أما قراءة الأسطر كاملة فتُبقي التحكم معك.' },
  },
  {
    id: 'p6',
    title: 'Change every text',
    level: 'medium',
    prompt: 'The interface `TextChange` is given. Complete two methods in `Texts`.\n\n`changeAll(List<String> texts, TextChange change)` returns a new list with every text changed. The given list stays the same.\n\n`both(TextChange first, TextChange second)` returns a new `TextChange` that applies `first` and then `second` to the result.',
    starter: {
      'Texts.java': java`
import java.util.*;

public class Texts {
    public static List<String> changeAll(
            List<String> texts, TextChange change) {
        return texts;
    }

    public static TextChange both(
            TextChange first, TextChange second) {
        return first;
    }
}
`,
      'TextChange.java': java`
public interface TextChange {
    String apply(String text);
}
`,
      ...demo('java.util.List<String> a =\n        java.util.Arrays.asList("sea", "sky");\nSystem.out.println(Texts.changeAll(a, s -> s + "!"));\n'),
    },
    solution: { 'Texts.java': java`
import java.util.*;

public class Texts {
    public static List<String> changeAll(
            List<String> texts, TextChange change) {
        List<String> result = new ArrayList<>();
        for (String text : texts) {
            result.add(change.apply(text));
        }
        return result;
    }

    public static TextChange both(
            TextChange first, TextChange second) {
        return text -> second.apply(first.apply(text));
    }
}
` },
    tests: [
      { name: 'Change all', code: java`
List<String> a = Arrays.asList("sea", "sky");
System.out.println(Texts.changeAll(a, s -> s + "!"));
System.out.println(Texts.changeAll(a, s -> s.toUpperCase()));
System.out.println(a);
` },
      { name: 'First, then second', code: java`
TextChange cut = s -> s.substring(1);
TextChange star = s -> "*" + s;
System.out.println(Texts.both(cut, star).apply("java"));
System.out.println(Texts.both(star, cut).apply("java"));
` },
      { name: 'Three in a row', code: java`
TextChange twice = s -> s + s;
TextChange all = Texts.both(Texts.both(twice, twice), s -> s + ".");
System.out.println(Texts.changeAll(Arrays.asList("a", "bc"), all));
` },
      { name: 'Nothing runs too early', code: java`
TextChange loud = s -> {
    System.out.println("changing " + s);
    return s;
};
TextChange t = Texts.both(loud, loud);
System.out.println("made");
t.apply("x");
` },
    ],
    hints: [
      { en: 'In `changeAll`, create a new `ArrayList` and add `change.apply(text)` for every text.', ar: 'في `changeAll` أنشئ `ArrayList` جديدة وأضف `change.apply(text)` لكل نص.' },
      { en: '`both` returns code, not a text. Start with `return text -> ...;`.', ar: 'ترجع `both` كودًا وليس نصًا. ابدأ بالسطر `return text -> ...;`.' },
      { en: 'Apply `first` on the inside: `second.apply(first.apply(text))`.', ar: 'طبّق `first` في الداخل: `second.apply(first.apply(text))`.' },
    ],
    note: { en: 'The lambda in `both` remembers `first` and `second` after the method has ended. That is allowed because they never change.', ar: 'يتذكر lambda في `both` المتغيرين `first` و`second` بعد انتهاء الدالة. وهذا مسموح لأن قيمتهما لا تتغير.' },
  },
  {
    id: 'p7',
    title: 'Find the right students',
    level: 'medium',
    prompt: '`Student` is given. In `Queries`, complete `find(List<Student> all, Condition condition, Comparator<Student> order)`. It returns a new list with the students that fit the condition, sorted with the comparator. First write the interface `Condition` with the method `boolean fits(Student s)`.\n\nThen complete two methods that call `find` with lambdas. `passed(List<Student> all)` returns everyone with a grade of at least 60, the highest grade first and equal grades by name. `inCity(List<Student> all, String city)` returns everyone from that city, ordered by name.',
    starter: {
      'Queries.java': java`
import java.util.*;

public class Queries {
    public static List<Student> find(List<Student> all,
            Condition condition, Comparator<Student> order) {
        return all;
    }

    public static List<Student> passed(List<Student> all) {
        return all;
    }

    public static List<Student> inCity(
            List<Student> all, String city) {
        return all;
    }
}
`,
      'Condition.java': java`
public interface Condition {
}
`,
      'Student.java': java`
public class Student {
    private String name;
    private String city;
    private int grade;

    public Student(String name, String city, int grade) {
        this.name = name;
        this.city = city;
        this.grade = grade;
    }

    public String getName() {
        return name;
    }

    public String getCity() {
        return city;
    }

    public int getGrade() {
        return grade;
    }

    @Override
    public String toString() {
        return name + " " + grade;
    }
}
`,
      ...demo('java.util.List<Student> all = java.util.Arrays.asList(\n        new Student("Omar", "Abha", 55),\n        new Student("Hind", "Taif", 90));\nSystem.out.println(Queries.passed(all));\n'),
    },
    solution: {
      'Queries.java': java`
import java.util.*;

public class Queries {
    public static List<Student> find(List<Student> all,
            Condition condition, Comparator<Student> order) {
        List<Student> result = new ArrayList<>();
        for (Student s : all) {
            if (condition.fits(s)) {
                result.add(s);
            }
        }
        result.sort(order);
        return result;
    }

    public static List<Student> passed(List<Student> all) {
        return find(all, s -> s.getGrade() >= 60, (a, b) -> {
            if (a.getGrade() != b.getGrade()) {
                return Integer.compare(b.getGrade(), a.getGrade());
            }
            return a.getName().compareTo(b.getName());
        });
    }

    public static List<Student> inCity(
            List<Student> all, String city) {
        return find(all, s -> s.getCity().equals(city),
                (a, b) -> a.getName().compareTo(b.getName()));
    }
}
`,
      'Condition.java': java`
public interface Condition {
    boolean fits(Student s);
}
`,
    },
    tests: [
      { name: 'Find', code: java`
List<Student> all = Arrays.asList(new Student("Omar", "Abha", 55),
        new Student("Hind", "Taif", 90),
        new Student("Ali", "Abha", 72));
System.out.println(Queries.find(all, s -> s.getGrade() < 80,
        (a, b) -> Integer.compare(a.getGrade(), b.getGrade())));
System.out.println(all);
` },
      { name: 'Passed', code: java`
List<Student> all = Arrays.asList(new Student("Omar", "Abha", 59),
        new Student("Zaid", "Taif", 90), new Student("Ali", "Abha", 60),
        new Student("Hind", "Taif", 90));
System.out.println(Queries.passed(all));
` },
      { name: 'In a city', code: java`
List<Student> all = Arrays.asList(new Student("Omar", "Abha", 59),
        new Student("Zaid", "Taif", 90),
        new Student("Ali", "Abha", 60));
System.out.println(Queries.inCity(all, new String("Abha")));
System.out.println(Queries.inCity(all, "Hail"));
` },
      { name: 'Empty list', code: java`
System.out.println(Queries.passed(new ArrayList<>()));
` },
    ],
    hints: [
      { en: '`Condition` needs one line: `boolean fits(Student s);`.', ar: 'تحتاج `Condition` إلى سطر واحد: `boolean fits(Student s);`.' },
      { en: 'In `find`, collect the fitting students in a new `ArrayList` and call `result.sort(order)`.', ar: 'في `find` اجمع الطلاب المناسبين في `ArrayList` جديدة ثم استدعِ `result.sort(order)`.' },
      { en: '`inCity` can be one statement: `find(all, s -> s.getCity().equals(city), (a, b) -> ...)`.', ar: 'قد تكون `inCity` جملة واحدة: `find(all, s -> s.getCity().equals(city), (a, b) -> ...)`.' },
    ],
    note: { en: '`java.util.function.Predicate<Student>` is the ready version of `Condition`, and its method is called `test`.', ar: 'النسخة الجاهزة من `Condition` هي `java.util.function.Predicate<Student>` ودالتها اسمها `test`.' },
  },
  {
    id: 'p8',
    title: 'Sales report',
    level: 'exam',
    prompt: 'Each line of the input file has the form `product,quantity,price`, for example `pen,3,2.5`. The same product can appear many times.\n\nComplete `write(String input, String output)` in `SalesReport`. It writes one line per product to the output file, in alphabetical order, with the total money and two decimal places: `pen 7.50`. The last line is `TOTAL` and the sum of everything.\n\nA line with the wrong form (not three parts, or no valid numbers) makes the method throw a `BadLineException`. Its message is `Line 2: pen,x,1`, with the number of the line and its text. In that case no output file is created. A missing input file gives a `FileNotFoundException`.\n\nWrite `BadLineException` as a checked exception with the constructor `(int number, String line)`.',
    starter: {
      'SalesReport.java': java`
import java.io.*;
import java.util.*;

public class SalesReport {
    public static void write(String input, String output)
            throws IOException {
    }
}
`,
      'BadLineException.java': java`
public class BadLineException {
}
`,
      ...demo('java.io.PrintWriter out = new java.io.PrintWriter("in.txt");\nout.println("pen,3,2.5");\nout.close();\nSalesReport.write("in.txt", "out.txt");\n', 'Exception'),
    },
    solution: {
      'SalesReport.java': java`
import java.io.*;
import java.util.*;

public class SalesReport {
    public static void write(String input, String output)
            throws IOException, BadLineException {
        HashMap<String, Double> sums = read(input);
        double total = 0;
        try (PrintWriter out = new PrintWriter(output)) {
            for (String product : new TreeSet<>(sums.keySet())) {
                double money = sums.get(product);
                out.printf("%s %.2f%n", product, money);
                total += money;
            }
            out.printf("TOTAL %.2f%n", total);
        }
    }

    private static HashMap<String, Double> read(String input)
            throws IOException, BadLineException {
        HashMap<String, Double> sums = new HashMap<>();
        int number = 0;
        try (Scanner in = new Scanner(new File(input))) {
            while (in.hasNextLine()) {
                String line = in.nextLine();
                number++;
                String[] p = line.split(",");
                if (p.length != 3) {
                    throw new BadLineException(number, line);
                }
                try {
                    double money = Integer.parseInt(p[1])
                            * Double.parseDouble(p[2]);
                    sums.put(p[0],
                            sums.getOrDefault(p[0], 0.0) + money);
                } catch (NumberFormatException e) {
                    throw new BadLineException(number, line);
                }
            }
        }
        return sums;
    }
}
`,
      'BadLineException.java': java`
public class BadLineException extends Exception {
    public BadLineException(int number, String line) {
        super("Line " + number + ": " + line);
    }
}
`,
    },
    tests: [
      { name: 'Report', code: java`
try (java.io.PrintWriter out = new java.io.PrintWriter("in.txt")) {
    out.println("pen,3,2.5");
    out.println("cup,1,12");
    out.println("pen,2,2");
}
SalesReport.write("in.txt", "out.txt");
Scanner in = new Scanner(new java.io.File("out.txt"));
while (in.hasNextLine()) {
    System.out.println(in.nextLine());
}
` },
      { name: 'Bad number', code: java`
try (java.io.PrintWriter out = new java.io.PrintWriter("in.txt")) {
    out.println("pen,3,2.5");
    out.println("pen,x,1");
}
try {
    SalesReport.write("in.txt", "out.txt");
} catch (BadLineException e) {
    System.out.println(e.getMessage());
}
System.out.println(new java.io.File("out.txt").exists());
` },
      { name: 'Missing part', code: java`
try (java.io.PrintWriter out = new java.io.PrintWriter("in.txt")) {
    out.println("pen,3");
}
try {
    SalesReport.write("in.txt", "out.txt");
} catch (BadLineException e) {
    System.out.println(e.getMessage());
}
` },
      { name: 'No input file', code: java`
try {
    SalesReport.write("none.txt", "out.txt");
} catch (java.io.FileNotFoundException e) {
    System.out.println("not found");
}
System.out.println(new java.io.File("out.txt").exists());
` },
      { name: 'Empty input', code: java`
new java.io.PrintWriter("in.txt").close();
SalesReport.write("in.txt", "out.txt");
System.out.println(
        new Scanner(new java.io.File("out.txt")).nextLine());
` },
    ],
    hints: [
      { en: 'Split the work: a private method reads the file into a `HashMap<String, Double>`, and `write` only writes.', ar: 'قسّم العمل: دالة خاصة تقرأ الملف إلى `HashMap<String, Double>`، و`write` تكتب فقط.' },
      { en: 'Read everything before you open the output file. Then a bad line leaves no half-finished report.', ar: 'اقرأ كل شيء قبل فتح ملف الإخراج بـ `PrintWriter`. عندها لا يترك السطر الخطأ تقريرًا ناقصًا.' },
      { en: '`out.printf("%s %.2f%n", product, money)` writes one line. A `TreeSet` of the keys gives the order.', ar: 'تكتب `out.printf("%s %.2f%n", product, money)` سطرًا واحدًا. وتعطي `TreeSet` من المفاتيح الترتيب.' },
    ],
    note: { en: 'The `NumberFormatException` is caught and a new `BadLineException` is thrown. The caller gets a message that a user can understand.', ar: 'يُلتقط `NumberFormatException` ويُطلق `BadLineException` جديد. فيحصل من يستدعي الدالة على رسالة يفهمها المستخدم.' },
  },
  {
    id: 'p9',
    title: 'Notes that survive',
    level: 'exam',
    prompt: 'Write the class `Notebook(String file)`, which keeps notes in a text file, one per line.\n\n- The constructor loads the notes if the file exists. A missing file means an empty notebook and is no error.\n- `void add(String note)` adds the note and saves it at once. It throws an `IllegalArgumentException` if the note is empty after trimming or contains a line break.\n- `boolean remove(int number)` removes a note by its number, starting at 1, and saves. It returns `false` for a number that does not exist.\n- `List<String> search(String word)` returns the notes that contain the word, ignoring letter case.\n- `int size()` returns the number of notes.\n\nThe constructor, `add` and `remove` announce `throws IOException`. A second notebook with the same file must see the saved notes. All fields must be private.',
    starter: {
      'Notebook.java': java`
import java.io.*;
import java.util.*;

public class Notebook {
}
`,
      ...demo('System.out.println("Try your notebook here.");\n', 'Exception'),
    },
    solution: { 'Notebook.java': java`
import java.io.*;
import java.util.*;

public class Notebook {
    private String file;
    private List<String> notes = new ArrayList<>();

    public Notebook(String file) throws IOException {
        this.file = file;
        if (!new File(file).exists()) {
            return;
        }
        try (Scanner in = new Scanner(new File(file))) {
            while (in.hasNextLine()) {
                notes.add(in.nextLine());
            }
        }
    }

    private void save() throws IOException {
        try (PrintWriter out = new PrintWriter(file)) {
            notes.forEach(note -> out.println(note));
        }
    }

    public void add(String note) throws IOException {
        if (note.trim().isEmpty() || note.contains("\n")) {
            throw new IllegalArgumentException("Bad note");
        }
        notes.add(note);
        save();
    }

    public boolean remove(int number) throws IOException {
        if (number < 1 || number > notes.size()) {
            return false;
        }
        notes.remove(number - 1);
        save();
        return true;
    }

    public List<String> search(String word) {
        List<String> found = new ArrayList<>(notes);
        found.removeIf(note -> !note.toLowerCase()
                .contains(word.toLowerCase()));
        return found;
    }

    public int size() {
        return notes.size();
    }
}
` },
    tests: [
      { name: 'Notes survive', code: java`
Notebook a = new Notebook("n.txt");
System.out.println(a.size());
a.add("Buy milk");
a.add("Call Omar");
Notebook b = new Notebook("n.txt");
System.out.println(b.size() + " " + b.search("omar"));
` },
      { name: 'Remove', code: java`
Notebook a = new Notebook("n.txt");
for (String s : "one two three".split(" ")) {
    a.add(s);
}
System.out.println(a.remove(2) + " " + a.remove(3) + " "
        + a.remove(0));
System.out.println(new Notebook("n.txt").search("") + " "
        + a.size());
` },
      { name: 'Bad notes', code: java`
Notebook a = new Notebook("n.txt");
for (String s : new String[] {"  ", "", "a\nb"}) {
    try {
        a.add(s);
        System.out.println("no exception");
    } catch (IllegalArgumentException e) {
        System.out.println("refused");
    }
}
System.out.println(a.size() + " " + new Notebook("n.txt").size());
` },
      { name: 'Search ignores letter case', code: java`
Notebook a = new Notebook("n.txt");
a.add("Java exam on Sunday");
a.add("Read about java files");
a.add("Rest");
System.out.println(a.search("JAVA"));
System.out.println(a.search("python"));
` },
      { name: 'The search result is a copy', code: java`
Notebook a = new Notebook("n.txt");
a.add("one");
a.search("one").clear();
System.out.println(a.size() + " " + a.search("one"));
` },
      allPrivate('Notebook'),
    ],
    hints: [
      { en: 'Keep all notes in an `ArrayList`. Write one private method `save()` that writes the whole list, and call it after every change.', ar: 'احتفظ بكل الملاحظات في `ArrayList`. واكتب دالة خاصة `save()` تكتب القائمة كلها واستدعها بعد كل تغيير.' },
      { en: '`new File(file).exists()` tells you if there is something to load.', ar: 'تخبرك `new File(file).exists()` هل يوجد ما يمكن تحميله.' },
      { en: 'The number starts at 1 and the index at 0: `notes.remove(number - 1)`. Check the limits first.', ar: 'يبدأ الرقم من 1 والمكان من 0: `notes.remove(number - 1)`. وافحص الحدود أولًا.' },
    ],
    note: { en: 'Loading and saving through a list is a common design for a small command-line app. You can use the same idea in your project.', ar: 'التحميل والحفظ عبر قائمة مثل `ArrayList` تصميم شائع لتطبيق صغير في سطر الأوامر. يمكنك استخدام الفكرة نفسها في مشروعك.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'The compiler wants a promise',
    level: 'easy',
    task: 'The program should save a text and print `saved`.',
    files: { 'Main.java': java`
import java.io.*;

public class Main {
    static void save(String text) {
        try (PrintWriter out = new PrintWriter("a.txt")) {
            out.println(text);
        }
    }

    public static void main(String[] args) {
        try {
            save("hello");
            System.out.println("saved");
        } catch (IOException e) {
            System.out.println("problem");
        }
    }
}
` },
    line: 'static void save(String text) {',
    fix: 'static void save(String text) throws IOException {',
    result: 'does not compile',
    why: { en: 'Opening the file can fail with a checked exception. `save` does not catch it, so it must announce it with `throws`. `main` is already prepared to catch it.', ar: 'قد يفشل فتح الملف باستثناء مفحوص. لا تلتقطه `save`، فيجب أن تعلن عنه بكلمة `throws`. و`main` مستعدة لالتقاطه أصلًا.' },
  },
  {
    id: 'b2',
    title: 'A diary with one page',
    level: 'easy',
    task: 'Every entry should stay in the file. The program should print 3.',
    files: { 'Main.java': java`
import java.io.*;
import java.util.Scanner;

public class Main {
    static void write(String entry) throws IOException {
        try (PrintWriter out = new PrintWriter(
                new FileWriter("diary.txt"))) {
            out.println(entry);
        }
    }

    public static void main(String[] args) throws IOException {
        write("Sunday");
        write("Monday");
        write("Tuesday");
        int lines = 0;
        try (Scanner in = new Scanner(new File("diary.txt"))) {
            while (in.hasNextLine()) {
                in.nextLine();
                lines++;
            }
        }
        System.out.println(lines);
    }
}
` },
    line: 'new FileWriter("diary.txt"))) {',
    fix: 'new FileWriter("diary.txt", true))) {',
    result: 'wrong output',
    why: { en: 'A `FileWriter` normally starts with an empty file. The second argument `true` makes it add at the end.', ar: 'يبدأ `FileWriter` عادة بملف فارغ. المعامل الثاني `true` يجعله يضيف في النهاية.' },
  },
  {
    id: 'b3',
    title: 'A net with the wrong holes',
    level: 'medium',
    task: 'Words that are not numbers should be skipped. The program should print 9.',
    files: { 'Main.java': java`
public class Main {
    static int sum(String line) {
        int sum = 0;
        for (String part : line.split(" ")) {
            try {
                sum += Integer.parseInt(part);
            } catch (ArithmeticException e) {
                System.out.print("");
            }
        }
        return sum;
    }

    public static void main(String[] args) {
        System.out.println(sum("4 apples and 5 pears"));
    }
}
` },
    line: '} catch (ArithmeticException e) {',
    fix: '} catch (NumberFormatException e) {',
    result: 'crashes',
    why: { en: '`parseInt` throws a `NumberFormatException`. A `catch` for another type lets it pass, and the program stops.', ar: 'تطلق `parseInt` الاستثناء `NumberFormatException`. وكتلة `catch` لنوع آخر تتركه يمر فيتوقف البرنامج.' },
  },
  {
    id: 'b4',
    title: 'The wrong ones are gone',
    level: 'medium',
    task: 'Only the passed grades (60 and above) should stay, the highest first: `[91, 77, 60]`.',
    files: { 'Main.java': java`
import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> grades = new ArrayList<>(
                Arrays.asList(77, 45, 91, 60, 12));
        grades.removeIf(g -> g >= 60);
        grades.sort((a, b) -> Integer.compare(b, a));
        System.out.println(grades);
    }
}
` },
    line: 'grades.removeIf(g -> g >= 60);',
    fix: 'grades.removeIf(g -> g < 60);',
    result: 'wrong output',
    why: { en: 'The lambda in `removeIf` says what to delete, not what to keep.', ar: 'يحدد lambda في `removeIf` ما يُحذف وليس ما يبقى.' },
  },
  {
    id: 'b5',
    title: 'The name that is empty',
    level: 'exam',
    task: 'The file has a number on the first line and a full name on the second. The program should print `Sara Ali is 20`.',
    files: { 'Main.java': java`
import java.io.*;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) throws IOException {
        try (PrintWriter out = new PrintWriter("p.txt")) {
            out.println(20);
            out.println("Sara Ali");
        }
        try (Scanner in = new Scanner(new File("p.txt"))) {
            int age = in.nextInt();
            String name = in.nextLine();
            System.out.println(name + " is " + age);
        }
    }
}
` },
    line: 'int age = in.nextInt();',
    fix: 'int age = Integer.parseInt(in.nextLine());',
    result: 'wrong output',
    why: { en: '`nextInt()` stops right behind the 20 and leaves the line break. `nextLine()` then reads only the empty rest of the first line. Read whole lines everywhere, and the problem is gone.', ar: 'تتوقف `nextInt()` بعد العدد 20 مباشرة وتترك نهاية السطر. ثم تقرأ `nextLine()` باقي السطر الأول الفارغ فقط. اقرأ أسطرًا كاملة دائمًا وستختفي المشكلة.' },
  },
]
