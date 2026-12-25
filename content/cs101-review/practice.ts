import { java, type Bug, type Problem } from '../types.ts'

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'Average of two marks',
    level: 'easy',
    prompt: 'Complete `average`. It takes two `int` marks and returns their average as a `double`, with the fraction.\n\n`average(7, 8)` returns `7.5`.',
    starter: { 'Main.java': java`
public class Main {
    static double average(int a, int b) {
        return 0;
    }

    public static void main(String[] args) {
        System.out.println(average(7, 8));
    }
}
` },
    solution: { 'Main.java': java`
public class Main {
    static double average(int a, int b) {
        return (a + b) / 2.0;
    }

    public static void main(String[] args) {
        System.out.println(average(7, 8));
    }
}
` },
    tests: [
      { name: 'Even sum', code: java`
System.out.println(Main.average(10, 20));
` },
      { name: 'Odd sum keeps the .5', code: java`
System.out.println(Main.average(7, 8));
System.out.println(Main.average(0, 1));
` },
      { name: 'Negative values', code: java`
System.out.println(Main.average(-3, -4));
` },
    ],
    hints: [
      { en: 'What does Java do with the fraction when both sides of `/` are `int`?', ar: 'ماذا تفعل Java بالكسر عندما يكون طرفا `/` من نوع `int`؟' },
      { en: 'At least one side of the division must be a `double`.', ar: 'يجب أن يكون أحد طرفي القسمة على الأقل من نوع `double`.' },
      { en: 'Add first in parentheses, then divide by `2.0`.', ar: 'اجمع أولًا داخل أقواس، ثم اقسم على `2.0`.' },
    ],
    note: { en: '`(double) (a + b) / 2` also works. `(double) ((a + b) / 2)` does not, because the fraction is already gone.', ar: 'تعمل أيضًا `(double) (a + b) / 2`. أما `(double) ((a + b) / 2)` فلا تعمل لأن الكسر ضاع قبل التحويل.' },
  },
  {
    id: 'p2',
    title: 'Count a letter',
    level: 'easy',
    prompt: 'Complete `count`. It returns how many times the letter `c` appears in `text`. Capital and small letters are different.\n\n`count("banana", \'a\')` returns `3`.',
    starter: { 'Main.java': java`
public class Main {
    static int count(String text, char c) {
        return 0;
    }

    public static void main(String[] args) {
        System.out.println(count("banana", 'a'));
    }
}
` },
    solution: { 'Main.java': java`
public class Main {
    static int count(String text, char c) {
        int found = 0;
        for (int i = 0; i < text.length(); i++) {
            if (text.charAt(i) == c) {
                found++;
            }
        }
        return found;
    }

    public static void main(String[] args) {
        System.out.println(count("banana", 'a'));
    }
}
` },
    tests: [
      { name: 'Letter appears several times', code: java`
System.out.println(Main.count("banana", 'a'));
` },
      { name: 'First and last positions count', code: java`
System.out.println(Main.count("level", 'l'));
` },
      { name: 'Capital letters are different', code: java`
System.out.println(Main.count("Anna", 'a'));
` },
      { name: 'Empty text', code: java`
System.out.println(Main.count("", 'x'));
` },
    ],
    hints: [
      { en: 'You need a counter that starts at 0 and a loop over the positions of the text.', ar: 'تحتاج إلى عداد يبدأ من 0 وحلقة تمر على مواقع النص `text`.' },
      { en: '`text.charAt(i)` gives the character at position `i`. The last position is `text.length() - 1`.', ar: 'تعطي `text.charAt(i)` الحرف في الموقع `i`. وآخر موقع هو `text.length() - 1`.' },
      { en: 'Characters are simple values, so compare them with `==`.', ar: 'الحروف من نوع `char` قيم بسيطة، لذلك قارنها باستخدام `==`.' },
    ],
    note: { en: '`==` is right for `char` and wrong for `String`. An empty text needs no special case, because the loop runs zero times.', ar: 'المقارنة `==` صحيحة مع `char` وخاطئة مع `String`. والنص الفارغ لا يحتاج إلى حالة خاصة لأن الحلقة لا تعمل أي مرة.' },
  },
  {
    id: 'p3',
    title: 'Largest number',
    level: 'easy',
    prompt: 'Complete `largest`. It returns the biggest value in `data`. The array always has at least one element, and the values can be negative.',
    starter: { 'Main.java': java`
public class Main {
    static int largest(int[] data) {
        return 0;
    }

    public static void main(String[] args) {
        System.out.println(largest(new int[] {4, 9, 2}));
    }
}
` },
    solution: { 'Main.java': java`
public class Main {
    static int largest(int[] data) {
        int best = data[0];
        for (int value : data) {
            if (value > best) {
                best = value;
            }
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(largest(new int[] {4, 9, 2}));
    }
}
` },
    tests: [
      { name: 'Largest in the middle', code: java`
System.out.println(Main.largest(new int[] {4, 9, 2}));
` },
      { name: 'Largest is last', code: java`
System.out.println(Main.largest(new int[] {1, 2, 3}));
` },
      { name: 'Only negative numbers', code: java`
System.out.println(Main.largest(new int[] {-8, -3, -5}));
` },
      { name: 'One element', code: java`
System.out.println(Main.largest(new int[] {6}));
` },
    ],
    hints: [
      { en: 'Keep the best value so far in a variable and update it inside a loop.', ar: 'احتفظ بأفضل قيمة حتى الآن في متغير وحدّثها داخل حلقة.' },
      { en: 'What is a safe first value when every number could be negative? Not 0.', ar: 'ما القيمة الأولى الآمنة إذا كانت كل الأعداد سالبة؟ ليست 0.' },
      { en: 'Start with `data[0]`.', ar: 'ابدأ بالقيمة `data[0]`.' },
    ],
    note: { en: 'Starting from 0 fails when every value is negative. Starting from the first element is always safe.', ar: 'البدء من 0 يفشل عندما تكون كل القيم سالبة. أما البدء من أول عنصر `data[0]` فآمن دائمًا.' },
  },
  {
    id: 'p4',
    title: 'Sum of digits',
    level: 'medium',
    prompt: 'Complete `digitSum`. It returns the sum of the digits of `n`. Ignore a minus sign.\n\n`digitSum(472)` returns `13`. `digitSum(-50)` returns `5`.',
    starter: { 'Main.java': java`
public class Main {
    static int digitSum(int n) {
        return 0;
    }

    public static void main(String[] args) {
        System.out.println(digitSum(472));
    }
}
` },
    solution: { 'Main.java': java`
public class Main {
    static int digitSum(int n) {
        int rest = Math.abs(n);
        int sum = 0;
        while (rest > 0) {
            sum += rest % 10;
            rest /= 10;
        }
        return sum;
    }

    public static void main(String[] args) {
        System.out.println(digitSum(472));
    }
}
` },
    tests: [
      { name: 'Three digits', code: java`
System.out.println(Main.digitSum(472));
` },
      { name: 'Zeros inside', code: java`
System.out.println(Main.digitSum(90061));
` },
      { name: 'Negative number', code: java`
System.out.println(Main.digitSum(-50));
` },
      { name: 'Zero', code: java`
System.out.println(Main.digitSum(0));
` },
    ],
    hints: [
      { en: '`n % 10` gives the last digit. What removes the last digit?', ar: 'تعطي `n % 10` آخر رقم. فما الذي يحذف آخر رقم؟' },
      { en: 'Repeat while the number is not 0: add `n % 10`, then divide by 10.', ar: 'كرّر ما دام العدد ليس 0: أضف `n % 10` ثم اقسم على 10.' },
      { en: 'In Java, `-50 % 10` is not positive. Use `Math.abs(n)` before the loop.', ar: 'في Java ناتج `%` مع عدد سالب ليس موجبًا. استخدم `Math.abs(n)` قبل الحلقة.' },
    ],
    note: { en: 'Here int division is useful: `472 / 10` is 47, which drops the last digit.', ar: 'قسمة الأعداد الصحيحة مفيدة هنا: `472 / 10` تساوي 47 فتحذف آخر رقم.' },
  },
  {
    id: 'p5',
    title: 'Palindrome sentence',
    level: 'medium',
    prompt: 'Complete `isPalindrome`. It returns `true` when the text reads the same in both directions. Ignore spaces, and treat capital and small letters as equal.\n\n`isPalindrome("Never odd or even")` returns `true`.',
    starter: { 'Main.java': java`
public class Main {
    static boolean isPalindrome(String text) {
        return false;
    }

    public static void main(String[] args) {
        System.out.println(isPalindrome("Never odd or even"));
    }
}
` },
    solution: { 'Main.java': java`
public class Main {
    static boolean isPalindrome(String text) {
        String clean = text.replace(" ", "").toLowerCase();
        int left = 0;
        int right = clean.length() - 1;
        while (left < right) {
            if (clean.charAt(left) != clean.charAt(right)) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }

    public static void main(String[] args) {
        System.out.println(isPalindrome("Never odd or even"));
    }
}
` },
    tests: [
      { name: 'Simple words', code: java`
System.out.println(Main.isPalindrome("level"));
System.out.println(Main.isPalindrome("levels"));
` },
      { name: 'Spaces and capital letters', code: java`
System.out.println(Main.isPalindrome("Never odd or even"));
System.out.println(Main.isPalindrome("Java class"));
` },
      { name: 'Even number of letters', code: java`
System.out.println(Main.isPalindrome("Anna"));
System.out.println(Main.isPalindrome("abca"));
` },
      { name: 'Empty and one letter', code: java`
System.out.println(Main.isPalindrome(""));
System.out.println(Main.isPalindrome("x"));
` },
    ],
    hints: [
      { en: 'First make a clean version of the text. Remember that string methods return a new string.', ar: 'جهّز أولًا نسخة نظيفة من النص. وتذكر أن دوال `String` ترجع نصًا جديدًا.' },
      { en: '`replace(" ", "")` removes spaces and `toLowerCase()` makes letters equal.', ar: 'تحذف `replace(" ", "")` المسافات، وتوحّد `toLowerCase()` حالة الحروف.' },
      { en: 'Compare the first letter with the last, then move both positions toward the middle. One difference is enough to return `false`.', ar: 'قارن أول حرف بآخر حرف، ثم حرّك الموقعين نحو الوسط. اختلاف واحد يكفي لإرجاع `false`.' },
    ],
    note: { en: 'Return `true` only after the loop has finished. Returning it inside the loop would check just one pair.', ar: 'أرجع `true` فقط بعد انتهاء الحلقة. إرجاعها داخل الحلقة يفحص زوجًا واحدًا فقط.' },
  },
  {
    id: 'p6',
    title: 'Shift an array to the right',
    level: 'medium',
    prompt: 'Complete `shift`. It moves every element of `data` one place to the right. The last element goes to the front. Change the array itself and return nothing.\n\n`{1, 2, 3, 4}` becomes `{4, 1, 2, 3}`.',
    starter: { 'Main.java': java`
import java.util.Arrays;

public class Main {
    static void shift(int[] data) {
    }

    public static void main(String[] args) {
        int[] data = {1, 2, 3, 4};
        shift(data);
        System.out.println(Arrays.toString(data));
    }
}
` },
    solution: { 'Main.java': java`
import java.util.Arrays;

public class Main {
    static void shift(int[] data) {
        if (data.length == 0) {
            return;
        }
        int last = data[data.length - 1];
        for (int i = data.length - 1; i > 0; i--) {
            data[i] = data[i - 1];
        }
        data[0] = last;
    }

    public static void main(String[] args) {
        int[] data = {1, 2, 3, 4};
        shift(data);
        System.out.println(Arrays.toString(data));
    }
}
` },
    tests: [
      { name: 'Four elements', code: java`
int[] data = {1, 2, 3, 4};
Main.shift(data);
System.out.println(Arrays.toString(data));
` },
      { name: 'Shifting twice', code: java`
int[] data = {5, 6, 7};
Main.shift(data);
Main.shift(data);
System.out.println(Arrays.toString(data));
` },
      { name: 'One element and empty array', code: java`
int[] one = {9};
Main.shift(one);
System.out.println(Arrays.toString(one));
int[] none = {};
Main.shift(none);
System.out.println(Arrays.toString(none));
` },
    ],
    hints: [
      { en: 'One value will be overwritten. Which one must you save first?', ar: 'ستُستبدل قيمة واحدة. أي قيمة يجب أن تحفظها أولًا؟' },
      { en: 'If you copy from left to right, `data[0]` spreads everywhere. Loop from the end to the start.', ar: 'إذا نسخت من اليسار إلى اليمين فستنتشر `data[0]` في كل مكان. ابدأ الحلقة من النهاية.' },
      { en: 'Inside the loop: `data[i] = data[i - 1]`, while `i` goes down to 1. Then put the saved value in `data[0]`.', ar: 'داخل الحلقة: `data[i] = data[i - 1]` وتنزل `i` حتى 1. ثم ضع القيمة المحفوظة في `data[0]`.' },
    ],
    note: { en: 'The method can change the caller\'s array because it receives a copy of the reference. Writing `data = new int[...]` inside it would not reach the caller.', ar: 'تستطيع الدالة تغيير مصفوفة المستدعي لأنها تستلم نسخة من المرجع. أما `data = new int[...]` داخلها فلا تصل إلى المستدعي.' },
  },
  {
    id: 'p7',
    title: 'Marks from the keyboard',
    level: 'exam',
    prompt: 'Complete `main`. Read `int` marks with `Scanner` until the user enters `-1`. Then print three lines:\n\n`Count: 3`\n\n`Average: 81.67` with two decimals\n\n`Highest: 95`\n\nIf `-1` comes first, print only `No marks`.',
    starter: { 'Main.java': java`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int mark = in.nextInt();
    }
}
` },
    solution: { 'Main.java': java`
import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int count = 0;
        int sum = 0;
        int highest = 0;
        int mark = in.nextInt();
        while (mark != -1) {
            if (count == 0 || mark > highest) {
                highest = mark;
            }
            count++;
            sum += mark;
            mark = in.nextInt();
        }
        if (count == 0) {
            System.out.println("No marks");
            return;
        }
        double average = (double) sum / count;
        System.out.println("Count: " + count);
        System.out.println(String.format("Average: %.2f", average));
        System.out.println("Highest: " + highest);
    }
}
` },
    tests: [
      { name: 'Three marks', stdin: '70 80 95 -1\n', code: java`
Main.main(new String[0]);
` },
      { name: 'Highest comes first', stdin: '88 40\n61\n-1\n', code: java`
Main.main(new String[0]);
` },
      { name: 'No marks', stdin: '-1\n', code: java`
Main.main(new String[0]);
` },
      { name: 'Values after -1 are ignored', stdin: '50 -1 100\n', code: java`
Main.main(new String[0]);
` },
    ],
    hints: [
      { en: 'Read one mark before the loop. Read the next one as the last step inside the loop.', ar: 'اقرأ علامة قبل الحلقة، ثم اقرأ التالية في آخر خطوة داخل الحلقة باستخدام `nextInt()`.' },
      { en: 'Keep `count`, `sum` and `highest`. The value -1 must never be added.', ar: 'احتفظ بـ `count` و`sum` و`highest`. ولا يجب أن تُضاف القيمة -1 أبدًا.' },
      { en: 'Use `String.format("Average: %.2f", average)` and cast `sum` to `double` before dividing.', ar: 'استخدم `String.format("Average: %.2f", average)` وحوّل `sum` إلى `double` قبل القسمة.' },
    ],
    note: { en: 'Checking `count == 0` before dividing matters. With a `double` result, 0 / 0 would print NaN instead of crashing.', ar: 'فحص `count == 0` قبل القسمة مهم. فمع ناتج `double` ستطبع القسمة 0 / 0 الكلمة NaN بدل أن يتوقف البرنامج.' },
  },
  {
    id: 'p8',
    title: 'Compress a text',
    level: 'exam',
    prompt: 'Complete `compress`. Replace each group of equal neighbouring letters with the letter and the size of the group.\n\n`compress("aaabcc")` returns `"a3b1c2"`. An empty text returns an empty text.',
    starter: { 'Main.java': java`
public class Main {
    static String compress(String text) {
        return "";
    }

    public static void main(String[] args) {
        System.out.println(compress("aaabcc"));
    }
}
` },
    solution: { 'Main.java': java`
public class Main {
    static String compress(String text) {
        String result = "";
        int i = 0;
        while (i < text.length()) {
            char c = text.charAt(i);
            int size = 0;
            while (i < text.length() && text.charAt(i) == c) {
                size++;
                i++;
            }
            result += c + "" + size;
        }
        return result;
    }

    public static void main(String[] args) {
        System.out.println(compress("aaabcc"));
    }
}
` },
    tests: [
      { name: 'Groups of different sizes', code: java`
System.out.println(Main.compress("aaabcc"));
` },
      { name: 'No repeated letters', code: java`
System.out.println(Main.compress("abc"));
` },
      { name: 'Same letter in two places', code: java`
System.out.println(Main.compress("aabbaa"));
` },
      { name: 'Ten or more, and empty', code: java`
System.out.println(Main.compress("xxxxxxxxxxxx"));
System.out.println("[" + Main.compress("") + "]");
` },
    ],
    hints: [
      { en: 'Work group by group. Remember the current letter, and count how long it continues.', ar: 'اعمل مجموعة بعد مجموعة. تذكر الحرف الحالي وعد كم مرة يستمر باستخدام `charAt`.' },
      { en: 'Use an inner `while` that moves `i` forward as long as the letter stays the same.', ar: 'استخدم `while` داخلية تحرّك `i` للأمام ما دام الحرف نفسه.' },
      { en: 'Check `i < text.length()` before `text.charAt(i)`. And `c + size` adds numbers, so put a string between them.', ar: 'افحص `i < text.length()` قبل `text.charAt(i)`. والعبارة `c + size` تجمع أعدادًا، لذلك ضع نصًا بينهما.' },
    ],
    note: { en: '`c + size` is `char` plus `int`, which gives a number such as 100. The `""` in the middle turns it into text. The order of the two conditions in the inner loop stops `charAt` from going past the end.', ar: 'العبارة `c + size` هي `char` مع `int` فتعطي عددًا مثل 100. وضع `""` في الوسط يحوّلها إلى نص. وترتيب الشرطين في الحلقة الداخلية يمنع `charAt` من تجاوز النهاية.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'The average loses its fraction',
    level: 'easy',
    task: '`average` should return the exact average of the marks.',
    files: { 'Main.java': java`
public class Main {
    static double average(int[] marks) {
        int sum = 0;
        for (int mark : marks) {
            sum += mark;
        }
        return sum / marks.length;
    }

    public static void main(String[] args) {
        int[] marks = {80, 85, 90, 92};
        System.out.println(average(marks));
    }
}
` },
    line: 'return sum / marks.length;',
    fix: 'return (double) sum / marks.length;',
    result: 'wrong output',
    why: { en: 'Both values are `int`, so the division drops .75 before the result becomes a `double`. Cast one side first.', ar: 'القيمتان من نوع `int`، لذلك تحذف القسمة 0.75 قبل أن يصبح الناتج `double`. حوّل أحد الطرفين أولًا.' },
  },
  {
    id: 'b2',
    title: 'The name is never found',
    level: 'medium',
    task: '`find` should return the position of the name, or -1 when it is missing.',
    files: { 'Main.java': java`
public class Main {
    static int find(String[] names, String wanted) {
        for (int i = 0; i < names.length; i++) {
            if (names[i] == wanted) {
                return i;
            }
        }
        return -1;
    }

    public static void main(String[] args) {
        String[] names = {"Sara", "Omar", "Lina"};
        String wanted = new String("Omar");
        System.out.println(find(names, wanted));
        System.out.println(find(names, "Ali"));
    }
}
` },
    line: 'if (names[i] == wanted) {',
    fix: 'if (names[i].equals(wanted)) {',
    result: 'wrong output',
    why: { en: '`==` asks whether both variables refer to the same object. `wanted` is a different object with the same letters, so use `equals`.', ar: 'تسأل `==` هل يشير المتغيران إلى الكائن نفسه. و`wanted` كائن آخر له الحروف نفسها، لذلك استخدم `equals`.' },
  },
  {
    id: 'b3',
    title: 'One step too far',
    level: 'easy',
    task: 'The program should print the word backwards.',
    files: { 'Main.java': java`
public class Main {
    static String reverse(String word) {
        String result = "";
        for (int i = word.length(); i >= 0; i--) {
            result += word.charAt(i);
        }
        return result;
    }

    public static void main(String[] args) {
        System.out.println(reverse("stop"));
    }
}
` },
    line: 'for (int i = word.length(); i >= 0; i--) {',
    fix: 'for (int i = word.length() - 1; i >= 0; i--) {',
    result: 'crashes',
    why: { en: 'A word with 4 letters has positions 0 to 3. The loop starts at 4, which does not exist.', ar: 'الكلمة المكونة من 4 حروف لها المواقع من 0 إلى 3. تبدأ الحلقة من `word.length()` أي 4 وهو غير موجود.' },
  },
  {
    id: 'b4',
    title: 'Every number looks prime',
    level: 'exam',
    task: '`isPrime` should return `true` only for numbers that divide by 1 and themselves.',
    files: { 'Main.java': java`
public class Main {
    static boolean isPrime(int n) {
        boolean prime = n > 1;
        for (int i = 2; i < n; i++) {
            prime = n % i != 0;
        }
        return prime;
    }

    public static void main(String[] args) {
        for (int n = 7; n <= 10; n++) {
            System.out.println(n + " " + isPrime(n));
        }
    }
}
` },
    line: 'prime = n % i != 0;',
    fix: 'prime = prime && n % i != 0;',
    result: 'wrong output',
    why: { en: 'Each turn overwrites the earlier answer, so only the last divisor counts. A `false` must stay `false`. Returning `false` as soon as `n % i == 0` works too.', ar: 'كل دورة تمسح الإجابة السابقة، فلا يُحسب إلا آخر قاسم. يجب أن تبقى `false` كما هي. ويمكن أيضًا إرجاع `false` فور أن يتحقق `n % i == 0`.' },
  },
]
