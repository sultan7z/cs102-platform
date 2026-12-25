import type { Failure } from './compile-errors.ts'
import { java } from './types.ts'

/** Keyed by exception class name. Each sample is run to prove that it throws this exception. */
export const runtimeErrors: Record<string, Failure> = {
  ArrayIndexOutOfBoundsException: {
    title: 'The index is outside the array',
    say: { en: 'The number in the message is the index you used. Valid indexes go from 0 to `length - 1`. Check the loop limit for `<=` that should be `<`.', ar: 'الرقم في الرسالة هو الموقع الذي استخدمته. المواقع الصحيحة من 0 إلى `length - 1`. راجع حد الحلقة: ربما كتبت `<=` بدل `<`.' },
    sample: java`
int[] a = {1, 2, 3};
System.out.println(a[3]);
`,
  },
  NullPointerException: {
    title: 'Something is null',
    say: { en: 'You used a dot or `[ ]` on a variable that refers to no object. Look at this line, find which variable can be `null`, and check where it should have been created with `new`.', ar: 'استخدمت النقطة أو `[ ]` مع متغير لا يشير إلى كائن. ابحث في هذا السطر عن المتغير الذي قد يكون `null`، ثم راجع أين كان يجب إنشاؤه باستخدام `new`.' },
    sample: java`
String[] names = new String[2];
System.out.println(names[0].length());
`,
  },
  ArithmeticException: {
    title: 'Division by zero',
    say: { en: 'An `int` was divided by 0 with `/` or `%`. Check the divisor before you divide.', ar: 'قُسم عدد `int` على 0 باستخدام `/` أو `%`. افحص المقسوم عليه قبل القسمة.' },
    sample: java`
int n = 0;
System.out.println(5 / n);
`,
  },
  ClassCastException: {
    title: 'The object has another type',
    say: { en: 'The cast says one type, but the real object is something else. The message names both. Check with `instanceof` before casting.', ar: 'يذكر التحويل نوعًا، لكن الكائن الحقيقي من نوع آخر. وتذكر الرسالة النوعين. افحص باستخدام `instanceof` قبل التحويل.' },
    sample: java`
Object o = "text";
Integer i = (Integer) o;
`,
  },
  NumberFormatException: {
    title: 'This text is not a number',
    say: { en: '`Integer.parseInt` accepts only digits and a sign. Spaces, letters and a decimal point all fail.', ar: 'تقبل `Integer.parseInt` الأرقام والإشارة فقط. المسافات والحروف والفاصلة العشرية كلها تفشل.' },
    sample: java`
Integer.parseInt("12 ");
`,
  },
  StringIndexOutOfBoundsException: {
    title: 'The index is outside the string',
    say: { en: 'Valid positions go from 0 to `length() - 1`. For `substring(a, b)`, `b` can be at most `length()`.', ar: 'المواقع الصحيحة من 0 إلى `length() - 1`. وفي `substring(a, b)` أكبر قيمة لـ `b` هي `length()`.' },
    sample: java`
System.out.println("abc".charAt(3));
`,
  },
  IndexOutOfBoundsException: {
    title: 'The index is outside the list',
    say: { en: 'The message shows the index and the size. Valid indexes go from 0 to `size() - 1`.', ar: 'تعرض الرسالة الموقع والحجم. المواقع الصحيحة من 0 إلى `size() - 1`.' },
    sample: java`
List<String> list = new ArrayList<>();
list.get(0);
`,
  },
  NegativeArraySizeException: {
    title: 'An array cannot have a negative size',
    say: { en: 'The size in `new int[n]` was below 0. Check how `n` is calculated.', ar: 'كان الحجم في `new int[n]` أقل من 0. راجع كيف تُحسب `n`.' },
    sample: java`
int n = -1;
int[] a = new int[n];
`,
  },
  StackOverflowError: {
    title: 'A method keeps calling itself',
    say: { en: 'The calls never stop. Check the stopping condition of the recursion, and that a constructor, setter or `toString` does not call itself.', ar: 'لا تتوقف الاستدعاءات. راجع شرط التوقف، وتأكد أن المُنشئ أو setter أو `toString` لا يستدعي نفسه.' },
    sample: java`
public class Main {
    static void go() {
        go();
    }

    public static void main(String[] args) {
        go();
    }
}
`,
  },
  InputMismatchException: {
    title: 'The input has another type',
    say: { en: '`nextInt()` found text that is not an int. Check it with `hasNextInt()` first.', ar: 'وجدت `nextInt()` نصًا ليس عددًا صحيحًا. افحص أولًا باستخدام `hasNextInt()`.' },
    sample: java`
new Scanner("abc").nextInt();
`,
  },
  NoSuchElementException: {
    title: 'There is nothing left to take',
    say: { en: 'You asked for the next value, but the input or collection is empty. Check with `hasNext()` first.', ar: 'طلبت القيمة التالية لكن المدخلات أو المجموعة فارغة. افحص أولًا باستخدام `hasNext()`.' },
    sample: java`
new Scanner("").next();
`,
  },
  ArrayStoreException: {
    title: 'The wrong type for this array',
    say: { en: 'The array was created for one type, and you stored another. `Object[] a = new String[1]` still accepts only strings.', ar: 'أُنشئت المصفوفة لنوع وخزّنت فيها نوعًا آخر. المصفوفة `Object[] a = new String[1]` تقبل النصوص فقط.' },
    sample: java`
Object[] a = new String[1];
a[0] = 5;
`,
  },
  IllegalArgumentException: {
    title: 'A method refused this value',
    say: { en: 'The method checked its argument and rejected it. Read the message after the colon to see why.', ar: 'فحصت الدالة القيمة ورفضتها. اقرأ الرسالة بعد النقطتين لمعرفة السبب. النوع هو `IllegalArgumentException`.' },
    sample: java`
throw new IllegalArgumentException("age below 0");
`,
  },
  IllegalStateException: {
    title: 'The object is not ready for this',
    say: { en: 'The method was called at the wrong time, for example `remove()` on an iterator before `next()`.', ar: 'استُدعيت الدالة في وقت غير مناسب، مثل `remove()` في iterator قبل `next()`.' },
    sample: java`
List<String> list = new ArrayList<>();
list.iterator().remove();
`,
  },
  UnsupportedOperationException: {
    title: 'This collection cannot do that',
    say: { en: 'The collection does not allow this change. `Arrays.asList` has a fixed size. Copy it into a `new ArrayList<>(...)` first.', ar: 'لا تسمح هذه المجموعة بهذا التغيير. حجم `Arrays.asList` ثابت. انسخها أولًا إلى `new ArrayList<>(...)`.' },
    sample: java`
Arrays.asList(1, 2).add(3);
`,
  },
  ConcurrentModificationException: {
    title: 'The list changed during the loop',
    say: { en: 'You added or removed elements inside a for-each loop. Use an `Iterator` and its `remove()`.', ar: 'أضفت أو حذفت عناصر داخل حلقة for-each. استخدم `Iterator` ودالته `remove()`.' },
    sample: java`
List<Integer> list = new ArrayList<>(Arrays.asList(1, 2, 3));
for (Integer i : list) {
    list.remove(i);
}
`,
  },
  FileNotFoundException: {
    title: 'The file could not be opened',
    say: { en: 'There is no file with this name in the folder of the program, or its folder does not exist. Check the spelling. In this app every run starts with an empty folder, so the program must create the file first.', ar: 'لا يوجد ملف بهذا الاسم في مجلد البرنامج، أو أن المجلد نفسه غير موجود. راجع كتابة الاسم. في هذا التطبيق يبدأ كل تشغيل بمجلد فارغ، لذلك يجب أن ينشئ البرنامج الملف أولًا.' },
    sample: java`
import java.io.*;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) throws IOException {
        Scanner in = new Scanner(new File("none.txt"));
    }
}
`,
  },
}
