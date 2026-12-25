import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'CS102 builds on five CS101 ideas: number types, strings, loops, methods and arrays. This lesson covers the parts that still cause wrong answers in OOP code.',
    ar: 'تعتمد CS102 على خمس أفكار من CS101: أنواع الأعداد، والنصوص، والحلقات، والدوال، والمصفوفات. يراجع هذا الدرس الأجزاء التي ما زالت تسبب أخطاء في برامج الكائنات.',
  },
  sections: [
    {
      title: 'int division throws the fraction away',
      body: {
        en: 'When both sides of `/` are `int`, the result is `int`. Java cuts the fraction, it does not round. Make one side a `double` before dividing to keep the fraction. `%` gives the remainder.',
        ar: 'إذا كان طرفا `/` من نوع `int` فالناتج `int`. تحذف Java الكسر ولا تقرّب. حوّل أحد الطرفين إلى `double` قبل القسمة لتحتفظ بالكسر. أما `%` فتعطي باقي القسمة.',
      },
      code: java`
int points = 17;
int tests = 2;
System.out.println(points / tests);
System.out.println((double) points / tests);
System.out.println(points % tests);
`,
    },
    {
      title: 'Compare strings with equals',
      body: {
        en: '`==` asks "is this the same object?". `equals` asks "is this the same text?". For strings you almost always want `equals`. Strings never change: methods such as `toUpperCase()` return a new string.',
        ar: 'السؤال في `==` هو: هل هذا نفس الكائن؟ والسؤال في `equals` هو: هل هذا نفس النص؟ مع النصوص تحتاج غالبًا إلى `equals`. النص لا يتغير أبدًا: دوال مثل `toUpperCase()` ترجع نصًا جديدًا.',
      },
      code: java`
String a = "java";
String b = new String("java");
System.out.println(a == b);
System.out.println(a.equals(b));
a.toUpperCase();
System.out.println(a);
`,
    },
    {
      title: 'Loops: know the first and last value',
      body: {
        en: 'Before you trust a loop, say its first value, its last value and how many times it runs. With `i < n` the last value is `n - 1`, which matches array indexes.',
        ar: 'قبل أن تثق بحلقة، حدّد أول قيمة وآخر قيمة وعدد مرات التكرار. مع `i < n` تكون آخر قيمة `n - 1`، وهذا يناسب مواقع المصفوفة.',
      },
      code: java`
int sum = 0;
for (int i = 1; i <= 4; i++) {
    sum += i;
}
System.out.println(sum);
`,
    },
    {
      title: 'Methods get copies',
      body: {
        en: 'Java copies the argument into the parameter. For an `int`, the method changes only its copy. For an array, the copy is a reference to the same array, so changes to the elements are visible outside.',
        ar: 'تنسخ Java القيمة إلى المتغير داخل الدالة. مع `int` تغيّر الدالة نسختها فقط. مع المصفوفة تكون النسخة مرجعًا إلى المصفوفة نفسها، لذلك يظهر تغيير العناصر خارج الدالة.',
      },
    },
  ],
  example: {
    title: 'What a method can and cannot change',
    files: {
      'Main.java': java`
public class Main {
    static void addBonus(int score) {
        score += 10;
    }

    static void addBonus(int[] scores) {
        for (int i = 0; i < scores.length; i++) {
            scores[i] += 10;
        }
    }

    static double average(int[] scores) {
        int sum = 0;
        for (int score : scores) {
            sum += score;
        }
        return (double) sum / scores.length;
    }

    public static void main(String[] args) {
        int single = 70;
        int[] all = {70, 85, 60};
        addBonus(single);
        addBonus(all);
        System.out.println(single);
        System.out.println(all[0]);
        System.out.printf("%.2f%n", average(all));
    }
}
`,
    },
    notes: {
      en: '`single` stays 70 because `addBonus(int)` changed a copy. `all[0]` becomes 80 because both variables refer to the same array. The cast in `average` keeps the fraction.',
      ar: 'تبقى `single` بقيمة 70 لأن `addBonus(int)` غيّرت نسخة. وتصبح `all[0]` بقيمة 80 لأن المتغيرين يشيران إلى المصفوفة نفسها. والتحويل داخل `average` يحافظ على الكسر.',
    },
  },
  mistakes: [
    {
      wrong: java`
double average = (3 + 4) / 2;
System.out.println(average);
`,
      right: java`
double average = (3 + 4) / 2.0;
System.out.println(average);
`,
      result: 'wrong output',
      why: {
        en: 'The division happens first, in `int`, and gives 3. Only then is 3 stored as 3.0.',
        ar: 'تحدث القسمة أولًا بنوع `int` وتعطي 3. بعد ذلك فقط تُخزَّن 3 على شكل 3.0.',
      },
    },
    {
      wrong: java`
int[] marks = {5, 8, 9};
for (int i = 0; i <= marks.length; i++) {
    System.out.println(marks[i]);
}
`,
      right: java`
int[] marks = {5, 8, 9};
for (int i = 0; i < marks.length; i++) {
    System.out.println(marks[i]);
}
`,
      result: 'crashes',
      why: {
        en: 'An array of length 3 has indexes 0, 1 and 2. Using `<=` also tries index 3 and throws `ArrayIndexOutOfBoundsException`.',
        ar: 'المصفوفة التي طولها 3 لها المواقع 0 و1 و2. استخدام `<=` يحاول الوصول إلى الموقع 3 فيظهر `ArrayIndexOutOfBoundsException`.',
      },
    },
    {
      wrong: java`
String answer = new String("yes");
System.out.println(answer == "yes");
`,
      right: java`
String answer = new String("yes");
System.out.println(answer.equals("yes"));
`,
      result: 'wrong output',
      why: {
        en: '`==` compares the two references, not the letters. Text read with `Scanner` is also a new object, so `==` fails there too.',
        ar: 'تقارن `==` المرجعين لا الحروف. والنص المقروء بواسطة `Scanner` كائن جديد أيضًا، لذلك تفشل `==` معه كذلك.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
int a = 7;
int b = 2;
double c = a / b;
System.out.println(c);
`,
      options: ['3.5', '3.0', '3', '4.0'],
      answer: 1,
      proof: 'output',
      why: {
        en: '`a / b` uses two `int` values, so it gives 3. Storing it in a `double` turns 3 into 3.0. The fraction is already lost.',
        ar: 'العملية `a / b` بين قيمتين من نوع `int` فتعطي 3. وعند التخزين في `double` تصبح 3.0. الكسر ضاع قبل التخزين.',
      },
    },
    {
      id: 'c2',
      prompt: 'What does this print?',
      code: java`
public class Main {
    static void change(int x, int[] y) {
        x = 9;
        y[0] = 9;
    }

    public static void main(String[] args) {
        int x = 1;
        int[] y = {1};
        change(x, y);
        System.out.println(x + " " + y[0]);
    }
}
`,
      options: ['1 1', '9 9', '1 9', '9 1'],
      answer: 2,
      proof: 'output',
      why: {
        en: 'The method gets a copy of the number, so `x` in `main` stays 1. It also gets a copy of the reference, which still points to the same array, so `y[0]` becomes 9.',
        ar: 'تأخذ الدالة نسخة من العدد، لذلك تبقى `x` في `main` بقيمة 1. وتأخذ نسخة من المرجع الذي يشير إلى المصفوفة نفسها، لذلك تصبح `y[0]` بقيمة 9.',
      },
    },
    {
      id: 'c3',
      prompt: 'Which expression safely checks that two String variables s and t hold the same text?',
      options: ['s == t', 's.equals(t)', 's = t', 's.length() == t.length()'],
      answer: 1,
      why: {
        en: '`equals` compares the characters. `==` compares references, `=` assigns, and equal lengths do not mean equal text.',
        ar: 'تقارن `equals` الحروف. أما `==` فتقارن المراجع، و`=` للإسناد، وتساوي الطول لا يعني تساوي النص.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'What does this print?',
    code: java`
int x = 5;
int y = x++ + 2;
System.out.println(x + " " + y);
`,
    options: ['5 7', '6 7', '6 8', '5 8'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`x++` gives the old value 5 to the expression, so `y` is 7. After that, `x` becomes 6.',
      ar: 'تعطي `x++` القيمة القديمة 5 للتعبير، فتصبح `y` بقيمة 7. بعد ذلك تصبح `x` بقيمة 6.',
    },
  },
  {
    id: 'q2',
    prompt: 'What does this print?',
    code: java`
System.out.println(1 + 2 + "3" + 4 + 5);
`,
    options: ['15', '12345', '3345', '339'],
    answer: 2,
    proof: 'output',
    why: {
      en: 'Java works from left to right. `1 + 2` is 3. Then a string joins in, so everything after it is joined as text: "33", "334", "3345".',
      ar: 'تعمل Java من اليسار إلى اليمين. `1 + 2` يساوي 3. ثم يدخل نص، فيُضم كل ما بعده كنص: "33" ثم "334" ثم "3345".',
    },
  },
  {
    id: 'q3',
    prompt: 'How many times does this loop print a line?',
    code: java`
for (int i = 10; i > 0; i -= 3) {
    System.out.println(i);
}
`,
    options: ['3', '4', '5', '10'],
    answer: 1,
    why: {
      en: 'The values are 10, 7, 4 and 1. The next value is -2, so the condition fails. That is 4 lines.',
      ar: 'القيم هي 10 و7 و4 و1. القيمة التالية -2 فيفشل شرط `i > 0`. أي 4 أسطر.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does this print?',
    code: java`
String s = "Computer";
System.out.println(s.substring(3, 6) + s.charAt(0));
`,
    options: ['putC', 'mpuC', 'puteC', 'puto'],
    answer: 0,
    proof: 'output',
    why: {
      en: 'Indexes start at 0. `substring(3, 6)` takes indexes 3, 4 and 5: "put". The end index is not included. `charAt(0)` is `C`.',
      ar: 'تبدأ المواقع من 0. تأخذ `substring(3, 6)` المواقع 3 و4 و5: "put". موقع النهاية لا يدخل. و`charAt(0)` هو `C`.',
    },
  },
  {
    id: 'q5',
    prompt: 'What is wrong with this method?',
    code: java`
public class Main {
    static int sign(int n) {
        if (n > 0) {
            return 1;
        } else if (n < 0) {
            return -1;
        }
    }

    public static void main(String[] args) {
        System.out.println(sign(5));
    }
}
`,
    options: ['It returns the wrong value for 5', 'It does not compile: a path has no return', 'It crashes when n is 0', 'Nothing, it prints 1'],
    answer: 1,
    proof: 'does not compile',
    why: {
      en: 'When `n` is 0, neither `return` runs. Java requires every path of a non-void method to return a value, so it reports "missing return statement".',
      ar: 'عندما تكون `n` بقيمة 0 لا يعمل أي `return`. تشترط Java أن يرجع كل مسار قيمة في الدالة غير `void`، لذلك تظهر الرسالة "missing return statement".',
    },
  },
  {
    id: 'q6',
    prompt: 'What does this print?',
    code: java`
int[] a = {1, 2, 3};
int[] b = a;
b[1] = 20;
System.out.println(a[1] + " " + a.length);
`,
    options: ['2 3', '20 3', '20 2', '2 2'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`b = a` copies the reference, not the array. There is one array with two names, so a change through `b` is visible through `a`.',
      ar: 'العبارة `b = a` تنسخ المرجع لا المصفوفة. هناك مصفوفة واحدة باسمين، لذلك يظهر التغيير عبر `b` عند القراءة من `a`.',
    },
  },
  {
    id: 'q7',
    prompt: 'What are the elements of new int[3] before you assign anything?',
    options: ['null, null, null', 'Random values', '0, 0, 0', 'It does not compile'],
    answer: 2,
    why: {
      en: 'Java fills new arrays with default values: 0 for numbers, `false` for `boolean` and `null` for objects such as `String`.',
      ar: 'تملأ Java المصفوفات الجديدة بقيم ابتدائية: 0 للأعداد، و`false` لنوع `boolean`، و`null` للكائنات مثل `String`.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'Average with a hidden cast',
    level: 'easy',
    files: {
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        int total = 7;
        int count = 2;
        double first = total / count;
        double second = (double) total / count;
        System.out.println(first);
        System.out.println(second);
        System.out.println(total % count);
    }
}
`,
    },
    steps: [
      { line: 'double first = total / count;', say: { en: 'Both values are `int`, so 7 / 2 gives 3. It is stored as 3.0.', ar: 'القيمتان من نوع `int`، لذلك 7 / 2 تعطي 3. وتُخزَّن على شكل 3.0.' } },
      { line: 'double second = (double) total', say: { en: 'The cast changes `total` to 7.0 before the division, so the result is 3.5.', ar: 'يحوّل `(double)` قيمة `total` إلى 7.0 قبل القسمة، لذلك الناتج 3.5.' } },
      { line: 'println(first)', say: { en: 'A `double` always prints with a decimal point.', ar: 'يُطبع `double` دائمًا مع فاصلة عشرية.' } },
      { line: 'println(second)', say: { en: 'This one kept its fraction.', ar: 'هذه القيمة احتفظت بالكسر.' } },
      { line: 'println(total % count)', say: { en: '7 divided by 2 leaves a remainder of 1. Both are `int`, so it prints 1, not 1.0.', ar: 'باقي قسمة 7 على 2 هو 1. النوعان `int`، لذلك يُطبع 1 وليس 1.0.' } },
    ],
  },
  {
    id: 't2',
    title: 'A loop that skips and stops',
    level: 'easy',
    files: {
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        int sum = 0;
        for (int i = 1; i <= 10; i++) {
            if (i % 2 == 0) {
                continue;
            }
            if (i > 6) {
                break;
            }
            sum += i;
            System.out.println(i + " " + sum);
        }
        System.out.println("end " + sum);
    }
}
`,
    },
    steps: [
      { line: 'sum += i;', say: { en: '`i` is 1. It is odd and not above 6, so `sum` becomes 1 and the line prints.', ar: 'قيمة `i` هي 1. فردية وليست أكبر من 6، لذلك تصبح `sum` بقيمة 1 ويُطبع السطر.' } },
      { line: 'continue;', say: { en: '`i` is 2. `continue` jumps straight to `i++`, so nothing prints.', ar: 'قيمة `i` هي 2. تنتقل `continue` مباشرة إلى `i++`، فلا يُطبع شيء.' } },
      { line: 'sum += i;', say: { en: '`i` is 3, so `sum` is 1 + 3 = 4.', ar: 'قيمة `i` هي 3، لذلك `sum` تساوي 1 + 3 = 4.' } },
      { line: 'sum += i;', say: { en: '4 is skipped. `i` is 5, so `sum` is 4 + 5 = 9.', ar: 'تُتخطى 4. قيمة `i` هي 5، لذلك `sum` تساوي 4 + 5 = 9.' } },
      { line: 'break;', say: { en: '6 is skipped. `i` is 7, which is above 6, so `break` ends the whole loop. 9 is never reached.', ar: 'تُتخطى 6. قيمة `i` هي 7 وهي أكبر من 6، لذلك تنهي `break` الحلقة كلها. ولا نصل إلى 9.' } },
      { line: 'println("end " + sum)', say: { en: 'The code after the loop runs once.', ar: 'يعمل الكود الذي بعد الحلقة مرة واحدة ويطبع `sum`.' } },
    ],
  },
  {
    id: 't3',
    title: 'Number in, array in',
    level: 'medium',
    files: {
      'Main.java': java`
public class Main {
    static int twice(int n) {
        n = n * 2;
        return n;
    }

    static void twice(int[] data) {
        data[0] = data[0] * 2;
        data = new int[] {100, 200};
        data[1] = 7;
    }

    public static void main(String[] args) {
        int n = 5;
        int[] data = {5, 6};
        twice(n);
        System.out.println(n);
        n = twice(n);
        System.out.println(n);
        twice(data);
        System.out.println(data[0] + " " + data[1]);
    }
}
`,
    },
    steps: [
      { line: '        twice(n);', say: { en: 'The method returns 10, but nobody stores the result.', ar: 'ترجع الدالة 10، لكن لا أحد يخزّن الناتج في `n`.' } },
      { line: 'println(n);', nth: 1, say: { en: '`n` in `main` is still 5. The method changed its own copy.', ar: 'ما زالت `n` في `main` بقيمة 5. الدالة غيّرت نسختها فقط.' } },
      { line: 'n = twice(n);', say: { en: 'This time the returned 10 is stored in `n`.', ar: 'هذه المرة تُخزَّن القيمة المرجعة 10 في `n`.' } },
      { line: 'println(n);', nth: 2, say: { en: 'Now `n` is 10.', ar: 'الآن قيمة `n` هي 10.' } },
      { line: 'data[0] = data[0] * 2;', say: { en: 'The parameter refers to the same array as in `main`, so the real element becomes 10.', ar: 'يشير المتغير إلى المصفوفة نفسها في `main`، لذلك يصبح العنصر الحقيقي `data[0]` بقيمة 10.' } },
      { line: 'data = new int[] {100, 200};', say: { en: 'The parameter now refers to a new array. `main` still holds the old one.', ar: 'يشير المتغير `data` الآن إلى مصفوفة جديدة. أما `main` فما زالت تحتفظ بالقديمة.' } },
      { line: 'data[1] = 7;', say: { en: 'This changes only the new array, which disappears when the method ends.', ar: 'هذا يغيّر `data[1]` في المصفوفة الجديدة فقط، وهي تختفي عند انتهاء الدالة.' } },
      { line: 'println(data[0] + " " + data[1]);', say: { en: 'The original array has 10 and its old 6.', ar: 'المصفوفة الأصلية فيها `data[0]` بقيمة 10 وقيمتها القديمة 6.' } },
    ],
  },
  {
    id: 't4',
    title: 'Same text, same object?',
    level: 'medium',
    files: {
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        String a = "cs102";
        String b = "cs102";
        String c = new String("cs102");
        System.out.println(a == b);
        System.out.println(a == c);
        System.out.println(a.equals(c));
        String d = a;
        a = a + "!";
        System.out.println(a + " " + d);
        System.out.println(d.indexOf("1") + d.length());
    }
}
`,
    },
    steps: [
      { line: 'String b = "cs102";', say: { en: 'Java stores equal text literals once, so `a` and `b` share one object.', ar: 'تخزّن Java النصوص الحرفية المتساوية مرة واحدة، لذلك يشترك `a` و`b` في كائن واحد.' } },
      { line: 'String c = new String', say: { en: '`new` always creates another object, even when the text is equal.', ar: 'تنشئ `new` دائمًا كائنًا آخر حتى لو كان النص متساويًا.' } },
      { line: 'println(a == b)', say: { en: 'Same object, so true.', ar: 'الكائن نفسه، لذلك `true`.' } },
      { line: 'println(a == c)', say: { en: 'Different objects, so false.', ar: 'كائنان مختلفان، لذلك `false`.' } },
      { line: 'println(a.equals(c))', say: { en: '`equals` compares the text, so true.', ar: 'تقارن `equals` النص، لذلك `true`.' } },
      { line: 'a = a + "!";', say: { en: 'Strings do not change. This creates a new string and points `a` at it. `d` keeps the old one.', ar: 'النصوص لا تتغير. ينشئ هذا السطر نصًا جديدًا ويجعل `a` تشير إليه. وتبقى `d` مع النص القديم.' } },
      { line: 'println(a + " " + d)', say: { en: 'The two variables now show different text.', ar: 'المتغيران `a` و`d` يعرضان الآن نصين مختلفين.' } },
      { line: 'd.indexOf("1")', say: { en: '`indexOf` gives 2 and `length` gives 5. Both are `int`, so `+` adds them: 7.', ar: 'تعطي `indexOf` القيمة 2 وتعطي `length` القيمة 5. كلاهما `int`، لذلك `+` تجمعهما: 7.' } },
    ],
  },
  {
    id: 't5',
    title: 'Methods calling methods',
    level: 'exam',
    files: {
      'Main.java': java`
public class Main {
    static int f(int x) {
        System.out.println("f" + x);
        if (x <= 1) {
            return 1;
        }
        return x + g(x - 1);
    }

    static int g(int x) {
        System.out.println("g" + x);
        return 2 * f(x - 1);
    }

    public static void main(String[] args) {
        int result = f(4);
        System.out.println(result);
    }
}
`,
    },
    steps: [
      { line: 'int result = f(4);', say: { en: '`main` waits here until `f(4)` returns.', ar: 'تنتظر `main` هنا حتى ترجع `f(4)`.' } },
      { line: 'println("f" + x)', say: { en: '`f` starts with `x` = 4.', ar: 'تبدأ `f` مع `x` بقيمة 4.' } },
      { line: 'return x + g(x - 1);', say: { en: '4 is not 1 or less. `f(4)` must wait for `g(3)` before it can add.', ar: 'القيمة 4 ليست 1 أو أقل. تنتظر `f(4)` ناتج `g(3)` قبل الجمع.' } },
      { line: 'println("g" + x)', say: { en: '`g` starts with its own `x` = 3.', ar: 'تبدأ `g` مع `x` خاصة بها بقيمة 3.' } },
      { line: 'return 2 * f(x - 1);', say: { en: '`g(3)` waits for `f(2)`.', ar: 'تنتظر `g(3)` ناتج `f(2)`.' } },
      { line: 'println("f" + x)', say: { en: '`f` runs again with `x` = 2.', ar: 'تعمل `f` مرة أخرى مع `x` بقيمة 2.' } },
      { line: 'println("g" + x)', say: { en: '`f(2)` calls `g(1)`.', ar: 'تستدعي `f(2)` الدالة `g(1)`.' } },
      { line: 'println("f" + x)', say: { en: '`g(1)` calls `f(0)`.', ar: 'تستدعي `g(1)` الدالة `f(0)`.' } },
      { line: 'return 1;', say: { en: '0 is not above 1, so `f(0)` returns 1. Now go back up: `g(1)` = 2 * 1 = 2, `f(2)` = 2 + 2 = 4, `g(3)` = 2 * 4 = 8, `f(4)` = 4 + 8 = 12.', ar: 'القيمة 0 أقل من 1، لذلك ترجع `f(0)` القيمة 1. الآن نعود للأعلى: `g(1)` = 2 * 1 = 2، ثم `f(2)` = 2 + 2 = 4، ثم `g(3)` = 2 * 4 = 8، ثم `f(4)` = 4 + 8 = 12.' } },
      { line: 'println(result)', say: { en: 'The final value is 12.', ar: 'القيمة النهائية في `result` هي 12.' } },
    ],
  },
]
