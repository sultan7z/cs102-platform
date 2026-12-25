import { allPrivate, demo, java, type Bug, type Problem, type Test } from '../types.ts'

const extendsTest = (type: string, parent: string): Test => ({
  name: `${type} extends ${parent}`,
  code: `System.out.println(${type}.class.getSuperclass().getSimpleName());\n`,
})

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'A student is a person',
    level: 'easy',
    prompt: '`Person` is given. Write the class `Student`, which extends `Person` and adds one private field, `school`.\n\nThe constructor is `Student(String name, String school)`. `getSchool()` returns the school. `card()` returns text such as `Sara, KFUPM`. Do not change `Person`.',
    starter: {
      'Student.java': java`
public class Student {
}
`,
      'Person.java': java`
public class Person {
    private String name;

    public Person(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }
}
`,
      ...demo('System.out.println("Create a Student here.");\n'),
    },
    solution: { 'Student.java': java`
public class Student extends Person {
    private String school;

    public Student(String name, String school) {
        super(name);
        this.school = school;
    }

    public String getSchool() {
        return school;
    }

    public String card() {
        return getName() + ", " + school;
    }
}
` },
    tests: [
      extendsTest('Student', 'Person'),
      { name: 'Inherited and own getter', code: java`
Student s = new Student("Sara", "KFUPM");
System.out.println(s.getName());
System.out.println(s.getSchool());
` },
      { name: 'card', code: java`
System.out.println(new Student("Omar", "KSU").card());
` },
      { name: 'Student has only its own field', code: java`
System.out.println(Student.class.getDeclaredFields().length);
` },
    ],
    hints: [
      { en: 'Write `extends Person` after the class name. The name is already stored there, so do not add a `name` field.', ar: 'اكتب `extends Person` بعد اسم الصنف. الاسم مخزن هناك، فلا تضف حقل `name`.' },
      { en: 'The first line of the constructor hands the name to `Person`: `super(name);`.', ar: 'السطر الأول في المُنشئ يسلّم الاسم إلى `Person`: اكتب `super(name);`.' },
      { en: '`name` is private in `Person`. In `card`, use `getName()`.', ar: 'الحقل `name` خاص في `Person`. استخدم `getName()` داخل `card`.' },
    ],
    note: { en: 'The name exists once, in `Person`. A second `name` field in `Student` would compile, but the two could show different values.', ar: 'الاسم موجود مرة واحدة في `Person`. إضافة حقل `name` ثانٍ في `Student` تُترجم، لكن قد يظهر الحقلان بقيمتين مختلفتين.' },
  },
  {
    id: 'p2',
    title: 'Product on sale',
    level: 'easy',
    prompt: '`Product` is given. Write `SaleProduct`, which extends it.\n\nThe constructor is `SaleProduct(String name, double price, int percent)`. Override `getPrice()` so that it returns the normal price minus that percentage. 25 percent off 80.0 gives 60.0. Do not change `Product`.',
    starter: {
      'SaleProduct.java': java`
public class SaleProduct {
}
`,
      'Product.java': java`
public class Product {
    private String name;
    private double price;

    public Product(String name, double price) {
        this.name = name;
        this.price = price;
    }

    public double getPrice() {
        return price;
    }

    public String label() {
        return name + " " + getPrice();
    }
}
`,
      ...demo('Product p = new Product("cup", 20);\nSystem.out.println(p.label());\n'),
    },
    solution: { 'SaleProduct.java': java`
public class SaleProduct extends Product {
    private int percent;

    public SaleProduct(String name, double price, int percent) {
        super(name, price);
        this.percent = percent;
    }

    @Override
    public double getPrice() {
        return super.getPrice() * (100 - percent) / 100;
    }
}
` },
    tests: [
      extendsTest('SaleProduct', 'Product'),
      { name: 'Reduced price', code: java`
System.out.println(new SaleProduct("bag", 80, 25).getPrice());
System.out.println(new SaleProduct("pen", 10, 0).getPrice());
` },
      { name: 'The inherited label shows the reduced price', code: java`
System.out.println(new SaleProduct("bag", 80, 25).label());
` },
      { name: 'Normal products stay the same', code: java`
System.out.println(new Product("cup", 20).label());
` },
    ],
    hints: [
      { en: '`super(name, price);` stores both values. Only `percent` is new.', ar: 'تخزن `super(name, price);` القيمتين. الجديد هو `percent` فقط.' },
      { en: 'Inside `getPrice`, get the normal price with `super.getPrice()`.', ar: 'داخل `getPrice` خذ السعر العادي من `super.getPrice()`.' },
      { en: 'Multiply by `(100 - percent)` and divide by 100. The price is a `double`, so nothing is cut off.', ar: 'اضرب في `(100 - percent)` ثم اقسم على 100. السعر من نوع `double` فلا يضيع الكسر.' },
    ],
    note: { en: 'You did not touch `label`, but it shows the new price. It calls `getPrice()`, and Java picks the version of the real object.', ar: 'لم تغيّر `label` لكنها تعرض السعر الجديد. فهي تستدعي `getPrice()` وتختار Java نسخة الكائن الحقيقي.' },
  },
  {
    id: 'p3',
    title: 'Text on top of text',
    level: 'easy',
    prompt: '`Vehicle` is given and prints as `Volvo 2020`. Complete `Truck`, which already extends it.\n\nThe constructor is `Truck(String brand, int year, double tons)`. Printing a truck shows `Volvo 2020, 7.5 tons`. If the text of `Vehicle` changes one day, the text of `Truck` must change with it.',
    starter: {
      'Truck.java': java`
public class Truck extends Vehicle {
    public Truck(String brand, int year, double tons) {
        super(brand, year);
    }
}
`,
      'Vehicle.java': java`
public class Vehicle {
    private String brand;
    private int year;

    public Vehicle(String brand, int year) {
        this.brand = brand;
        this.year = year;
    }

    @Override
    public String toString() {
        return brand + " " + year;
    }
}
`,
      ...demo('System.out.println(new Vehicle("Volvo", 2020));\nSystem.out.println(new Truck("Volvo", 2020, 7.5));\n'),
    },
    solution: { 'Truck.java': java`
public class Truck extends Vehicle {
    private double tons;

    public Truck(String brand, int year, double tons) {
        super(brand, year);
        this.tons = tons;
    }

    @Override
    public String toString() {
        return super.toString() + ", " + tons + " tons";
    }
}
` },
    tests: [
      { name: 'Printing a truck', code: java`
System.out.println(new Truck("Volvo", 2020, 7.5));
` },
      { name: 'Two trucks', code: java`
Truck a = new Truck("MAN", 2015, 12);
Truck b = new Truck("Isuzu", 2023, 3.5);
System.out.println(a + " | " + b);
` },
      { name: 'Vehicle still prints as before', code: java`
System.out.println(new Vehicle("Kia", 2019));
` },
      allPrivate('Truck'),
    ],
    hints: [
      { en: 'The truck must remember its tons, so it needs a private field.', ar: 'يجب أن تتذكر الشاحنة الحمولة، لذلك تحتاج إلى حقل خاص `tons`.' },
      { en: 'Override `public String toString()` in `Truck`.', ar: 'أعد تعريف `public String toString()` في `Truck`.' },
      { en: 'Start with `super.toString()` and add `", " + tons + " tons"`.', ar: 'ابدأ بالنص `super.toString()` ثم أضف `", " + tons + " tons"`.' },
    ],
    note: { en: 'Without `super.`, `toString()` would call itself forever. With it, brand and year are written in only one place.', ar: 'بدون `super.` تستدعي `toString()` نفسها بلا نهاية. ومعها تُكتب الماركة والسنة في مكان واحد فقط.' },
  },
  {
    id: 'p4',
    title: 'A counter with a limit',
    level: 'medium',
    prompt: '`Counter` is given. Write `LimitedCounter`, which extends it. The constructor takes the largest allowed count.\n\n`increment()` counts as before until the limit is reached. After that, it changes nothing. `getRefused()` returns how many calls were refused.\n\n`reset()` sets both the count and the refused calls back to 0. Do not change `Counter`.',
    starter: {
      'LimitedCounter.java': java`
public class LimitedCounter {
}
`,
      'Counter.java': java`
public class Counter {
    private int count;

    public void increment() {
        count++;
    }

    public void reset() {
        count = 0;
    }

    public int getCount() {
        return count;
    }
}
`,
      ...demo('Counter c = new Counter();\nc.increment();\nSystem.out.println(c.getCount());\n'),
    },
    solution: { 'LimitedCounter.java': java`
public class LimitedCounter extends Counter {
    private int limit;
    private int refused;

    public LimitedCounter(int limit) {
        this.limit = limit;
    }

    @Override
    public void increment() {
        if (getCount() < limit) {
            super.increment();
        } else {
            refused++;
        }
    }

    @Override
    public void reset() {
        super.reset();
        refused = 0;
    }

    public int getRefused() {
        return refused;
    }
}
` },
    tests: [
      extendsTest('LimitedCounter', 'Counter'),
      { name: 'Below the limit', code: java`
LimitedCounter c = new LimitedCounter(3);
c.increment();
c.increment();
System.out.println(c.getCount() + " " + c.getRefused());
` },
      { name: 'Past the limit', code: java`
LimitedCounter c = new LimitedCounter(3);
for (int i = 0; i < 8; i++) {
    c.increment();
}
System.out.println(c.getCount() + " " + c.getRefused());
` },
      { name: 'Reset, then count again', code: java`
LimitedCounter c = new LimitedCounter(1);
c.increment();
c.increment();
c.reset();
System.out.println(c.getCount() + " " + c.getRefused());
c.increment();
System.out.println(c.getCount() + " " + c.getRefused());
` },
      { name: 'Limit 0', code: java`
LimitedCounter c = new LimitedCounter(0);
c.increment();
System.out.println(c.getCount() + " " + c.getRefused());
` },
    ],
    hints: [
      { en: '`count` is private in `Counter`. Read it with `getCount()` and change it only with `super.increment()`.', ar: 'الحقل `count` خاص في `Counter`. اقرأه باستخدام `getCount()` وغيّره فقط عبر `super.increment()`.' },
      { en: 'You need two new fields: the limit and the number of refused calls.', ar: 'تحتاج إلى حقلين جديدين: الحد `limit` وعدد المرات المرفوضة `refused`.' },
      { en: '`reset()` has two jobs: `super.reset();` and `refused = 0;`.', ar: 'للدالة `reset()` عملان: `super.reset();` و`refused = 0;`.' },
    ],
    note: { en: 'No `super(...)` line is needed, because `Counter` has a constructor without parameters and Java adds the call.', ar: 'لا حاجة إلى سطر `super(...)` لأن `Counter` يملك مُنشئًا بلا معاملات، فتضيف Java الاستدعاء.' },
  },
  {
    id: 'p5',
    title: 'Three levels of staff',
    level: 'medium',
    prompt: '`Person` is given. Write `Employee`, which extends `Person`, and `Manager`, which extends `Employee`.\n\n`Employee(String name, double salary)` describes itself as `Hana earns 9000.0`. `Manager(String name, double salary, int team)` describes itself as `Hana earns 9000.0 and leads 4`.\n\n`raise(int percent)` in `Employee` increases the salary. A manager gets 5 percent more than the given number. Raising 9000.0 by 10 gives an employee 9900.0 and a manager 10350.0.',
    starter: {
      'Employee.java': java`
public class Employee {
}
`,
      'Manager.java': java`
public class Manager {
}
`,
      'Person.java': java`
public class Person {
    private String name;

    public Person(String name) {
        this.name = name;
    }

    public String describe() {
        return name;
    }
}
`,
      ...demo('System.out.println(new Person("Hana").describe());\n'),
    },
    solution: {
      'Employee.java': java`
public class Employee extends Person {
    private double salary;

    public Employee(String name, double salary) {
        super(name);
        this.salary = salary;
    }

    public void raise(int percent) {
        salary += salary * percent / 100;
    }

    @Override
    public String describe() {
        return super.describe() + " earns " + salary;
    }
}
`,
      'Manager.java': java`
public class Manager extends Employee {
    private int team;

    public Manager(String name, double salary, int team) {
        super(name, salary);
        this.team = team;
    }

    @Override
    public void raise(int percent) {
        super.raise(percent + 5);
    }

    @Override
    public String describe() {
        return super.describe() + " and leads " + team;
    }
}
`,
    },
    tests: [
      { name: 'The chain of classes', code: java`
System.out.println(Employee.class.getSuperclass().getSimpleName());
System.out.println(Manager.class.getSuperclass().getSimpleName());
` },
      { name: 'Employee', code: java`
Employee e = new Employee("Hana", 9000);
System.out.println(e.describe());
e.raise(10);
System.out.println(e.describe());
` },
      { name: 'Manager', code: java`
Manager m = new Manager("Hana", 9000, 4);
System.out.println(m.describe());
m.raise(10);
System.out.println(m.describe());
` },
      { name: 'A raise of 0', code: java`
Employee e = new Employee("Ali", 5000);
Manager m = new Manager("Noor", 8000, 2);
e.raise(0);
m.raise(0);
System.out.println(e.describe());
System.out.println(m.describe());
` },
    ],
    hints: [
      { en: 'Finish and run `Employee` first. `Manager` builds on it in the same way.', ar: 'أكمل `Employee` وشغّله أولًا. ثم يُبنى `Manager` عليه بالطريقة نفسها.' },
      { en: 'Each `describe` starts with `super.describe()` and adds its own part.', ar: 'تبدأ كل `describe` بالنص `super.describe()` ثم تضيف جزءها.' },
      { en: '`Manager` cannot reach `salary`. Its `raise` can call `super.raise(percent + 5)`.', ar: 'لا يستطيع `Manager` الوصول إلى `salary`. لكن `raise` فيه تستطيع استدعاء `super.raise(percent + 5)`.' },
    ],
    note: { en: '`super` goes only one level up. `super.super.describe()` does not exist, and you do not need it here.', ar: 'تصعد `super` مستوى واحدًا فقط. ولا توجد `super.super.describe()` ولا تحتاج إليها هنا.' },
  },
  {
    id: 'p6',
    title: 'Savings account',
    level: 'medium',
    prompt: '`Account` is given. Write `SavingsAccount`, which extends it. The constructor is `SavingsAccount(String owner, double balance, double rate)`. The rate is a percentage.\n\n`addInterest()` adds that percentage of the balance to the account. Only 3 successful withdrawals are allowed. `withdraw(amount)` returns `false` for every one after that. A withdrawal that fails for another reason does not count.\n\n`addInterest()` also allows 3 new withdrawals. Do not change `Account`.',
    starter: {
      'SavingsAccount.java': java`
public class SavingsAccount {
}
`,
      'Account.java': java`
public class Account {
    private String owner;
    private double balance;

    public Account(String owner, double balance) {
        this.owner = owner;
        this.balance = balance;
    }

    public double getBalance() {
        return balance;
    }

    public void deposit(double amount) {
        if (amount > 0) {
            balance += amount;
        }
    }

    public boolean withdraw(double amount) {
        if (amount <= 0 || amount > balance) {
            return false;
        }
        balance -= amount;
        return true;
    }
}
`,
      ...demo('Account a = new Account("Sara", 100);\nSystem.out.println(a.withdraw(30) + " " + a.getBalance());\n'),
    },
    solution: { 'SavingsAccount.java': java`
public class SavingsAccount extends Account {
    private static final int MAX_WITHDRAWALS = 3;

    private double rate;
    private int withdrawals;

    public SavingsAccount(String owner, double balance,
            double rate) {
        super(owner, balance);
        this.rate = rate;
    }

    public void addInterest() {
        deposit(getBalance() * rate / 100);
        withdrawals = 0;
    }

    @Override
    public boolean withdraw(double amount) {
        if (withdrawals == MAX_WITHDRAWALS) {
            return false;
        }
        if (!super.withdraw(amount)) {
            return false;
        }
        withdrawals++;
        return true;
    }
}
` },
    tests: [
      extendsTest('SavingsAccount', 'Account'),
      { name: 'Interest', code: java`
SavingsAccount s = new SavingsAccount("Sara", 1000, 2.5);
s.addInterest();
System.out.println(s.getBalance());
` },
      { name: 'The fourth withdrawal is refused', code: java`
SavingsAccount s = new SavingsAccount("Sara", 100, 1);
for (int i = 0; i < 4; i++) {
    System.out.print(s.withdraw(10) + " ");
}
System.out.println(s.getBalance());
` },
      { name: 'Failed withdrawals do not count', code: java`
SavingsAccount s = new SavingsAccount("Sara", 100, 1);
System.out.println(s.withdraw(500) + " " + s.withdraw(-1));
System.out.println(s.withdraw(10) + " " + s.withdraw(10));
System.out.println(s.withdraw(10) + " " + s.withdraw(10));
System.out.println(s.getBalance());
` },
      { name: 'Interest allows new withdrawals', code: java`
SavingsAccount s = new SavingsAccount("Sara", 300, 10);
s.withdraw(50);
s.withdraw(25);
s.withdraw(25);
System.out.println(s.withdraw(1));
s.addInterest();
System.out.println(s.withdraw(20) + " " + s.getBalance());
` },
    ],
    hints: [
      { en: 'The money stays in `Account`. Your class stores only the rate and the number of withdrawals.', ar: 'يبقى المال في `Account`. ويخزن صنفك النسبة `rate` وعدد عمليات السحب فقط.' },
      { en: '`addInterest` can use the inherited `deposit` with `getBalance() * rate / 100`.', ar: 'تستطيع `addInterest` استخدام `deposit` الموروثة مع `getBalance() * rate / 100`.' },
      { en: 'Count only when `super.withdraw(amount)` returned `true`.', ar: 'زد العداد فقط عندما ترجع `super.withdraw(amount)` القيمة `true`.' },
    ],
    note: { en: 'The rules for the amount are not repeated here. `super.withdraw` checks them, and its result tells you what happened.', ar: 'لم نكرر قواعد المبلغ هنا. تفحصها `super.withdraw` ونتيجتها تخبرك بما حدث.' },
  },
  {
    id: 'p7',
    title: 'Library items',
    level: 'exam',
    prompt: 'Write three classes. `LibraryItem(String title)` gives each new item the next number: 1, 2, 3 and so on. It has `getTitle()`, `getNumber()`, `double lateFee(int days)`, which returns 1.0 for each day, and a `toString` such as `#1 Dune`.\n\n`Book(String title, int pages)` extends it. The late fee of a book is never more than 20.0, and it prints as `#1 Dune, 600 pages`.\n\n`Magazine(String title, int issue)` extends it. Its late fee is half the normal one, and it prints as `#2 Majid, issue 12`.\n\nBooks and magazines share the numbers. All fields must be private. A late fee for 0 or fewer days is 0.0.',
    starter: {
      'LibraryItem.java': java`
public class LibraryItem {
}
`,
      'Book.java': java`
public class Book {
}
`,
      'Magazine.java': java`
public class Magazine {
}
`,
      ...demo('System.out.println("Try your library here.");\n'),
    },
    solution: {
      'LibraryItem.java': java`
public class LibraryItem {
    private static int items = 0;

    private int number;
    private String title;

    public LibraryItem(String title) {
        items++;
        this.number = items;
        this.title = title;
    }

    public int getNumber() {
        return number;
    }

    public String getTitle() {
        return title;
    }

    public double lateFee(int days) {
        return Math.max(0, days) * 1.0;
    }

    @Override
    public String toString() {
        return "#" + number + " " + title;
    }
}
`,
      'Book.java': java`
public class Book extends LibraryItem {
    private int pages;

    public Book(String title, int pages) {
        super(title);
        this.pages = pages;
    }

    @Override
    public double lateFee(int days) {
        return Math.min(20, super.lateFee(days));
    }

    @Override
    public String toString() {
        return super.toString() + ", " + pages + " pages";
    }
}
`,
      'Magazine.java': java`
public class Magazine extends LibraryItem {
    private int issue;

    public Magazine(String title, int issue) {
        super(title);
        this.issue = issue;
    }

    @Override
    public double lateFee(int days) {
        return super.lateFee(days) / 2;
    }

    @Override
    public String toString() {
        return super.toString() + ", issue " + issue;
    }
}
`,
    },
    tests: [
      { name: 'Shared numbers', code: java`
Book b = new Book("Dune", 600);
Magazine m = new Magazine("Majid", 12);
LibraryItem i = new LibraryItem("Map");
System.out.println(b);
System.out.println(m);
System.out.println(i);
System.out.println(b.getNumber() + " " + m.getTitle());
` },
      { name: 'Late fees', code: java`
System.out.println(new LibraryItem("Map").lateFee(30));
Book b = new Book("Dune", 600);
System.out.println(b.lateFee(7) + " " + b.lateFee(45));
System.out.println(new Magazine("Majid", 12).lateFee(5));
` },
      { name: 'No days', code: java`
System.out.println(new LibraryItem("Map").lateFee(-3));
System.out.println(new Book("Dune", 600).lateFee(0));
System.out.println(new Magazine("Majid", 12).lateFee(-1));
` },
      { name: 'Every field is private', code: java`
Class<?>[] all = {LibraryItem.class, Book.class, Magazine.class};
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
      { en: 'Write and test `LibraryItem` alone first. The shared number comes from a `private static int`.', ar: 'اكتب `LibraryItem` واختبره وحده أولًا. الرقم المشترك يأتي من `private static int`.' },
      { en: 'Both subclasses start with `super(title);`, so they get a number without extra code.', ar: 'يبدأ الصنفان الابنان بالسطر `super(title);`، فيحصلان على رقم بدون كود إضافي.' },
      { en: 'Use `super.lateFee(days)` in both. A book takes `Math.min(20, ...)`, a magazine divides by 2.', ar: 'استخدم `super.lateFee(days)` في الاثنين. الكتاب يستخدم `Math.min(20, ...)` والمجلة تقسم على 2.' },
    ],
    note: { en: 'The rule for 0 or fewer days is written once, in `LibraryItem`. Both subclasses get it through `super.lateFee`.', ar: 'كُتبت قاعدة الأيام 0 أو أقل مرة واحدة في `LibraryItem`، ويحصل عليها الصنفان عبر `super.lateFee`.' },
  },
  {
    id: 'p8',
    title: 'Quiz questions',
    level: 'exam',
    prompt: '`Question` is given. Write two classes that extend it.\n\n`NumberQuestion(String text, double answer, double tolerance)` accepts a response when its difference from the answer is at most the tolerance. The response is always a valid number, maybe with spaces around it.\n\n`ChoiceQuestion(String text, String[] options, int correct)` has options numbered from 1. `correct` is the number of the right one, and the response is such a number as text. Its `display()` returns the question and then each option on its own line, such as `1) int`. There is no line break at the end.\n\nDo not change `Question`. Later changes to the array outside must not change the question.',
    starter: {
      'NumberQuestion.java': java`
public class NumberQuestion {
}
`,
      'ChoiceQuestion.java': java`
public class ChoiceQuestion {
}
`,
      'Question.java': java`
public class Question {
    private String text;
    private String answer;

    public Question(String text, String answer) {
        this.text = text;
        this.answer = answer;
    }

    public boolean isCorrect(String response) {
        return response.trim().equalsIgnoreCase(answer);
    }

    public String display() {
        return text;
    }
}
`,
      ...demo('Question q = new Question("Capital of Oman?", "Muscat");\nSystem.out.println(q.display());\nSystem.out.println(q.isCorrect(" muscat "));\n'),
    },
    solution: {
      'NumberQuestion.java': java`
public class NumberQuestion extends Question {
    private double answer;
    private double tolerance;

    public NumberQuestion(String text, double answer,
            double tolerance) {
        super(text, "" + answer);
        this.answer = answer;
        this.tolerance = tolerance;
    }

    @Override
    public boolean isCorrect(String response) {
        double given = Double.parseDouble(response.trim());
        return Math.abs(given - answer) <= tolerance;
    }
}
`,
      'ChoiceQuestion.java': java`
public class ChoiceQuestion extends Question {
    private String[] options;

    public ChoiceQuestion(String text, String[] options,
            int correct) {
        super(text, "" + correct);
        this.options = new String[options.length];
        for (int i = 0; i < options.length; i++) {
            this.options[i] = options[i];
        }
    }

    @Override
    public String display() {
        String result = super.display();
        for (int i = 0; i < options.length; i++) {
            result += "\n" + (i + 1) + ") " + options[i];
        }
        return result;
    }
}
`,
    },
    tests: [
      { name: 'The classes extend Question', code: java`
System.out.println(
        NumberQuestion.class.getSuperclass().getSimpleName());
System.out.println(
        ChoiceQuestion.class.getSuperclass().getSimpleName());
` },
      { name: 'Number with tolerance', code: java`
NumberQuestion q = new NumberQuestion("Pi?", 3.14, 0.25);
System.out.println(q.display());
System.out.println(q.isCorrect("3.14") + " " + q.isCorrect("3"));
System.out.println(q.isCorrect(" 3.3 ") + " " + q.isCorrect("4"));
` },
      { name: 'Exact number', code: java`
NumberQuestion q = new NumberQuestion("2 + 2?", 4, 0);
System.out.println(q.isCorrect("4") + " " + q.isCorrect("5"));
System.out.println(q.isCorrect("4.0"));
` },
      { name: 'Choices', code: java`
String[] types = {"int", "double", "String"};
ChoiceQuestion q = new ChoiceQuestion("Type of 2.5?", types, 2);
System.out.println(q.display());
System.out.println(q.isCorrect("2") + " " + q.isCorrect(" 2 "));
System.out.println(q.isCorrect("1") + " " + q.isCorrect("double"));
` },
      { name: 'The array is copied', code: java`
String[] words = {"yes", "no"};
ChoiceQuestion q = new ChoiceQuestion("Ready?", words, 1);
words[0] = "changed";
System.out.println(q.display());
` },
    ],
    hints: [
      { en: '`Question` stores its answer as text. `super(text, "" + correct);` turns the number into text.', ar: 'يخزن `Question` الإجابة كنص. تحوّل `super(text, "" + correct);` الرقم إلى نص.' },
      { en: 'With that, `ChoiceQuestion` needs no `isCorrect` of its own. It only overrides `display`.', ar: 'بذلك لا يحتاج `ChoiceQuestion` إلى `isCorrect` خاصة به، بل يعيد تعريف `display` فقط.' },
      { en: 'For numbers, compare `Math.abs(given - answer) <= tolerance` after `Double.parseDouble(response.trim())`.', ar: 'مع الأعداد قارن `Math.abs(given - answer) <= tolerance` بعد `Double.parseDouble(response.trim())`.' },
    ],
    note: { en: 'Before you override a method, check if the inherited one already does the job. Less code means fewer mistakes.', ar: 'قبل أن تعيد تعريف دالة مثل `isCorrect`، تأكد هل تكفي الموروثة. الكود الأقل يعني أخطاء أقل.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'Nobody told the superclass',
    level: 'easy',
    task: 'The program should print the brand and the size of the tablet.',
    files: {
      'Device.java': java`
public class Device {
    private String brand;

    public Device(String brand) {
        this.brand = brand;
    }

    public String getBrand() {
        return brand;
    }
}
`,
      'Tablet.java': java`
public class Tablet extends Device {
    private int size;

    public Tablet(String brand, int size) {
        super();
        this.size = size;
    }

    public int getSize() {
        return size;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        Tablet t = new Tablet("Nova", 11);
        System.out.println(t.getBrand() + " " + t.getSize());
    }
}
`,
    },
    line: 'super();',
    fix: 'super(brand);',
    result: 'does not compile',
    why: { en: '`Device` has only one constructor, and it needs the brand. The subclass must pass the value on.', ar: 'يملك `Device` مُنشئًا واحدًا فقط ويحتاج إلى `brand`. يجب أن يمرر الصنف الابن القيمة.' },
  },
  {
    id: 'b2',
    title: 'The wrong family',
    level: 'easy',
    task: 'An eagle is a bird, so it should print `Eagle can fly`.',
    files: {
      'Main.java': java`
class Animal {
    private String name;

    Animal(String name) {
        this.name = name;
    }

    String move() {
        return name + " can walk";
    }

    String getName() {
        return name;
    }
}

class Bird extends Animal {
    Bird(String name) {
        super(name);
    }

    @Override
    String move() {
        return getName() + " can fly";
    }
}

class Eagle extends Animal {
    Eagle() {
        super("Eagle");
    }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new Eagle().move());
    }
}
`,
    },
    line: 'class Eagle extends Animal {',
    fix: 'class Eagle extends Bird {',
    result: 'wrong output',
    why: { en: 'Java looks for `move` in `Eagle` and then in its superclass. That is `Animal`, so the version in `Bird` is never found.', ar: 'تبحث Java عن `move` في `Eagle` ثم في أبيه. وأبوه هنا `Animal`، لذلك لا تصل أبدًا إلى نسخة `Bird`.' },
  },
  {
    id: 'b3',
    title: 'The endless description',
    level: 'medium',
    task: 'A laptop should print as its computer text plus the weight.',
    files: {
      'Computer.java': java`
