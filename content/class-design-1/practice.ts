import { java, type Bug, type Files, type Problem } from '../types.ts'

const demo = (code: string): Files => ({ 'Main.java': `public class Main {\n    public static void main(String[] args) {\n${code.replace(/^(?=.)/gm, '        ')}    }\n}\n` })

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'Rectangle',
    level: 'easy',
    prompt: 'Write the class `Rectangle` with two `double` fields, `width` and `height`.\n\nThe constructor takes both values in that order. `area()` returns width times height. `perimeter()` returns the distance around the rectangle.',
    starter: { 'Rectangle.java': java`
public class Rectangle {
    double width;
    double height;

    double area() {
        return 0;
    }
}
`, ...demo('// Create a Rectangle here and try it.\n') },
    solution: { 'Rectangle.java': java`
public class Rectangle {
    double width;
    double height;

    Rectangle(double w, double h) {
        width = w;
        height = h;
    }

    double area() {
        return width * height;
    }

    double perimeter() {
        return 2 * (width + height);
    }
}
` },
    tests: [
      { name: 'The constructor stores both values', code: java`
Rectangle r = new Rectangle(4, 2.5);
System.out.println(r.width + " " + r.height);
` },
      { name: 'Area and perimeter', code: java`
Rectangle r = new Rectangle(4, 2.5);
System.out.println(r.area());
System.out.println(r.perimeter());
` },
      { name: 'Two rectangles are independent', code: java`
Rectangle a = new Rectangle(1, 1);
Rectangle b = new Rectangle(10, 3);
a.width = 5;
System.out.println(a.area() + " " + b.area());
` },
    ],
    hints: [
      { en: 'A constructor has the same name as the class and no return type.', ar: 'المُنشئ له اسم الصنف نفسه `Rectangle` وليس له نوع إرجاع.' },
      { en: 'Give the parameters other names than the fields, for example `w` and `h`, and copy them into the fields.', ar: 'أعطِ المعاملات أسماء مختلفة عن الحقول، مثل `w` و`h`، ثم انسخها إلى الحقول.' },
      { en: 'The methods need no parameters, because the object already knows `width` and `height`.', ar: 'لا تحتاج الدوال إلى معاملات لأن الكائن يعرف `width` و`height`.' },
    ],
    note: { en: '`area` calculates its result each time. Storing the area in a field would give a wrong value after `width` changes.', ar: 'تحسب `area` النتيجة كل مرة. تخزين المساحة في حقل يعطي قيمة خاطئة بعد تغيير `width`.' },
  },
  {
    id: 'p2',
    title: 'Lamp with a button',
    level: 'easy',
    prompt: 'Write the class `Lamp`. A new lamp is off.\n\n`press()` switches it on when it is off, and off when it is on. `isOn()` returns the current state. `getPresses()` returns how many times the button was pressed.',
    starter: { 'Lamp.java': java`
public class Lamp {
    boolean on;

    void press() {
    }

    boolean isOn() {
        return on;
    }
}
`, ...demo('Lamp lamp = new Lamp();\nlamp.press();\nSystem.out.println(lamp.isOn());\n') },
    solution: { 'Lamp.java': java`
public class Lamp {
    boolean on;
    int presses;

    void press() {
        on = !on;
        presses++;
    }

    boolean isOn() {
        return on;
    }

    int getPresses() {
        return presses;
    }
}
` },
    tests: [
      { name: 'A new lamp is off', code: java`
Lamp lamp = new Lamp();
System.out.println(lamp.isOn() + " " + lamp.getPresses());
` },
      { name: 'Pressing switches the state', code: java`
Lamp lamp = new Lamp();
lamp.press();
System.out.println(lamp.isOn());
lamp.press();
System.out.println(lamp.isOn());
lamp.press();
System.out.println(lamp.isOn() + " " + lamp.getPresses());
` },
      { name: 'Lamps do not share presses', code: java`
Lamp a = new Lamp();
Lamp b = new Lamp();
a.press();
a.press();
b.press();
System.out.println(a.getPresses() + " " + b.getPresses());
` },
    ],
    hints: [
      { en: 'The lamp must remember two things, so it needs two fields.', ar: 'يجب أن يتذكر المصباح شيئين، لذلك يحتاج إلى حقلين.' },
      { en: '`!on` is the opposite of `on`.', ar: 'القيمة `!on` هي عكس `on`.' },
      { en: '`press()` does two jobs: `on = !on;` and add 1 to the counter.', ar: 'تقوم `press()` بعملين: `on = !on;` وإضافة 1 إلى العداد.' },
    ],
    note: { en: 'No constructor is needed. `boolean` fields start as `false` and `int` fields start as 0.', ar: 'لا حاجة إلى مُنشئ. تبدأ حقول `boolean` بالقيمة `false` وحقول `int` بالقيمة 0.' },
  },
  {
    id: 'p3',
    title: 'Book with two constructors',
    level: 'easy',
    prompt: 'Write the class `Book` with the fields `String title` and `int pages`.\n\n`new Book("Dune", 600)` stores both values. `new Book("Dune")` uses 100 pages. `describe()` returns text such as `Dune, 600 pages`.',
    starter: { 'Book.java': java`
public class Book {
    String title;
    int pages;
}
`, ...demo('// Create two books here, one with each constructor.\n') },
    solution: { 'Book.java': java`
public class Book {
    String title;
    int pages;

    Book(String t, int p) {
        title = t;
        pages = p;
    }

    Book(String t) {
        title = t;
        pages = 100;
    }

    String describe() {
        return title + ", " + pages + " pages";
    }
}
` },
    tests: [
      { name: 'Title and pages', code: java`
System.out.println(new Book("Dune", 600).describe());
` },
      { name: 'Title only', code: java`
System.out.println(new Book("Notes").describe());
` },
      { name: 'describe uses the current values', code: java`
Book b = new Book("Draft");
b.title = "Final";
b.pages = 250;
System.out.println(b.describe());
` },
    ],
    hints: [
      { en: 'You can write two constructors in one class when their parameter lists differ.', ar: 'يمكنك كتابة مُنشئين في صنف واحد إذا اختلفت المعاملات، مثل `Book(String)` و`Book(String, int)`.' },
      { en: 'The second constructor sets `pages` to 100 itself.', ar: 'المُنشئ الثاني يعيّن `pages` بالقيمة 100 بنفسه.' },
      { en: '`describe` must return the text, not print it. Check the comma and spaces.', ar: 'يجب أن ترجع `describe` النص لا أن تطبعه. وراجع الفاصلة والمسافات.' },
    ],
    note: { en: 'You can also write `int pages = 100;` at the field. Then the short constructor sets only the title.', ar: 'يمكنك أيضًا كتابة `int pages = 100;` عند الحقل، فيعيّن المُنشئ القصير العنوان فقط.' },
  },
  {
    id: 'p4',
    title: 'Money transfer',
    level: 'medium',
    prompt: 'Complete the class `Account`.\n\n`withdraw(amount)` returns `false` and changes nothing when the balance is too small or the amount is not positive. Otherwise it takes the money and returns `true`.\n\n`transfer(other, amount)` moves money from this account to `other`, with the same rules and the same return value.',
    starter: { 'Account.java': java`
public class Account {
    String owner;
    int balance;

    Account(String o, int b) {
        owner = o;
        balance = b;
    }

    boolean withdraw(int amount) {
        return false;
    }

    boolean transfer(Account other, int amount) {
        return false;
    }
}
`, ...demo('Account a = new Account("Sara", 100);\nAccount b = new Account("Omar", 20);\nSystem.out.println(a.transfer(b, 30));\nSystem.out.println(a.balance + " " + b.balance);\n') },
    solution: { 'Account.java': java`
public class Account {
    String owner;
    int balance;

    Account(String o, int b) {
        owner = o;
        balance = b;
    }

    boolean withdraw(int amount) {
        if (amount <= 0 || amount > balance) {
            return false;
        }
        balance -= amount;
        return true;
    }

    boolean transfer(Account other, int amount) {
        if (!withdraw(amount)) {
            return false;
        }
        other.balance += amount;
        return true;
    }
}
` },
    tests: [
      { name: 'Withdraw', code: java`
Account a = new Account("Sara", 100);
System.out.println(a.withdraw(40) + " " + a.balance);
System.out.println(a.withdraw(61) + " " + a.balance);
System.out.println(a.withdraw(60) + " " + a.balance);
` },
      { name: 'Zero and negative amounts', code: java`
Account a = new Account("Sara", 100);
System.out.println(a.withdraw(0) + " " + a.withdraw(-5));
System.out.println(a.balance);
` },
      { name: 'Transfer that works', code: java`
Account a = new Account("Sara", 100);
Account b = new Account("Omar", 20);
System.out.println(a.transfer(b, 30));
System.out.println(a.balance + " " + b.balance);
` },
      { name: 'Transfer that fails changes nothing', code: java`
Account a = new Account("Sara", 10);
Account b = new Account("Omar", 20);
System.out.println(a.transfer(b, 30) + " " + a.transfer(b, -4));
System.out.println(a.balance + " " + b.balance);
` },
    ],
    hints: [
      { en: 'Check the bad cases first and return `false` before you change anything.', ar: 'افحص الحالات الخاطئة أولًا وأرجع `false` قبل أن تغيّر أي شيء.' },
      { en: '`transfer` can call `withdraw` of the same object, so the rules are written once.', ar: 'تستطيع `transfer` استدعاء `withdraw` للكائن نفسه، فتُكتب القواعد مرة واحدة.' },
      { en: 'Inside the class, `balance` is mine and `other.balance` belongs to the other account.', ar: 'داخل الصنف `balance` هو رصيد هذا الكائن، و`other.balance` هو رصيد الحساب الآخر.' },
    ],
    note: { en: 'Add money to `other` only after `withdraw` succeeds. The other order could create money when the balance is too small.', ar: 'أضف المبلغ إلى `other` فقط بعد نجاح `withdraw`. الترتيب المعاكس قد يصنع مالًا عندما لا يكفي الرصيد.' },
  },
  {
    id: 'p5',
    title: 'Clock time',
    level: 'medium',
    prompt: 'Write the class `Time` for a 24-hour clock. The constructor takes hours and minutes.\n\n`addMinutes(n)` moves the time forward. After 23:59 comes 00:00. `n` can be larger than a day but is never negative.\n\n`text()` returns the time with two digits each, such as `08:05`.',
    starter: { 'Time.java': java`
public class Time {
    int hours;
    int minutes;

    Time(int h, int m) {
        hours = h;
        minutes = m;
    }

    void addMinutes(int n) {
    }

    String text() {
        return "";
    }
}
`, ...demo('Time t = new Time(23, 50);\nt.addMinutes(15);\nSystem.out.println(t.text());\n') },
    solution: { 'Time.java': java`
public class Time {
    int hours;
    int minutes;

    Time(int h, int m) {
        hours = h;
        minutes = m;
    }

    void addMinutes(int n) {
        int total = hours * 60 + minutes + n;
        hours = total / 60 % 24;
        minutes = total % 60;
    }

    String text() {
        return String.format("%02d:%02d", hours, minutes);
    }
}
` },
    tests: [
      { name: 'Two digits', code: java`
System.out.println(new Time(8, 5).text());
System.out.println(new Time(0, 0).text());
` },
      { name: 'Into the next hour', code: java`
Time t = new Time(9, 45);
t.addMinutes(30);
System.out.println(t.text());
` },
      { name: 'Past midnight', code: java`
Time t = new Time(23, 50);
t.addMinutes(15);
System.out.println(t.text());
` },
      { name: 'More than a day, and zero', code: java`
Time t = new Time(10, 0);
t.addMinutes(1500);
System.out.println(t.text());
t.addMinutes(0);
System.out.println(t.text());
` },
    ],
    hints: [
      { en: 'It is easier to work with one number: minutes since midnight.', ar: 'الأسهل أن تعمل مع عدد واحد: الدقائق منذ منتصف الليل، أي `hours * 60 + minutes`.' },
      { en: 'After adding, `total % 60` gives the minutes. What gives the hours?', ar: 'بعد الجمع تعطي `total % 60` الدقائق. فما الذي يعطي الساعات؟' },
      { en: 'Hours are `total / 60 % 24`. For the text use `String.format("%02d:%02d", ...)`.', ar: 'الساعات هي `total / 60 % 24`. وللنص استخدم `String.format("%02d:%02d", ...)`.' },
    ],
    note: { en: 'Change both fields only after `total` is calculated. If you change `minutes` first, the hours are calculated from the wrong value.', ar: 'غيّر الحقلين فقط بعد حساب `total`. إذا غيّرت `minutes` أولًا فستُحسب الساعات من قيمة خاطئة.' },
  },
  {
    id: 'p6',
    title: 'Student with marks',
    level: 'medium',
    prompt: 'Write the class `Student`. The constructor takes the name. A student can store at most 5 `int` marks in an array.\n\n`addMark(m)` stores the mark and returns `true`, or returns `false` when 5 marks are already stored.\n\n`average()` returns the average of the stored marks as a `double`, or `0.0` when there are none.',
    starter: { 'Student.java': java`
public class Student {
    String name;
    int[] marks = new int[5];
    int count;

    Student(String n) {
        name = n;
    }

    boolean addMark(int m) {
        return false;
    }

    double average() {
        return 0;
    }
}
`, ...demo('Student s = new Student("Lama");\ns.addMark(90);\ns.addMark(75);\nSystem.out.println(s.average());\n') },
    solution: { 'Student.java': java`
public class Student {
    String name;
    int[] marks = new int[5];
    int count;

    Student(String n) {
        name = n;
    }

    boolean addMark(int m) {
        if (count == marks.length) {
            return false;
        }
        marks[count] = m;
        count++;
        return true;
    }

    double average() {
        if (count == 0) {
            return 0;
        }
        int sum = 0;
        for (int i = 0; i < count; i++) {
            sum += marks[i];
        }
        return (double) sum / count;
    }
}
` },
    tests: [
      { name: 'Average of stored marks only', code: java`
Student s = new Student("Lama");
s.addMark(90);
s.addMark(75);
System.out.println(s.average());
` },
      { name: 'No marks yet', code: java`
System.out.println(new Student("Ali").average());
` },
      { name: 'The sixth mark is refused', code: java`
Student s = new Student("Noor");
for (int i = 1; i <= 6; i++) {
    System.out.print(s.addMark(i * 10) + " ");
}
System.out.println(s.average());
` },
      { name: 'A mark of 0 counts', code: java`
Student s = new Student("Zaid");
s.addMark(100);
s.addMark(0);
System.out.println(s.average());
` },
    ],
    hints: [
      { en: '`count` has two meanings: how many marks are stored, and where the next one goes.', ar: 'للحقل `count` معنيان: عدد العلامات المخزنة ومكان العلامة التالية.' },
      { en: 'In `average`, loop to `count` and not to `marks.length`. The rest of the array holds zeros.', ar: 'في `average` اجعل الحلقة حتى `count` وليس `marks.length`. بقية المصفوفة أصفار.' },
      { en: 'Handle `count == 0` before you divide, and cast to `double`.', ar: 'عالج حالة `count == 0` قبل القسمة، واستخدم التحويل إلى `double`.' },
    ],
    note: { en: 'An array with a counter is how `ArrayList` works inside. You will use the ready version later in the course.', ar: 'مصفوفة مع عداد هي الطريقة التي تعمل بها `ArrayList` من الداخل. وستستخدم النسخة الجاهزة لاحقًا في المقرر.' },
  },
  {
    id: 'p7',
    title: 'Shopping cart',
    level: 'exam',
    prompt: '`Item` is given. Complete `Cart`, which can hold up to 10 items.\n\n`add(item)` returns `false` when the cart is full or the item is `null`. `total()` returns price times quantity, added over all items. `mostExpensive()` returns the item with the highest price for one piece, or `null` when the cart is empty. If two prices are equal, return the one added first.',
    starter: {
      'Cart.java': java`
public class Cart {

    boolean add(Item item) {
        return false;
    }

    double total() {
        return 0;
    }

    Item mostExpensive() {
        return null;
    }
}
`,
      'Item.java': java`
public class Item {
    String name;
    double price;
    int quantity;

    Item(String n, double p, int q) {
        name = n;
        price = p;
        quantity = q;
    }
}
`,
      ...demo('Cart cart = new Cart();\ncart.add(new Item("pen", 2.5, 4));\nSystem.out.println(cart.total());\n'),
    },
    solution: { 'Cart.java': java`
public class Cart {
    Item[] items = new Item[10];
    int count;

    boolean add(Item item) {
        if (item == null || count == items.length) {
            return false;
        }
        items[count++] = item;
        return true;
    }

    double total() {
        double sum = 0;
        for (int i = 0; i < count; i++) {
            sum += items[i].price * items[i].quantity;
        }
        return sum;
    }

    Item mostExpensive() {
        Item best = null;
        for (int i = 0; i < count; i++) {
            if (best == null || items[i].price > best.price) {
                best = items[i];
            }
        }
        return best;
    }
}
` },
    tests: [
      { name: 'Total uses the quantity', code: java`
Cart cart = new Cart();
cart.add(new Item("pen", 2.5, 4));
cart.add(new Item("book", 30, 2));
System.out.println(cart.total());
` },
      { name: 'Most expensive for one piece', code: java`
Cart cart = new Cart();
cart.add(new Item("cable", 20, 9));
cart.add(new Item("mouse", 75, 1));
cart.add(new Item("lamp", 75, 3));
System.out.println(cart.mostExpensive().name);
` },
      { name: 'Empty cart', code: java`
Cart cart = new Cart();
System.out.println(cart.total() + " " + cart.mostExpensive());
` },
      { name: 'Null item and full cart', code: java`
Cart cart = new Cart();
System.out.println(cart.add(null));
for (int i = 0; i < 10; i++) {
    cart.add(new Item("x", 1, 1));
}
System.out.println(cart.add(new Item("y", 1, 1)));
System.out.println(cart.total());
` },
    ],
    hints: [
      { en: 'The cart needs fields: an `Item[]` with 10 places and a counter.', ar: 'تحتاج السلة إلى حقول: مصفوفة `Item[]` فيها 10 أماكن وعداد.' },
      { en: 'Loop only over the filled places, from 0 to the counter. The others are `null`.', ar: 'مر فقط على الأماكن المملوءة، من 0 إلى العداد. الأماكن الأخرى `null`.' },
      { en: 'Start `best` with `null`. Replace it when it is `null` or when the new price is higher (`>`).', ar: 'ابدأ `best` بالقيمة `null`. استبدلها إذا كانت `null` أو إذا كان السعر الجديد أعلى باستخدام `>`.' },
    ],
    note: { en: '`items[count++] = item` stores at the old `count` and then adds 1. Writing it as two lines is just as good.', ar: 'تخزّن `items[count++] = item` في مكان `count` القديم ثم تضيف 1. وكتابتها في سطرين صحيحة أيضًا.' },
  },
  {
    id: 'p8',
    title: 'Fraction',
    level: 'exam',
    prompt: 'Write the class `Fraction`. The constructor takes the top and the bottom number, both `int`. The bottom number is never 0, and both are positive. Always keep the fraction in its simplest form.\n\n`plus(other)` and `times(other)` return a new `Fraction` and do not change either object. `text()` returns `3/4`, or only the top number when the bottom is 1.',
    starter: { 'Fraction.java': java`
public class Fraction {
    int top;
    int bottom;

    Fraction(int t, int b) {
        top = t;
        bottom = b;
    }

    String text() {
        return top + "/" + bottom;
    }
}
`, ...demo('Fraction half = new Fraction(2, 4);\nSystem.out.println(half.text());\n') },
    solution: { 'Fraction.java': java`
public class Fraction {
    int top;
    int bottom;

    Fraction(int t, int b) {
        int divisor = commonDivisor(t, b);
        top = t / divisor;
        bottom = b / divisor;
    }

    int commonDivisor(int a, int b) {
        while (b != 0) {
            int rest = a % b;
            a = b;
            b = rest;
        }
        return a;
    }

    Fraction plus(Fraction other) {
        int t = top * other.bottom + other.top * bottom;
        return new Fraction(t, bottom * other.bottom);
    }

    Fraction times(Fraction other) {
        return new Fraction(top * other.top, bottom * other.bottom);
    }

    String text() {
        return bottom == 1 ? "" + top : top + "/" + bottom;
    }
}
` },
    tests: [
      { name: 'Simplest form', code: java`
System.out.println(new Fraction(2, 4).text());
System.out.println(new Fraction(18, 12).text());
System.out.println(new Fraction(3, 7).text());
` },
      { name: 'Whole numbers', code: java`
System.out.println(new Fraction(8, 4).text());
` },
      { name: 'Plus', code: java`
Fraction a = new Fraction(1, 6);
Fraction b = new Fraction(1, 3);
System.out.println(a.plus(b).text());
System.out.println(b.plus(new Fraction(2, 3)).text());
` },
      { name: 'Times, and nothing changes', code: java`
Fraction a = new Fraction(2, 3);
Fraction b = new Fraction(3, 8);
System.out.println(a.times(b).text());
System.out.println(a.text() + " " + b.text());
` },
    ],
    hints: [
      { en: 'Simplify in the constructor. Then every fraction, also a new result, is always simple.', ar: 'بسّط داخل المُنشئ. عندها يكون كل `Fraction` مبسطًا دائمًا، حتى النتائج الجديدة.' },
      { en: 'Divide both numbers by their greatest common divisor. A loop from the smaller number down to 1 finds it.', ar: 'اقسم العددين على القاسم المشترك الأكبر. يمكن إيجاده بحلقة تنزل من العدد الأصغر إلى 1 مع `%`.' },
      { en: 'Sum: `top * other.bottom + other.top * bottom` over `bottom * other.bottom`. Return `new Fraction(...)`.', ar: 'المجموع: `top * other.bottom + other.top * bottom` على `bottom * other.bottom`. وأرجع `new Fraction(...)`.' },
    ],
    note: { en: 'Objects that never change after creation are safe to share. `String` works in the same way.', ar: 'الكائنات التي لا تتغير بعد إنشائها آمنة عند المشاركة. وهكذا يعمل `String` أيضًا.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'A constructor that is not one',
    level: 'easy',
    task: 'The program should create a phone and print its model.',
    files: {
      'Phone.java': java`
public class Phone {
    String model;

    void Phone(String m) {
        model = m;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        Phone p = new Phone("Nova");
        System.out.println(p.model);
    }
}
`,
    },
    line: 'void Phone(String m) {',
    fix: 'Phone(String m) {',
    result: 'does not compile',
    why: { en: 'The compiler complains in `Main`, but the cause is in `Phone`. With `void` it is a normal method, so only the default constructor exists.', ar: 'يشتكي المترجم في `Main` لكن السبب في `Phone`. مع `void` تصبح دالة عادية، فلا يوجد إلا المُنشئ الافتراضي.' },
  },
  {
    id: 'b2',
    title: 'The stock is always zero',
    level: 'medium',
    task: 'The product should start with the given stock.',
    files: {
      'Product.java': java`
public class Product {
    String name;
    int stock;

    Product(String n, int start) {
        name = n;
        int stock = start;
    }

    void sell() {
        stock--;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        Product p = new Product("pen", 10);
        p.sell();
        System.out.println(p.name + " " + p.stock);
    }
}
`,
    },
    line: 'int stock = start;',
    fix: 'stock = start;',
    result: 'wrong output',
    why: { en: 'Writing the type again creates a local variable that ends with the constructor. The field keeps its default 0.', ar: 'كتابة النوع مرة أخرى تنشئ متغيرًا محليًا ينتهي مع المُنشئ. ويبقى الحقل `stock` بقيمته الابتدائية 0.' },
  },
  {
    id: 'b3',
    title: 'The first seat is missing',
    level: 'medium',
    task: 'Every seat should be created and numbered from 1.',
    files: {
      'Main.java': java`
class Seat {
    int number;

    Seat(int n) {
        number = n;
    }
}

public class Main {
    public static void main(String[] args) {
        Seat[] row = new Seat[3];
        for (int i = 1; i < row.length; i++) {
            row[i] = new Seat(i + 1);
        }
        for (Seat s : row) {
            System.out.println("Seat " + s.number);
        }
    }
}
`,
    },
    line: 'for (int i = 1; i < row.length; i++) {',
    fix: 'for (int i = 0; i < row.length; i++) {',
    result: 'crashes',
    why: { en: 'The loop skips index 0, so `row[0]` stays `null`. The crash happens later, when the printing loop reads `s.number`.', ar: 'تتخطى الحلقة الموقع 0، لذلك تبقى `row[0]` بقيمة `null`. ويحدث التوقف لاحقًا عندما تقرأ حلقة الطباعة `s.number`.' },
  },
  {
    id: 'b4',
    title: 'Two players, one score',
    level: 'exam',
    task: 'The rematch should start with new players and leave the old scores alone.',
    files: {
      'Main.java': java`
class Player {
    String name;
    int score;

    Player(String n) {
        name = n;
    }

    Player copy() {
        Player fresh = this;
        fresh.score = 0;
        return fresh;
    }
}

public class Main {
    public static void main(String[] args) {
        Player a = new Player("Huda");
        a.score = 7;
        Player again = a.copy();
        again.score += 2;
        System.out.println(a.score + " " + again.score);
    }
}
`,
    },
    line: 'Player fresh = this;',
    fix: 'Player fresh = new Player(name);',
    result: 'wrong output',
    why: { en: '`this` is the current object. `fresh` becomes a second name for it, so resetting `fresh.score` also resets the old player. Only `new` creates another object.', ar: 'تعني `this` الكائن الحالي. فيصبح `fresh` اسمًا ثانيًا له، وتصفير `fresh.score` يصفّر اللاعب القديم أيضًا. وحدها `new` تنشئ كائنًا آخر.' },
  },
]
