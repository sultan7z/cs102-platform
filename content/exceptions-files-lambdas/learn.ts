import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'Three tools for real programs. Exceptions deal with things that go wrong, text files keep data after the program ends, and lambda expressions pass a piece of code to a method.',
    ar: 'ثلاث أدوات للبرامج الحقيقية. الاستثناءات تتعامل مع الأخطاء، والملفات النصية تحفظ البيانات بعد انتهاء البرنامج، وتعابير lambda تمرر جزءًا من الكود إلى دالة.',
  },
  sections: [
    {
      title: 'try and catch',
      body: {
        en: 'Risky code goes into `try`. If an exception happens, the rest of the `try` block is skipped and the matching `catch` runs. Then the program continues after it. Without a matching `catch`, the exception goes back to the caller, and in the end it stops the program.',
        ar: 'يوضع الكود الذي قد يفشل داخل `try`. إذا حدث استثناء يُتخطى باقي `try` ويعمل `catch` المناسب، ثم يكمل البرنامج بعده. وإذا لم يوجد `catch` مناسب ينتقل الاستثناء إلى من استدعى الدالة، وفي النهاية يتوقف البرنامج.',
      },
      code: java`
String[] texts = {"12", "x", "30"};
int sum = 0;
for (String t : texts) {
    try {
        sum += Integer.parseInt(t);
        System.out.println("Added " + t);
    } catch (NumberFormatException e) {
        System.out.println("Skipped " + t);
    }
}
System.out.println(sum);
`,
    },
    {
      title: 'Several catches, and finally',
      body: {
        en: 'Java tests the `catch` blocks from top to bottom and runs only the first that fits. So the more specific exception must come first. `finally` always runs at the end, with or without an exception, even after a `return`.',
        ar: 'تفحص Java كتل `catch` من الأعلى إلى الأسفل وتشغّل أول واحدة مناسبة فقط. لذلك يجب أن يأتي الاستثناء الأكثر تحديدًا أولًا. أما `finally` فتعمل دائمًا في النهاية، مع استثناء أو بدونه، وحتى بعد `return`.',
      },
      code: java`
public class Main {
    static String test(int[] a, int i) {
        try {
            return "ok " + 10 / a[i];
        } catch (ArithmeticException e) {
            return "math: " + e.getMessage();
        } catch (RuntimeException e) {
            return "other: " + e.getMessage();
        } finally {
            System.out.print("[done] ");
        }
    }

    public static void main(String[] args) {
        int[] a = {5, 0};
        System.out.println(test(a, 0));
        System.out.println(test(a, 1));
        System.out.println(test(a, 2));
    }
}
`,
    },
    {
      title: 'throw, throws and your own exceptions',
      body: {
        en: '`throw` starts an exception. An unchecked one extends `RuntimeException` and needs nothing more. A checked one, such as `IOException` or your own subclass of `Exception`, must be caught or announced with `throws` in the method header. The compiler checks that.',
        ar: 'تطلق `throw` استثناءً. النوع غير المفحوص يرث `RuntimeException` ولا يحتاج إلى شيء آخر. أما المفحوص مثل `IOException` أو صنفك الذي يرث `Exception` فيجب التقاطه أو الإعلان عنه بكلمة `throws` في سطر الدالة. ويتأكد المترجم من ذلك.',
      },
      code: java`
class LowBalanceException extends Exception {
    private int missing;

    LowBalanceException(int missing) {
        super("Missing " + missing);
        this.missing = missing;
    }

    int getMissing() {
        return missing;
    }
}

class Wallet {
    private int money = 50;

    void pay(int price) throws LowBalanceException {
        if (price < 0) {
            throw new IllegalArgumentException("Negative price");
        }
        if (price > money) {
            throw new LowBalanceException(price - money);
        }
        money -= price;
    }
}

public class Main {
    public static void main(String[] args) {
        Wallet w = new Wallet();
        try {
            w.pay(30);
            w.pay(30);
        } catch (LowBalanceException e) {
            System.out.println(e.getMessage());
        }
    }
}
`,
    },
    {
      title: 'Write a text file',
      body: {
        en: '`new PrintWriter("a.txt")` creates the file or empties an old one. Then `println` works as on the screen. Close it, or the text may never reach the file. `try (...)` closes it for you, even after an exception. To add to the end, wrap `new FileWriter("a.txt", true)`.',
        ar: 'ينشئ `new PrintWriter("a.txt")` الملف أو يفرّغ القديم. ثم تعمل `println` كما على الشاشة. أغلقه وإلا فقد لا يصل النص إلى الملف أبدًا. وتغلقه `try (...)` عنك حتى بعد استثناء. وللإضافة في النهاية استخدم `new FileWriter("a.txt", true)` بداخله.',
      },
      code: java`
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        try (PrintWriter out = new PrintWriter("marks.txt")) {
            out.println("Sara 90");
            out.println("Omar 75");
        }
        try (PrintWriter out = new PrintWriter(
                new FileWriter("marks.txt", true))) {
            out.println("Hind 88");
        }
        System.out.println(new File("marks.txt").exists());
    }
}
`,
    },
    {
      title: 'Read a text file',
      body: {
        en: 'A `Scanner` reads a file almost like the keyboard: `new Scanner(new File("a.txt"))`. Loop with `hasNextLine()` or `hasNextInt()`. If the file is missing, you get a `FileNotFoundException`, which is checked. `line.split(",")` cuts a line into parts.',
        ar: 'يقرأ `Scanner` الملف تقريبًا مثل لوحة المفاتيح: `new Scanner(new File("a.txt"))`. كرر باستخدام `hasNextLine()` أو `hasNextInt()`. إذا لم يوجد الملف يظهر `FileNotFoundException` وهو استثناء مفحوص. وتقسم `line.split(",")` السطر إلى أجزاء.',
      },
      code: java`
import java.io.*;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) throws IOException {
        try (PrintWriter out = new PrintWriter("shop.txt")) {
            out.println("pen,3");
            out.println("cup,12");
        }
        int total = 0;
        try (Scanner in = new Scanner(new File("shop.txt"))) {
            while (in.hasNextLine()) {
                String[] parts = in.nextLine().split(",");
                total += Integer.parseInt(parts[1]);
            }
        }
        System.out.println(total);
        try (Scanner in = new Scanner(new File("no.txt"))) {
            System.out.println(in.nextLine());
        } catch (FileNotFoundException e) {
            System.out.println("There is no such file");
        }
    }
}
`,
    },
    {
      title: 'Lambda expressions',
      body: {
        en: 'A lambda is a short object for an interface with one abstract method: `(a, b) -> a + b`. With one parameter you may drop the brackets. A block `{ }` needs its own `return`. A lambda may use a local variable only if that variable never changes.',
        ar: 'تعبير lambda كائن قصير لواجهة لها دالة مجردة واحدة: `(a, b) -> a + b`. مع معامل واحد يمكنك حذف الأقواس. والكتلة `{ }` تحتاج إلى `return` خاصة بها. ولا يستخدم lambda متغيرًا محليًا إلا إذا لم تتغير قيمته أبدًا.',
      },
      code: java`
interface Rule {
    int apply(int a, int b);
}

public class Main {
    static int run(Rule r, int a, int b) {
        return r.apply(a, b);
    }

    public static void main(String[] args) {
        int bonus = 100;
        System.out.println(run((a, b) -> a + b, 7, 5));
        System.out.println(run((a, b) -> a * b + bonus, 7, 5));
        Rule larger = (a, b) -> {
            if (a > b) {
                return a;
            }
            return b;
        };
        System.out.println(larger.apply(7, 5));
    }
}
`,
    },
    {
      title: 'Lambdas with collections',
      body: {
        en: 'Many library methods wait for a lambda. `list.forEach(x -> ...)` visits every item, `list.removeIf(x -> ...)` deletes the ones that fit, and `list.sort((a, b) -> ...)` orders them. `Comparator.comparing(...)` builds a comparator from a getter such as `Student::getName`.',
        ar: 'كثير من دوال المكتبة تنتظر lambda. تمر `list.forEach(x -> ...)` على كل عنصر، وتحذف `list.removeIf(x -> ...)` ما يحقق الشرط، وترتب `list.sort((a, b) -> ...)` العناصر. وتبني `Comparator.comparing(...)` مقارنًا من دالة مثل `Student::getName`.',
      },
      code: java`
List<String> w = new ArrayList<>(
        Arrays.asList("plum", "fig", "banana", "kiwi"));
w.removeIf(s -> s.length() > 5);
w.sort((a, b) -> b.compareTo(a));
w.forEach(s -> System.out.print(s + " "));
System.out.println();
w.sort(Comparator.comparing(String::length));
System.out.println(w);
`,
    },
  ],
  example: {
    title: 'A report from a file with a mistake in it',
    files: {
      'BadLineException.java': java`
public class BadLineException extends Exception {
    public BadLineException(int number, String line) {
        super("Line " + number + " is wrong: " + line);
    }
}
`,
      'MarkFile.java': java`
import java.io.*;
import java.util.*;

public class MarkFile {
    private String name;

    public MarkFile(String name) {
        this.name = name;
    }

    public void save(String... lines) throws IOException {
        try (PrintWriter out = new PrintWriter(name)) {
            for (String line : lines) {
                out.println(line);
            }
        }
    }

    public List<Integer> load()
            throws IOException, BadLineException {
        List<Integer> marks = new ArrayList<>();
        try (Scanner in = new Scanner(new File(name))) {
            int number = 0;
            while (in.hasNextLine()) {
                String line = in.nextLine();
                number++;
                try {
                    marks.add(Integer.parseInt(line.trim()));
                } catch (NumberFormatException e) {
                    throw new BadLineException(number, line);
                }
            }
        }
        return marks;
    }
}
`,
      'Main.java': java`
import java.io.*;
import java.util.*;

public class Main {
    static void report(MarkFile file) {
        try {
            List<Integer> marks = file.load();
            marks.sort((a, b) -> b - a);
            System.out.println(marks);
        } catch (FileNotFoundException e) {
            System.out.println("No file yet");
        } catch (IOException | BadLineException e) {
            System.out.println(e.getMessage());
        }
    }

    public static void main(String[] args) throws IOException {
        MarkFile file = new MarkFile("marks.txt");
        report(file);
        file.save("70", " 95", "81");
        report(file);
        file.save("70", "abc", "81");
        report(file);
    }
}
`,
    },
    notes: {
      en: '`load` turns a `NumberFormatException` into a `BadLineException` that says which line is wrong. `report` tests `FileNotFoundException` before `IOException`, because it is the more specific one. The `|` lets one `catch` handle two types.',
      ar: 'تحوّل `load` الاستثناء `NumberFormatException` إلى `BadLineException` الذي يذكر رقم السطر الخطأ. وتفحص `report` الاستثناء `FileNotFoundException` قبل `IOException` لأنه أكثر تحديدًا. والرمز `|` يتيح لـ `catch` واحدة معالجة نوعين.',
    },
  },
  mistakes: [
    {
      wrong: java`
try {
    int[] a = new int[2];
    a[5] = 1;
} catch (Exception e) {
}
System.out.println("Saved");
`,
      right: java`
try {
    int[] a = new int[2];
    a[5] = 1;
    System.out.println("Saved");
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println("Not saved, bad index " + e.getMessage());
}
`,
      result: 'wrong output',
      why: {
        en: 'An empty `catch` hides the problem, and the program claims success. Catch the type you expect and do something with it.',
        ar: 'تخفي `catch` الفارغة المشكلة ويدّعي البرنامج النجاح. التقط النوع الذي تتوقعه وتعامل معه.',
      },
    },
    {
      wrong: java`
import java.io.*;
import java.util.Scanner;

public class Main {
    static int first(String name) {
        Scanner in = new Scanner(new File(name));
        return in.nextInt();
    }

    public static void main(String[] args) {
        System.out.println(first("a.txt"));
    }
}
`,
      right: java`
import java.io.*;
import java.util.Scanner;

public class Main {
    static int first(String name) throws FileNotFoundException {
        try (Scanner in = new Scanner(new File(name))) {
            return in.nextInt();
        }
    }

    public static void main(String[] args) {
        try {
            System.out.println(first("a.txt"));
        } catch (FileNotFoundException e) {
            System.out.println("No file");
        }
    }
}
`,
      result: 'does not compile',
      why: {
        en: '`FileNotFoundException` is checked. Either catch it, or write `throws` and let the caller decide.',
        ar: 'الاستثناء `FileNotFoundException` مفحوص. إما أن تلتقطه أو تكتب `throws` وتترك القرار لمن يستدعي الدالة.',
      },
    },
    {
      wrong: java`
import java.io.*;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) throws IOException {
        PrintWriter out = new PrintWriter("a.txt");
        out.println("hello");
        Scanner in = new Scanner(new File("a.txt"));
        System.out.println(in.hasNextLine());
    }
}
`,
      right: java`
import java.io.*;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) throws IOException {
        try (PrintWriter out = new PrintWriter("a.txt")) {
            out.println("hello");
        }
        try (Scanner in = new Scanner(new File("a.txt"))) {
            System.out.println(in.hasNextLine());
        }
    }
}
`,
      result: 'wrong output',
      why: {
        en: 'A `PrintWriter` collects text in memory first. Without `close()`, the file is still empty when you read it.',
        ar: 'يجمع `PrintWriter` النص في الذاكرة أولًا. وبدون `close()` يكون الملف فارغًا عند قراءته.',
      },
    },
    {
      wrong: java`
List<Integer> list = Arrays.asList(4, 6, 9);
int sum = 0;
list.forEach(n -> sum += n);
System.out.println(sum);
`,
      right: java`
List<Integer> list = Arrays.asList(4, 6, 9);
int sum = 0;
for (int n : list) {
    sum += n;
}
System.out.println(sum);
`,
      result: 'does not compile',
      why: {
        en: 'A lambda may read a local variable but not change it. For adding up, a normal `for` loop is the simple answer.',
        ar: 'يستطيع lambda قراءة متغير محلي لكنه لا يستطيع تغييره. وللجمع تكفي حلقة `for` عادية.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
try {
    System.out.print("A");
    Object o = null;
    o.toString();
    System.out.print("B");
} catch (NullPointerException e) {
    System.out.print("C");
} finally {
    System.out.print("D");
}
System.out.println("E");
`,
      options: ['ABCDE', 'ACDE', 'ACD', 'ACE'],
      answer: 1,
      proof: 'output',
      why: {
        en: 'B is skipped because of the exception. `catch` and `finally` run, and then the program goes on normally.',
        ar: 'يُتخطى B بسبب الاستثناء. تعمل `catch` ثم `finally`، ثم يكمل البرنامج بشكل عادي.',
      },
    },
    {
      id: 'c2',
      prompt: 'Which exception must be caught or declared with throws?',
      options: ['NullPointerException', 'IOException', 'ArithmeticException', 'IllegalArgumentException'],
      answer: 1,
      why: {
        en: '`IOException` is checked. The other three extend `RuntimeException`, so the compiler does not ask for anything.',
        ar: 'الاستثناء `IOException` مفحوص. أما الثلاثة الأخرى فترث `RuntimeException` ولا يطلب المترجم شيئًا معها.',
      },
    },
    {
      id: 'c3',
      prompt: 'What does this print?',
      code: java`
interface Change {
    int by(int n);
}

public class Main {
    public static void main(String[] args) {
        Change twice = n -> n * 2;
        Change less = n -> n - 3;
        System.out.println(less.by(twice.by(5)));
    }
}
`,
      options: ['4', '7', '10', '2'],
      answer: 1,
      proof: 'output',
      why: {
        en: 'The inner call runs first: `twice.by(5)` is 10. Then `less.by(10)` gives 7.',
        ar: 'يعمل الاستدعاء الداخلي أولًا: `twice.by(5)` تعطي 10. ثم تعطي `less.by(10)` العدد 7.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
public class Main {
    static int f(int n) {
        try {
            if (n == 0) {
                throw new RuntimeException("zero");
            }
            return n;
        } catch (RuntimeException e) {
            return -1;
        } finally {
            System.out.print("f ");
        }
    }

    public static void main(String[] args) {
        System.out.println(f(0) + f(4));
    }
}
`,
    options: ['f f 3', 'f 3', '3 f f', 'f -1 f 4'],
    answer: 0,
    proof: 'output',
    why: {
      en: 'Both calls finish before `println` prints. Each one runs its `finally`, even though it already has a `return`. Then -1 + 4 is 3.',
      ar: 'ينتهي الاستدعاءان قبل أن تطبع `println`. وينفذ كل منهما `finally` مع وجود `return`. ثم -1 + 4 يساوي 3.',
    },
  },
  {
    id: 'q2',
    prompt: 'Why does this fail to compile?',
    code: java`
try {
    int n = Integer.parseInt("12a");
    System.out.println(n);
} catch (Exception e) {
    System.out.println("problem");
} catch (NumberFormatException e) {
    System.out.println("not a number");
}
`,
    options: [
      'parseInt needs an int',
      'The second catch can never be reached',
      'finally is missing',
      'There may be only one catch',
    ],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: '`Exception` is the superclass and catches everything first. Put `NumberFormatException` before it.',
      ar: 'الصنف `Exception` هو الأب ويلتقط كل شيء أولًا. ضع `NumberFormatException` قبله.',
    },
  },
  {
    id: 'q3',
    prompt: 'What does this print?',
    code: java`
import java.io.*;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) throws IOException {
        for (int i = 1; i <= 3; i++) {
            try (PrintWriter out = new PrintWriter("n.txt")) {
                out.println(i);
            }
        }
        try (Scanner in = new Scanner(new File("n.txt"))) {
            while (in.hasNextInt()) {
                System.out.print(in.nextInt() + " ");
            }
        }
    }
}
`,
    options: ['1 2 3', '3', '1', '3 2 1'],
    answer: 1,
    proof: 'output',
    why: {
      en: 'Each `new PrintWriter("n.txt")` empties the file first. Only the last number is left. To keep the others, use `new FileWriter("n.txt", true)`.',
      ar: 'كل `new PrintWriter("n.txt")` يفرّغ الملف أولًا. لا يبقى إلا العدد الأخير. وللاحتفاظ بالبقية استخدم `new FileWriter("n.txt", true)`.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does throws in a method header mean?',
    options: [
      'The method always fails',
      'The method catches this exception',
      'The method may pass this exception to its caller',
      'The method creates a new exception class',
    ],
    answer: 2,
    why: {
      en: '`throws` is only a warning to the caller. The statement that really starts an exception is `throw`.',
      ar: 'كلمة `throws` مجرد تنبيه لمن يستدعي الدالة. أما الذي يطلق الاستثناء فعلًا فهو `throw`.',
    },
  },
  {
    id: 'q5',
    prompt: 'What does this print?',
    code: java`
List<Integer> n = new ArrayList<>(
        Arrays.asList(5, 12, 7, 20, 3));
n.removeIf(x -> x % 5 == 0);
n.sort((a, b) -> b - a);
System.out.println(n);
`,
    options: ['[3, 7, 12]', '[12, 7, 3]', '[20, 5]', '[5, 20]'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`removeIf` deletes 5 and 20. The comparator `b - a` puts the largest first.',
      ar: 'تحذف `removeIf` العددين 5 و20. ويضع المقارن `b - a` الأكبر أولًا.',
    },
  },
  {
    id: 'q6',
    prompt: 'What happens when this runs?',
    code: java`
public class Main {
    static void check(int age) {
        if (age < 0) {
            throw new IllegalArgumentException("age " + age);
        }
        System.out.println("fine");
    }

    public static void main(String[] args) {
        try {
            check(-4);
        } catch (NullPointerException e) {
            System.out.println("caught");
        }
        System.out.println("end");
    }
}
`,
    options: [
      'It prints caught and end',
      'It prints end',
      'It stops with an IllegalArgumentException',
      'It does not compile',
    ],
    answer: 2,
    proof: 'crashes',
    why: {
      en: 'The `catch` is for another type, so it does not fit. The exception leaves `main`, and the program stops before "end".',
      ar: 'كُتبت `catch` لنوع آخر فلا تناسب هذا الاستثناء. يخرج الاستثناء من `main` ويتوقف البرنامج قبل "end".',
    },
  },
  {
    id: 'q7',
    prompt: 'Why does this fail to compile?',
    code: java`
interface Task {
    int run(int n);
}

public class Main {
    public static void main(String[] args) {
        Task t = n -> { n + 1; };
        System.out.println(t.run(1));
    }
}
`,
    options: [
      'n needs a type',
      'A lambda cannot have braces',
      'With braces, the lambda needs return',
      'Task must be a class',
    ],
    answer: 2,
    proof: 'does not compile',
    why: {
      en: 'A block needs full statements: `n -> { return n + 1; }`. Without braces, `n -> n + 1` returns the value by itself.',
      ar: 'تحتاج الكتلة إلى جمل كاملة: `n -> { return n + 1; }`. وبدون أقواس ترجع `n -> n + 1` القيمة تلقائيًا.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'Which lines are skipped?',
    level: 'easy',
    files: { 'Main.java': java`
public class Main {
    static int parse(String s) {
        try {
            int n = Integer.parseInt(s);
            System.out.println("parsed " + n);
            return n;
        } catch (NumberFormatException e) {
            System.out.println("bad " + s);
        }
        return 0;
    }

    public static void main(String[] args) {
        int sum = parse("8") + parse("8.5") + parse("2");
        System.out.println(sum);
    }
}
` },
    steps: [
      { line: 'System.out.println("parsed "', say: { en: '"8" is a whole number, so nothing goes wrong.', ar: 'النص "8" عدد صحيح، فتنجح `parseInt`.' } },
      { line: 'int n = Integer.parseInt(s)', say: { en: 'Second call: "8.5" is not an `int`. The exception starts here, and the rest of `try` is skipped.', ar: 'الاستدعاء الثاني: "8.5" ليس من نوع `int`. يبدأ الاستثناء هنا ويُتخطى باقي `try`.' } },
      { line: 'System.out.println("bad "', say: { en: 'The `catch` block fits and runs.', ar: 'كتلة `catch` مناسبة فتعمل.' } },
      { line: 'return 0', say: { en: 'After the `catch`, the method goes on below it and returns 0.', ar: 'بعد `catch` تكمل الدالة ما تحتها وترجع 0.' } },
      { line: 'System.out.println("parsed "', say: { en: 'The third call works again.', ar: 'ينجح الاستدعاء الثالث لـ `parse`.' } },
      { line: 'System.out.println(sum)', say: { en: '8 + 0 + 2 is 10.', ar: 'قيمة `sum` هي 8 + 0 + 2 = 10.' } },
    ],
  },
  {
    id: 't2',
    title: 'Through three methods',
    level: 'medium',
    files: { 'Main.java': java`
public class Main {
    static void a(int n) {
        System.out.println("a in");
        b(n);
        System.out.println("a out");
    }

    static void b(int n) {
        try {
            c(n);
            System.out.println("b ok");
        } finally {
            System.out.println("b finally");
        }
    }

    static void c(int n) {
        System.out.println(12 / n);
    }

    public static void main(String[] args) {
        a(4);
        try {
            a(0);
        } catch (ArithmeticException e) {
            System.out.println("main: " + e.getMessage());
        }
        System.out.println("end");
    }
}
` },
    steps: [
      { line: 'a(4)', say: { en: 'First round without a problem.', ar: 'المرة الأولى `a(4)` بدون مشكلة.' } },
      { line: 'System.out.println(12 / n)', say: { en: '12 / 4 is 3.', ar: 'ناتج `12 / n` هو 3.' } },
      { line: 'System.out.println("b ok")', say: { en: '`c` returned normally, so `b` goes on.', ar: 'رجعت `c` بشكل عادي فتكمل `b`.' } },
      { line: 'System.out.println("b finally")', say: { en: '`finally` runs without an exception too. Then `a` prints its last line.', ar: 'تعمل `finally` بدون استثناء أيضًا. ثم تطبع `a` سطرها الأخير.' } },
      { line: 'a(0)', say: { en: 'Second round with 0.', ar: 'المرة الثانية `a(0)`.' } },
      { line: 'System.out.println(12 / n)', say: { en: 'Dividing by 0 throws. Nothing is printed here, and `c` ends at once.', ar: 'القسمة على 0 تطلق استثناءً. لا يُطبع شيء هنا وتنتهي `c` فورًا.' } },
      { line: 'System.out.println("b finally")', say: { en: '`b` has no `catch`, so "b ok" is skipped. But `finally` still runs, and the exception goes on.', ar: 'لا تملك `b` كتلة `catch` فيُتخطى "b ok". لكن `finally` تعمل ويكمل الاستثناء طريقه.' } },
      { line: 'System.out.println("main: "', say: { en: '`a` is left without "a out". In `main` a `catch` fits.', ar: 'تنتهي `a` بدون طباعة "a out". وفي `main` توجد `catch` مناسبة.' } },
      { line: 'System.out.println("end")', say: { en: 'The program goes on normally.', ar: 'يكمل البرنامج بعد `catch` بشكل عادي.' } },
    ],
  },
  {
    id: 't3',
    title: 'Write, add, read',
    level: 'medium',
    files: { 'Main.java': java`
import java.io.*;
import java.util.Scanner;

public class Main {
    static void write(boolean append, String text)
            throws IOException {
        try (PrintWriter out = new PrintWriter(
                new FileWriter("log.txt", append))) {
            out.println(text);
        }
    }

    public static void main(String[] args) throws IOException {
        write(false, "4 red");
        write(true, "7 blue");
        write(false, "2 green 5");
        write(true, "end");
        int sum = 0;
        try (Scanner in = new Scanner(new File("log.txt"))) {
            while (in.hasNext()) {
                if (in.hasNextInt()) {
                    sum += in.nextInt();
                } else {
                    System.out.println(in.next());
                }
            }
        }
        System.out.println(sum);
    }
}
` },
    steps: [
      { line: 'write(false, "4 red")', say: { en: 'A new file with one line.', ar: 'ملف جديد فيه سطر واحد بسبب `false`.' } },
      { line: 'write(true, "7 blue")', say: { en: '`true` means append, so the file has two lines now.', ar: 'تعني `true` الإضافة، فأصبح في الملف سطران.' } },
      { line: 'write(false, "2 green 5")', say: { en: '`false` starts over. The first two lines are gone.', ar: 'تبدأ `false` من جديد، فيختفي السطران السابقان.' } },
      { line: 'write(true, "end")', say: { en: 'The file now has two lines: "2 green 5" and "end".', ar: 'في الملف الآن سطران بعد `write`: "2 green 5" و"end".' } },
      { line: 'sum += in.nextInt()', say: { en: 'The scanner reads word by word. 2 is a number.', ar: 'يقرأ `Scanner` كلمة بعد كلمة. و2 عدد.' } },
      { line: 'System.out.println(in.next())', say: { en: 'green is not a number, so it is printed.', ar: 'كلمة green ليست عددًا فتطبعها `println`.' } },
      { line: 'sum += in.nextInt()', say: { en: '5 is added: 7.', ar: 'يضاف 5 إلى `sum` فيصبح 7.' } },
      { line: 'System.out.println(in.next())', say: { en: 'Line breaks do not matter to `next()`. It finds end.', ar: 'لا تهتم `next()` بنهايات الأسطر. وتجد الكلمة end.' } },
      { line: 'System.out.println(sum)', say: { en: 'Only the numbers of the last version count: 2 + 5.', ar: 'تُحسب أعداد النسخة الأخيرة فقط في `sum`: 2 + 5.' } },
    ],
  },
  {
    id: 't4',
    title: 'Code as a value',
    level: 'medium',
    files: { 'Main.java': java`
import java.util.*;

interface Step {
    int apply(int n);
}

public class Main {
    static int all(List<Step> steps, int start) {
        int value = start;
        for (Step s : steps) {
            value = s.apply(value);
        }
        return value;
    }

    public static void main(String[] args) {
        List<Step> steps = new ArrayList<>();
        int extra = 4;
        steps.add(n -> n + extra);
        steps.add(n -> n * n);
        System.out.println("ready");
        System.out.println(all(steps, 1));
        Collections.reverse(steps);
        System.out.println(all(steps, 1));
        steps.add(n -> all(steps.subList(0, 1), n));
        System.out.println(all(steps, 2));
    }
}
` },
    steps: [
      { line: 'steps.add(n -> n * n)', say: { en: 'Two lambdas are stored. None of them has run yet.', ar: 'خُزن تعبيران lambda في `steps`. ولم يعمل أي منهما بعد.' } },
      { line: 'System.out.println("ready")', say: { en: 'This is the first output.', ar: 'هذا أول ما تطبعه `println`.' } },
      { line: 'System.out.println(all(steps, 1))', nth: 1, say: { en: 'Now they run in order: 1 + 4 is 5, and 5 * 5 is 25.', ar: 'الآن يعملان بالترتيب داخل `all`: 1 + 4 = 5 ثم 5 * 5 = 25.' } },
      { line: 'System.out.println(all(steps, 1))', nth: 2, say: { en: 'After reversing, 1 * 1 is 1, and 1 + 4 is 5.', ar: 'بعد `reverse`: 1 * 1 = 1 ثم 1 + 4 = 5.' } },
      { line: 'steps.add(n -> all(', say: { en: 'The third step runs only the first step of the list, which squares the number.', ar: 'الخطوة الثالثة تشغّل أول خطوة في `steps` فقط، وهي تربيع العدد.' } },
      { line: 'System.out.println(all(steps, 2))', say: { en: '2 * 2 is 4, plus 4 is 8, and 8 * 8 is 64.', ar: 'تحسب `all`: 2 * 2 = 4 ثم 4 + 4 = 8 ثم 8 * 8 = 64.' } },
    ],
  },
  {
    id: 't5',
    title: 'An exception with a memory',
    level: 'exam',
    files: { 'Main.java': java`
class StockException extends Exception {
    final int left;

    StockException(String item, int left) {
        super(item + " is short");
        this.left = left;
    }
}

class Shop {
    private int pens = 5;

    int sell(int n) throws StockException {
        if (n > pens) {
            throw new StockException("pen", pens);
        }
        pens -= n;
        return n;
    }
}

public class Main {
    static int order(Shop shop, int n) {
        try {
            return shop.sell(n);
        } catch (StockException e) {
            System.out.println(e.getMessage());
            return e.left == 0 ? 0 : order(shop, e.left);
        } finally {
            System.out.println("order " + n);
        }
    }

    public static void main(String[] args) {
        Shop shop = new Shop();
        System.out.println("got " + order(shop, 3));
        System.out.println("got " + order(shop, 9));
        System.out.println("got " + order(shop, 1));
    }
}
` },
    steps: [
      { line: 'pens -= n', say: { en: '3 of 5 pens are sold. 2 are left.', ar: 'بيع 3 أقلام من 5. بقي في `pens` قلمان.' } },
      { line: 'System.out.println("order " + n)', say: { en: '`finally` prints before `main` gets the result.', ar: 'تطبع `finally` قبل أن تحصل `main` على النتيجة.' } },
      { line: 'System.out.println("got " + order(shop, 9))', say: { en: 'Before this line, `main` printed "got 3". Now 9 pens are wanted, but only 2 are left.', ar: 'قبل هذا السطر طبعت `main` النص "got 3". والآن المطلوب 9 أقلام والباقي 2 فقط.' } },
      { line: 'System.out.println(e.getMessage())', say: { en: 'The exception brings a message, and `left` is 2.', ar: 'يحمل الاستثناء رسالة، وقيمة `left` فيه 2.' } },
      { line: 'return e.left == 0', say: { en: '`left` is not 0, so `order` calls itself with 2.', ar: 'قيمة `left` ليست 0، فتستدعي `order` نفسها مع 2.' } },
      { line: 'pens -= n', say: { en: 'The inner call sells the last 2 pens.', ar: 'يبيع الاستدعاء الداخلي آخر قلمين من `pens`.' } },
      { line: 'System.out.println("order " + n)', say: { en: 'First the inner `finally` prints "order 2".', ar: 'تطبع `finally` الداخلية أولًا "order 2".' } },
      { line: 'System.out.println("order " + n)', say: { en: 'Then the outer one prints "order 9".', ar: 'ثم تطبع `finally` الخارجية "order 9".' } },
      { line: 'System.out.println(e.getMessage())', say: { en: 'The last customer wants 1, but `left` is 0. The result is 0.', ar: 'يريد الزبون الأخير قلمًا واحدًا لكن `left` يساوي 0. النتيجة 0.' } },
      { line: 'System.out.println("order " + n)', say: { en: '`finally` runs again, and `main` prints "got 0".', ar: 'تعمل `finally` مرة أخرى ثم تطبع `main` النص "got 0".' } },
    ],
  },
]