public class Computer {
    private int memory;

    public Computer(int memory) {
        this.memory = memory;
    }

    @Override
    public String toString() {
        return memory + " GB";
    }
}
`,
      'Laptop.java': java`
public class Laptop extends Computer {
    private double weight;

    public Laptop(int memory, double weight) {
        super(memory);
        this.weight = weight;
    }

    @Override
    public String toString() {
        return toString() + ", " + weight + " kg";
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        System.out.println(new Computer(8));
        System.out.println(new Laptop(16, 1.5));
    }
}
`,
    },
    line: 'return toString() + ", " + weight + " kg";',
    fix: 'return super.toString() + ", " + weight + " kg";',
    result: 'crashes',
    why: { en: 'Inside `Laptop`, `toString()` means the method you are in. `super.toString()` means the one in `Computer`.', ar: 'داخل `Laptop` تعني `toString()` الدالة نفسها التي أنت فيها. أما `super.toString()` فهي الموجودة في `Computer`.' },
  },
  {
    id: 'b4',
    title: 'Free money',
    level: 'exam',
    task: 'A credit account shows its money plus a limit of 50. After taking 30 from 150, it should show 120.',
    files: {
      'Account.java': java`
public class Account {
    private int balance;

    public Account(int balance) {
        this.balance = balance;
    }

    public int getBalance() {
        return balance;
    }

    public void withdraw(int amount) {
        balance = getBalance() - amount;
    }
}
`,
      'CreditAccount.java': java`
public class CreditAccount extends Account {
    private int limit;

    public CreditAccount(int balance, int limit) {
        super(balance);
        this.limit = limit;
    }

    @Override
    public int getBalance() {
        return super.getBalance() + limit;
    }
}
`,
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        CreditAccount c = new CreditAccount(100, 50);
        System.out.println(c.getBalance());
        c.withdraw(30);
        System.out.println(c.getBalance());
    }
}
`,
    },
    line: 'balance = getBalance() - amount;',
    fix: 'balance = balance - amount;',
    result: 'wrong output',
    why: { en: 'For a `CreditAccount`, `getBalance()` is the new version, which adds the limit. So each withdrawal stores 50 too much. Inside its own class, `Account` should use the field.', ar: 'مع `CreditAccount` تعمل `getBalance()` الجديدة التي تضيف الحد. لذلك يخزن كل سحب 50 زيادة. يجب أن يستخدم `Account` حقله مباشرة داخل صنفه.' },
  },
]
