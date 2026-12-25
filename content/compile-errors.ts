import { java, type Text } from './types.ts'

export interface Failure { title: string; say: Text; sample: string }

/** Keyed by javac's own error code. Each sample is compiled to prove that it gives this error. */
export const compileErrors: Record<string, Failure> = {
  expected: {
    title: 'A symbol is missing',
    say: { en: 'Java expected the symbol in the message, usually `;` or `)`. The real mistake is often at the end of the line before.', ar: 'توقعت Java الرمز المذكور في الرسالة، وغالبًا يكون `;` أو `)`. والخطأ الحقيقي يكون عادة في نهاية السطر السابق.' },
    sample: java`
int a = 5
int b = 6;
`,
  },
  expected2: {
    title: 'A symbol is missing',
    say: { en: 'Java expected one of the two symbols in the message. Check brackets and `;` just before this place.', ar: 'توقعت Java أحد الرمزين المذكورين. راجع الأقواس و`;` قبل هذا المكان مباشرة.' },
    sample: java`
String s = new String;
`,
  },
  expected3: {
    title: 'Code outside a class',
    say: { en: 'Java found something that is not inside a class. Usually there is one `}` too many, and it closed the class early.', ar: 'وجدت Java شيئًا خارج أي صنف. غالبًا يوجد `}` زائد أغلق الصنف مبكرًا.' },
    sample: java`
public class Main {
    public static void main(String[] args) {
    }
}
}
`,
  },
  'premature.eof': {
    title: 'The file ended too early',
    say: { en: 'A `{` was never closed. Count the braces: every `{` needs its own `}`.', ar: 'يوجد `{` لم يُغلق. عد الأقواس: كل `{` يحتاج إلى `}` خاص به.' },
    sample: java`
public class Main {
    public static void main(String[] args) {
        int a = 1;
    }
`,
  },
  'cant.resolve.location': {
    title: 'Java does not know this name',
    say: { en: 'There is no variable or class with this name here. Check spelling and capital letters. Also check that it was declared, and that it is not inside another block.', ar: 'لا يوجد هنا متغير أو صنف بهذا الاسم. راجع الإملاء والحروف الكبيرة. وتأكد أنك عرّفته وأنه ليس داخل كتلة `{}` أخرى.' },
    sample: java`
int count = 1;
System.out.println(Count);
`,
  },
  'cant.resolve.location.args': {
    title: 'No method with this name and these values',
    say: { en: 'The class has no method with this name that accepts these arguments. Check the spelling, the number of arguments and their types.', ar: 'لا توجد في الصنف دالة بهذا الاسم تقبل هذه القيم. راجع الإملاء وعدد المعاملات وأنواعها.' },
    sample: java`
String s = "abc";
System.out.println(s.size());
`,
  },
  'cant.resolve': {
    title: 'Java does not know this name',
    say: { en: 'Nothing with this name exists here. Check spelling, capital letters and missing imports.', ar: 'لا يوجد شيء بهذا الاسم هنا. راجع الإملاء والحروف الكبيرة وأوامر `import` الناقصة.' },
    sample: java`
@Overide
class Main {
    public static void main(String[] args) {
    }
}
`,
  },
  'cant.resolve.args': {
    title: 'No method with this name and these values',
    say: { en: 'No method with this name accepts these arguments. Check the spelling, the number of arguments and their types.', ar: 'لا توجد دالة بهذا الاسم تقبل هذه القيم. راجع الإملاء وعدد المعاملات وأنواعها.' },
    sample: java`
Object o = new Object() { };
new Object() { void go() { } }.stop();
`,
  },
  'prob.found.req': {
    title: 'The types do not match',
    say: { en: 'You are putting a value into a place that needs another type. The message names both types. Going from `double` to `int` needs a cast, because the fraction is lost.', ar: 'تضع قيمة في مكان يحتاج إلى نوع آخر. وتذكر الرسالة النوعين. التحويل من `double` إلى `int` يحتاج إلى cast لأن الكسر يضيع.' },
    sample: java`
int a = 2.5;
`,
  },
  'missing.ret.stmt': {
    title: 'A path has no return',
    say: { en: 'The method promises to return a value, but one path reaches the end without `return`. Often an `else` or a final `return` after the loop is missing.', ar: 'تعد الدالة بإرجاع قيمة، لكن أحد المسارات يصل إلى النهاية بدون `return`. غالبًا تنقص `else` أو `return` أخيرة بعد الحلقة.' },
    sample: java`
public class Main {
    static int sign(int n) {
        if (n > 0) {
            return 1;
        }
    }

    public static void main(String[] args) {
        sign(1);
    }
}
`,
  },
  'var.might.not.have.been.initialized': {
    title: 'The variable has no value yet',
    say: { en: 'Local variables do not start at 0. Give this one a value before you read it, on every path.', ar: 'المتغيرات المحلية لا تبدأ من 0. أعطِ هذا المتغير قيمة قبل قراءته في كل المسارات.' },
    sample: java`
int sum;
System.out.println(sum);
`,
  },
  'already.defined': {
    title: 'This name is already used',
    say: { en: 'You declared the same name twice in one place. To change an existing variable, leave out the type: write `x = 5` and not `int x = 5`.', ar: 'عرّفت الاسم نفسه مرتين في المكان نفسه. لتغيير متغير موجود لا تكتب النوع: اكتب `x = 5` وليس `int x = 5`.' },
    sample: java`
int x = 1;
int x = 2;
`,
  },
  'non-static.cant.be.ref': {
    title: 'A static method has no object',
    say: { en: 'You are in a `static` method such as `main`, and this member belongs to an object. Create an object first and use it with a dot.', ar: 'أنت داخل دالة `static` مثل `main`، وهذا العضو يخص كائنًا. أنشئ كائنًا أولًا ثم استخدمه بالنقطة.' },
    sample: java`
public class Main {
    int count;

    public static void main(String[] args) {
        count = 5;
    }
}
`,
  },
  'report.access': {
    title: 'This member is private',
    say: { en: 'Only its own class can use a `private` member. Use a getter, a setter or another public method.', ar: 'لا يستخدم العضو `private` إلا صنفه. استخدم getter أو setter أو دالة عامة أخرى.' },
    sample: java`
class Box {
    private int size;
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Box().size);
    }
}
`,
  },
  'cant.apply.symbol': {
    title: 'The arguments do not fit',
    say: { en: 'The method or constructor exists, but it needs other arguments. Compare "required" and "found" in the message: number, order and types.', ar: 'الدالة أو المُنشئ موجود لكنه يحتاج إلى قيم أخرى. قارن بين "required" و"found" في الرسالة: العدد والترتيب والأنواع.' },
    sample: java`
class Box {
    Box(int size) {
    }
}

public class Main {
    public static void main(String[] args) {
        new Box();
    }
}
`,
  },
  'cant.apply.symbols': {
    title: 'No version fits these arguments',
    say: { en: 'There are several methods or constructors with this name, and none accepts these arguments. Check the number, order and types.', ar: 'توجد عدة دوال أو مُنشئات بهذا الاسم ولا يقبل أي منها هذه القيم. راجع العدد والترتيب والأنواع.' },
    sample: java`
class Box {
    Box(int size) {
    }

    Box(int width, int height) {
    }
}

public class Main {
    public static void main(String[] args) {
        new Box(1, 2, 3);
    }
}
`,
  },
  'does.not.override.abstract': {
    title: 'An abstract method is missing',
    say: { en: 'Your class must write every abstract method it inherits. The message names the missing one. Copy its name, parameters and return type exactly.', ar: 'يجب أن يكتب صنفك كل دالة `abstract` ورثها. وتذكر الرسالة الدالة الناقصة. انسخ اسمها ومعاملاتها ونوع الإرجاع كما هي.' },
    sample: java`
abstract class Shape {
    abstract double area();
}

class Square extends Shape {
}
`,
  },
  'abstract.cant.be.instantiated': {
    title: 'You cannot create this object',
    say: { en: 'This class is `abstract` or an interface, so `new` is not allowed. Create an object of a class that extends it.', ar: 'هذا الصنف `abstract` أو interface، لذلك لا تُسمح `new`. أنشئ كائنًا من صنف يرثه.' },
    sample: java`
abstract class Shape {
}

public class Main {
    public static void main(String[] args) {
        new Shape();
    }
}
`,
  },
  'method.does.not.override.superclass': {
    title: 'Nothing to override',
    say: { en: '`@Override` says that this method replaces an inherited one, but no inherited method matches. Check spelling, capital letters and parameter types.', ar: 'تعني `@Override` أن هذه الدالة تستبدل دالة موروثة، لكن لا توجد دالة مطابقة. راجع الإملاء والحروف الكبيرة وأنواع المعاملات.' },
    sample: java`
class Card {
    @Override
    public String tostring() {
        return "";
    }
}
`,
  },
  'override.weaker.access': {
    title: 'The new version is less open',
    say: { en: 'An overriding method cannot be more private than the original. `toString`, `equals` and interface methods must be `public`.', ar: 'لا يمكن أن تكون الدالة الجديدة أضيق وصولًا من الأصلية. يجب أن تكون `toString` و`equals` ودوال interface من نوع `public`.' },
    sample: java`
class Card {
    @Override
    String toString() {
        return "";
    }
}
`,
  },
  'invalid.meth.decl.ret.type.req': {
    title: 'The method has no return type',
    say: { en: 'Every method needs a return type, such as `void` or `int`. If you meant a constructor, its name must match the class name exactly.', ar: 'تحتاج كل دالة إلى نوع إرجاع مثل `void` أو `int`. وإذا كنت تقصد مُنشئًا فيجب أن يطابق اسمه اسم الصنف تمامًا.' },
    sample: java`
class Account {
    acount(int balance) {
    }
}
`,
  },
  'cant.assign.val.to.final.var': {
    title: 'A final variable cannot change',
    say: { en: '`final` means the value is set once. Remove `final`, or do not assign it again.', ar: 'تعني `final` أن القيمة تُعيّن مرة واحدة. احذف `final` أو لا تعيّن القيمة مرة أخرى.' },
    sample: java`
final int max = 5;
max = 6;
`,
  },
  'illegal.start.of.expr': {
    title: 'Something is out of place',
    say: { en: 'Java did not expect this here. Often a `}` is missing before a new method, or a value is missing after an operator.', ar: 'لم تتوقع Java هذا هنا. غالبًا ينقص `}` قبل دالة جديدة، أو تنقص قيمة بعد عملية مثل `+`.' },
    sample: java`
int a = 5 + ;
`,
  },
  'illegal.start.of.type': {
    title: 'A statement outside a method',
    say: { en: 'Statements such as `if`, `for` and `return` must be inside a method. Check for a `}` that closed the method too early.', ar: 'يجب أن تكون عبارات مثل `if` و`for` و`return` داخل دالة. ابحث عن `}` أغلق الدالة مبكرًا.' },
    sample: java`
public class Main {
    return 5;
}
`,
  },
  'not.stmt': {
    title: 'This line does nothing',
    say: { en: 'A line must do something: assign a value, call a method or change a variable. `a + 1;` alone does not. For a call, check the parentheses `()`.', ar: 'يجب أن يفعل السطر شيئًا: تعيين قيمة أو استدعاء دالة أو تغيير متغير. العبارة `a + 1;` وحدها لا تفعل. وعند الاستدعاء راجع الأقواس `()`.' },
    sample: java`
int a = 1;
a + 1;
`,
  },
  'operator.cant.be.applied.1': {
    title: 'This operator does not work on these types',
    say: { en: 'The two sides have types that this operator cannot use together. For example, `<` does not work on strings, and `&&` needs two `boolean` values.', ar: 'نوعا الطرفين لا يناسبان هذه العملية. مثلًا لا تعمل `<` مع النصوص، وتحتاج `&&` إلى قيمتين من نوع `boolean`.' },
    sample: java`
boolean b = "a" < "b";
`,
  },
  'operator.cant.be.applied': {
    title: 'This operator does not work on this type',
    say: { en: '`!` needs a `boolean`. `++` and `-` need a number.', ar: 'تحتاج `!` إلى `boolean`. وتحتاج `++` و`-` إلى عدد.' },
    sample: java`
int a = 5;
boolean b = !a;
`,
  },
  'incomparable.types': {
    title: 'These values can never be equal',
    say: { en: '`==` cannot compare these two types. Check that you are comparing the right variables.', ar: 'لا تستطيع `==` مقارنة هذين النوعين. تأكد أنك تقارن المتغيرات الصحيحة.' },
    sample: java`
String s = "5";
boolean b = s == 5;
`,
  },
  'unclosed.str.lit': {
    title: 'The string has no closing quote',
    say: { en: 'A string must end with `"` on the same line.', ar: 'يجب أن ينتهي النص بعلامة `"` في السطر نفسه.' },
    sample: java`
String s = "abc;
`,
  },
  'unclosed.char.lit': {
    title: 'Use double quotes for text',
    say: { en: 'Single quotes hold exactly one character, like `\'a\'`. Longer text needs double quotes.', ar: 'علامة الاقتباس المفردة لحرف واحد فقط مثل `\'a\'`. أما النص الأطول فيحتاج إلى علامتين مزدوجتين.' },
    sample: java`
String s = 'abc';
`,
  },
  'unreachable.stmt': {
    title: 'This line can never run',
    say: { en: 'The code before it always leaves, with `return` or `break`, or loops forever. Move or delete this line.', ar: 'الكود الذي قبله يخرج دائمًا بـ `return` أو `break` أو يدور بلا نهاية. انقل هذا السطر أو احذفه.' },
    sample: java`
while (true) {
}
System.out.println("done");
`,
  },
  'unreported.exception.need.to.catch.or.throw': {
    title: 'This exception must be handled',
    say: { en: 'The call can throw a checked exception. Put it in `try` and `catch`, or add `throws` to your method header.', ar: 'قد يرمي هذا الاستدعاء استثناءً مفحوصًا. ضعه داخل `try` و`catch`، أو أضف `throws` إلى رأس الدالة.' },
    sample: java`
Thread.sleep(5);
`,
  },
  'except.never.thrown.in.try': {
    title: 'This catch can never be used',
    say: { en: 'Nothing in the `try` block can throw this checked exception. Remove the `catch`, or catch the exception that can really happen.', ar: 'لا شيء داخل `try` يمكن أن يرمي هذا الاستثناء. احذف `catch` أو التقط الاستثناء الذي قد يحدث فعلًا.' },
    sample: java`
try {
    int a = 5;
} catch (java.io.IOException e) {
}
`,
  },
  'class.public.should.be.in.file': {
    title: 'File name and class name differ',
    say: { en: 'A `public` class must be in a file with the same name. Rename the class, or remove `public`.', ar: 'يجب أن يكون الصنف `public` في ملف بالاسم نفسه. غيّر اسم الصنف أو احذف `public`.' },
    sample: java`
public class Helper {
    public static void main(String[] args) {
        class Main { }
    }
}
`,
  },
  'duplicate.class': {
    title: 'Two classes have the same name',
    say: { en: 'This class is declared twice in the project. Delete or rename one.', ar: 'هذا الصنف معرّف مرتين في المشروع. احذف أحدهما أو غيّر اسمه. راجع `class`.' },
    sample: java`
class Box {
}

class Box {
}
`,
  },
  'else.without.if': {
    title: 'This else has no if',
    say: { en: '`else` must come right after the block of its `if`. Look for a `;` after the condition or a `}` too many.', ar: 'يجب أن تأتي `else` مباشرة بعد كتلة `if`. ابحث عن `;` بعد الشرط أو `}` زائد.' },
    sample: java`
int a = 1;
if (a > 0);
    a++;
else
    a--;
`,
  },
  'array.req.but.found': {
    title: 'This is not an array',
    say: { en: 'You used `[ ]` on something that is not an array, or used one index too many. For a String, use `charAt(i)`.', ar: 'استخدمت `[ ]` مع شيء ليس مصفوفة، أو استخدمت أرقام مواقع أكثر من اللازم. مع النص استخدم `charAt(i)`.' },
    sample: java`
String s = "abc";
System.out.println(s[0]);
`,
  },
  'cant.deref': {
    title: 'A simple type has no methods',
    say: { en: '`int`, `double`, `char` and `boolean` are not objects, so a dot does not work on them. Compare them with `==`.', ar: 'الأنواع `int` و`double` و`char` و`boolean` ليست كائنات، فلا تعمل معها النقطة. قارنها باستخدام `==`.' },
    sample: java`
int a = 5;
System.out.println(a.equals(5));
`,
  },
  'missing.meth.body.or.decl.abstract': {
    title: 'The method has no body',
    say: { en: 'Remove the `;` after the header and write a body in `{ }`, or declare the method `abstract`.', ar: 'احذف `;` بعد رأس الدالة واكتب الجسم داخل `{ }`، أو اجعل الدالة `abstract`.' },
    sample: java`
class Box {
    int size();
}
`,
  },
  'call.must.be.first.stmt.in.ctor': {
    title: 'super and this must come first',
    say: { en: '`super(...)` or `this(...)` must be the first line of a constructor.', ar: 'يجب أن تكون `super(...)` أو `this(...)` أول سطر في المُنشئ.' },
    sample: java`
class Box {
    Box(int a) {
    }

    Box() {
        int b = 1;
        this(b);
    }
}
`,
  },
  'cant.inherit.from.final': {
    title: 'This class cannot be extended',
    say: { en: 'The class is `final`, so nothing can extend it. `String` is an example.', ar: 'الصنف `final`، لذلك لا يمكن وراثته. ومثال ذلك `String`.' },
    sample: java`
class Name extends String {
}
`,
  },
  'int.number.too.large': {
    title: 'The number is too big for int',
    say: { en: '`int` stops at about 2.1 billion. Add `L` at the end and use `long`.', ar: 'أكبر قيمة في `int` حوالي 2.1 مليار. أضف `L` في النهاية واستخدم `long`.' },
    sample: java`
long big = 3000000000;
`,
  },
  'void.not.allowed.here': {
    title: 'This method returns nothing',
    say: { en: 'A `void` method gives no value, so you cannot print it or store it. Call it on its own line, or change it to return a value.', ar: 'الدالة `void` لا تعطي قيمة، فلا يمكنك طباعتها أو تخزينها. استدعها في سطر وحدها أو غيّرها لترجع قيمة.' },
    sample: java`
public class Main {
    static void go() {
    }

    public static void main(String[] args) {
        System.out.println("a" + go());
    }
}
`,
  },
  'intf.expected.here': {
    title: 'That is a class, not an interface',
    say: { en: 'Only interfaces may stand after `implements`. For a class, write `extends`.', ar: 'بعد `implements` تأتي الواجهات فقط. مع الصنف اكتب `extends`.' },
    sample: java`
class Base {
}

class Child implements Base {
}
`,
  },
  'no.intf.expected.here': {
    title: 'That is an interface, not a class',
    say: { en: 'A class uses `implements` for an interface. `extends` is for a superclass.', ar: 'يستخدم الصنف `implements` مع الواجهة. أما `extends` فللأب.' },
    sample: java`
interface Flying {
}

class Bird extends Flying {
}
`,
  },
  'generic.array.creation': {
    title: 'Arrays of a generic type are not allowed',
    say: { en: 'You cannot write `new` for an array of a generic type. Use an `ArrayList`, or create an `Object[]` and cast it.', ar: 'لا يمكنك استخدام `new` لإنشاء مصفوفة من نوع عام. استخدم `ArrayList` أو أنشئ `Object[]` ثم حوّلها.' },
    sample: java`
List<String>[] lists = new List<String>[3];
`,
  },
  'type.found.req': {
    title: 'Only object types fit between < >',
    say: { en: 'Primitive types cannot be type arguments. Use the wrapper class: `Integer` for `int`, `Double` for `double`.', ar: 'لا يمكن وضع الأنواع البدائية بين `< >`. استخدم الصنف المغلّف: `Integer` بدل `int` و`Double` بدل `double`.' },
    sample: java`
List<int> numbers = new ArrayList<>();
`,
  },
  'cant.ref.non.effectively.final.var': {
    title: 'This variable changes, so a lambda cannot use it',
    say: { en: 'A lambda or an inner class can use a local variable only if its value never changes. Copy the value into a new variable first.', ar: 'يستطيع تعبير lambda استخدام متغير محلي فقط إذا لم تتغير قيمته أبدًا. انسخ القيمة أولًا إلى متغير جديد: `int copy = n;`.' },
    sample: java`
int n = 1;
n++;
Runnable r = () -> System.out.println(n);
`,
  },
  'except.already.caught': {
    title: 'An earlier catch already handles this',
    say: { en: 'The `catch` for the superclass exception stands first and takes everything. Put the more specific exception before it.', ar: 'يوجد `catch` للاستثناء الأب في البداية ويلتقط كل شيء. ضع الاستثناء الأكثر تحديدًا قبله.' },
    sample: java`
try {
    int x = Integer.parseInt("a");
} catch (RuntimeException e) {
    System.out.println("1");
} catch (NumberFormatException e) {
    System.out.println("2");
}
`,
  },
  'try.without.catch.finally.or.resource.decls': {
    title: 'try stands alone',
    say: { en: 'A `try` block needs at least one `catch` or a `finally` after it.', ar: 'تحتاج كتلة `try` إلى `catch` واحدة على الأقل أو `finally` بعدها.' },
    sample: java`
try {
    System.out.println("a");
}
`,
  },
  'catch.without.try': {
    title: 'catch without try',
    say: { en: 'This `catch` does not follow a `try` block. Check the braces just before it.', ar: 'لا تأتي `catch` هذه بعد كتلة `try`. راجع الأقواس قبلها مباشرة.' },
    sample: java`
int a = 1;
catch (Exception e) {
}
`,
  },
  'override.meth.doesnt.throw': {
    title: 'The new version throws more than the old one',
    say: { en: 'An overriding method may not add checked exceptions. Catch the exception inside, or declare it in the superclass method as well.', ar: 'لا يجوز للدالة المعاد تعريفها أن تضيف استثناءات مفحوصة (checked). التقط الاستثناء بـ `catch` داخلها أو أضف `throws` في دالة الأب أيضًا.' },
    sample: java`
class Reader1 {
    void read() {
    }
}

class Reader2 extends Reader1 {
    void read() throws Exception {
    }
}
`,
  },
  'abstract.meth.cant.have.body': {
    title: 'An abstract method has no body',
    say: { en: 'Remove the block `{ }` and end the line with `;`, or remove the word `abstract`.', ar: 'احذف الجسم `{ }` وأنه السطر بالرمز `;`، أو احذف كلمة `abstract`.' },
    sample: java`
abstract class Shape {
    abstract double area() {
        return 0;
    }
}
`,
  },
  'ret.outside.meth': {
    title: 'return is outside a method',
    say: { en: 'This `return` is not inside a method. Look for an extra `}` above it.', ar: 'هذه `return` ليست داخل دالة. ابحث عن `}` زائد قبلها.' },
    sample: java`
class Box {
    {
        return;
    }
}
`,
  },
  'break.outside.switch.loop': {
    title: 'break is outside a loop',
    say: { en: '`break` works only inside a loop or a `switch`. An extra `}` above may have closed the loop.', ar: 'تعمل `break` داخل حلقة أو `switch` فقط. قد يكون `}` زائد قبلها أغلق الحلقة.' },
    sample: java`
int a = 1;
if (a > 0) {
    break;
}
`,
  },
  'illegal.char': {
    title: 'A character Java does not know',
    say: { en: 'Often these are curly quotes from a copied text, or Arabic signs such as `،` and `؛`. Type `"`, `,` or `;` again on the keyboard.', ar: 'غالبًا تكون علامات تنصيص منسوخة من نص، أو رموزًا عربية مثل `،` و`؛`. اكتب `"` أو `,` أو `;` من جديد.' },
    sample: java`
int a = 1؛
`,
  },
  'name.clash.same.erasure': {
    title: 'Java sees two methods with the same parameters',
    say: { en: 'At run time Java forgets the type between `< >`, so both methods look the same. Give one of them another name.', ar: 'أثناء التشغيل تنسى Java النوع المكتوب بين `< >`، فتبدو الدالتان متطابقتين. غيّر اسم إحداهما.' },
    sample: java`
import java.util.List;

class Tools {
    void show(List<String> a) {
    }

    void show(List<Integer> a) {
    }
}
`,
  },
}
