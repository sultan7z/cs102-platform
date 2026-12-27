import type { Files } from '../../content/types.ts'
import type { ExecutionLimits } from './types.ts'

/** Controlled programs for the prototype. The three families are built from parameters, so that a changed value is a changed program. No result is written here. */
export interface Fixture { id: string; title: string; files: Files; limits?: Partial<ExecutionLimits> }

const block = (lines: string[], indent: string) => lines.map((l) => indent + l).join('\n')
const main = (...lines: string[]) => `public class Main {\n    public static void main(String[] args) {\n${block(lines, '        ')}\n    }\n}\n`
const one = (id: string, title: string, code: string, limits?: Partial<ExecutionLimits>): Fixture => ({ id, title, files: { 'Main.java': code }, limits })

// ---------- Family 1: primitive values ----------
export interface Primitive { a?: string; b?: string; type?: string; first: string; second?: string; change: string }
export const primitive = ({ a = 'a', b = 'b', type = 'int', first, second = a, change }: Primitive) =>
  main(`${type} ${a} = ${first};`, `${type} ${b} = ${second};`, `${b} = ${change};`, `System.out.println(${a});`, `System.out.println(${b});`)

const primitives: Fixture[] = [
  one('primitive', 'As specified: a = 10', primitive({ first: '10', change: '20' })),
  one('primitive-100', 'a = 100', primitive({ first: '100', change: '20' })),
  one('primitive-negative', 'a = -5', primitive({ first: '-5', change: '20' })),
  one('primitive-expression', 'b is calculated', primitive({ first: '7', second: 'a * 3 + 1', change: 'b - a' })),
  one('primitive-names', 'Other names', primitive({ a: 'price', b: 'oldPrice', first: '45', change: '30' })),
  one('primitive-double', 'Values of the type double', primitive({ type: 'double', first: '2.5', second: 'a / 2', change: '0.1 + 0.2' })),
  one('primitive-long', 'Values of the type long', primitive({ type: 'long', first: '3000000000L', change: 'b + a' })),
  one('primitive-char', 'Values of the type char', primitive({ type: 'char', first: "'x'", change: "'\\n'" })),
  one('primitive-boolean', 'Values of the type boolean', primitive({ type: 'boolean', first: 'true', change: '!a' })),
]

// ---------- Family 2: references ----------
const student = (field = 'name') => `class Student {\n    String ${field};\n\n    Student(String ${field}) {\n        this.${field} = ${field};\n    }\n}\n`
const objects = (id: string, title: string, lines: string[], type = student()): Fixture => one(id, title, `${type}\n${main(...lines)}`)

const references: Fixture[] = [
  objects('shared', 'As specified: s2.name = "Omar"', ['Student s1 = new Student("Sara");', 'Student s2 = s1;', 's2.name = "Omar";', 'System.out.println(s1.name);']),
  objects('shared-values', 'Other values of the field', ['Student s1 = new Student("Lina");', 'Student s2 = s1;', 's2.name = "Ali";', 'System.out.println(s1.name);']),
  objects('shared-names', 'Other names for the variables and the field', ['Student first = new Student("Sara");', 'Student second = first;', 'second.title = "Omar";', 'System.out.println(first.title);'], student('title')),
  objects('independent', 'Two objects', ['Student s1 = new Student("Sara");', 'Student s2 = new Student("Sara");', 's2.name = "Omar";', 'System.out.println(s1.name);', 'System.out.println(s1 == s2);']),
  objects('reassigned', 'A reference gets another object', ['Student s1 = new Student("Sara");', 'Student s2 = new Student("Omar");', 's1 = s2;', 's1.name = "Noor";', 'System.out.println(s2.name);']),
  objects('both-ways', 'Changes through both references', ['Student s1 = new Student("Sara");', 'Student s2 = s1;', 's1.name = "Huda";', 's2.name = s1.name + "!";', 'System.out.println(s1.name);', 's1 = null;', 'System.out.println(s2.name);']),
]

// ---------- Family 3: recursion ----------
export const factorial = (n: string, name = 'n', method = 'factorial') => `public class Main {
    static int ${method}(int ${name}) {
        if (${name} <= 1) {
            return 1;
        }
        return ${name} * ${method}(${name} - 1);
    }

    public static void main(String[] args) {
        System.out.println(${method}(${n}));
    }
}
`
const recursion: Fixture[] = [
  one('factorial', 'As specified: factorial(4)', factorial('4')),
  one('factorial-1', 'factorial(1): only the base case', factorial('1')),
  one('factorial-3', 'factorial(3)', factorial('3')),
  one('factorial-6', 'factorial(6)', factorial('6')),
  one('factorial-names', 'Other names', factorial('5', 'number', 'product')),
]

export const families = [
  { title: 'Primitive values', fixtures: primitives },
  { title: 'References to objects', fixtures: references },
  { title: 'Recursion', fixtures: recursion },
]

// ---------- Hard cases: the order of evaluation, side effects, scope, identity, text ----------
export const semantics: Fixture[] = [
  one('postfix', 'int b = a++', main('int a = 1;', 'int b = a++;', 'int c = ++a;', 'a += 5;', 'System.out.println(a + " " + b + " " + c);')),
  one('two-calls', 'int x = f() + g()', `public class Main {
    static int f() {
        System.out.println("f");
        return 2;
    }

    static int g() {
        System.out.println("g");
        return 3;
    }

    public static void main(String[] args) {
        int x = f() + g() * f();
        System.out.println(x);
    }
}
`),
  one('order', 'Arguments and operands with side effects', `public class Main {
    static int show(String name, int value) {
        System.out.println(name);
        return value;
    }

    public static void main(String[] args) {
        int i = 1;
        int x = i++ + show("a", i) * show("b", i++) - i;
        show("c", show("d", x = i + 1));
        int[] data = new int[3];
        data[show("index", 1)] = show("value", x);
        System.out.println(data[1] + i);
    }
}
`),
  one('overloads', 'The same overload is chosen', `public class Main {
    static String kind(int n) {
        return "int";
    }

    static String kind(long n) {
        return "long";
    }

    static String kind(double n) {
        return "double";
    }

    public static void main(String[] args) {
        byte small = 3;
        char letter = 'a';
        System.out.println(kind(small) + kind(letter));
        System.out.println(kind(3L) + kind(2.5f));
    }
}
`),
  one('scope', 'Blocks, loops and variables with the same name', main('int sum = 0;', 'for (int i = 0; i < 3; i++) {', '    int twice = i * 2;', '    sum += twice;', '}', 'for (int i = 5; i > 3; i--) {', '    String text = "i" + i;', '    System.out.println(text);', '}', 'if (sum > 5) {', '    int left = sum - 5;', '    System.out.println(left);', '} else {', '    System.out.println("small");', '}', 'int i = 0;', 'do {', '    i++;', '} while (i < 2);', 'while (i > 0) {', '    i--;', '}', 'System.out.println(sum + i);')),
  one('equal-objects', 'equals says true, but there are two objects', `class Point {
    int x = 1;
    int y;
    double weight = 0.5;

    Point(int y) {
        this.y = y;
    }

    @Override
    public boolean equals(Object other) {
        System.out.println("equals was called");
        return true;
    }

    @Override
    public int hashCode() {
        System.out.println("hashCode was called");
        return 1;
    }

    @Override
    public String toString() {
        System.out.println("toString was called");
        return "point";
    }

    Point self() {
        return this;
    }
}

public class Main {
    public static void main(String[] args) {
        Point a = new Point(2);
        Point b = new Point(2);
        Point c = a.self();
        System.out.println(a == b);
        System.out.println(a == c);
        c.weight = c.weight * 4;
        System.out.println(a.weight);
    }
}
`),
  one('chain', 'this(...), a new object as an argument, and a chain of objects', `class Node {
    int value;
    Node next;

    Node(int value) {
        this(value, null);
    }

    Node(int value, Node next) {
        this.value = value;
        this.next = next;
    }

    int sum() {
        if (next == null) {
            return value;
        }
        return value + next.sum();
    }
}

public class Main {
    public static void main(String[] args) {
        Node list = new Node(1, new Node(2, new Node(3)));
        list.next.next.value = 30;
        System.out.println(list.sum());
        list = list.next;
        System.out.println(list.sum());
    }
}
`),
  one('default-constructor', 'A constructor that the compiler adds, and two files', 'public class Main {\n    public static void main(String[] args) {\n        Box box = new Box();\n        box.size += 2;\n        System.out.println(box.size);\n    }\n}\n'),
  one('arrays', 'Arrays and references to them', main('int[] a = {3, 1, 2};', 'int[] b = a;', 'b[0] = a[2] + 10;', 'boolean[] flags = new boolean[2];', 'flags[1] = a == b;', "char[] word = {'h', 'i'};", 'double[] half = new double[1];', 'half[0] = a[0] / 2.0;', 'String[] names = new String[2];', 'names[1] = "x" + a[0];', 'System.out.println(a[0] + names[1] + flags[1] + word[0] + half[0]);')),
  one('unicode', 'Arabic, special characters, quotes, lines and empty strings', main('String a = "سلام عليكم";', 'String b = "say \\"hi\\" \\\\ \\t{[,]}";', 'String c = "";', 'String d = "one\\ntwo\\r\\n\\u0001\\u0002\\u0000";', 'String e = "😀 é \\u2028";', 'System.out.println(a + c);', 'System.out.print(b);', 'System.out.print(c);', 'System.out.println();', 'System.out.println(d);', 'System.out.println(e);', 'System.out.println("{\\"kind\\":\\"program-end\\"},{\\"run\\":1}");')),
  one('library', 'Methods of String and Math', main('String word = "polymorphism";', 'int length = word.length();', 'String part = word.substring(0, 4).toUpperCase();', 'int largest = Math.max(length, 7);', 'System.out.println(part + largest);', 'if (part.equals("POLY")) {', '    System.out.println(word.charAt(2));', '}')),
]
semantics.find((f) => f.id === 'default-constructor')!.files['Box.java'] = 'class Box {\n    int size = 5;\n    String label;\n}\n'

// ---------- Programs that do not end normally ----------
export interface Stopped extends Fixture { kind: 'limit' | 'exception' | 'compile-error' | 'unsupported'; code?: string; line?: number }
const loop = main('int n = 1;', 'while (n > 0) {', '    n = 1;', '}')
export const limits: Stopped[] = [
  { ...one('endless-loop', 'A loop that never ends', loop), kind: 'limit', code: 'events' },
  { ...one('time', 'A run that takes too long', loop, { millis: 1 }), kind: 'limit', code: 'millis' },
  { ...one('endless-recursion', 'A recursion that never ends', factorial('4').replace('n <= 1', 'n == 100')), kind: 'limit', code: 'frames' },
  { ...one('many-objects', 'Too many objects', `${student()}\n${main('Student s = null;', 'for (int i = 0; i < 60; i++) {', '    s = new Student("x");', '}', 'System.out.println(s.name);')}`), kind: 'limit', code: 'objects' },
  { ...one('long-array', 'An array that is too long', main('int[] data = new int[2000000000];', 'System.out.println(data.length);')), kind: 'limit', code: 'elements' },
  { ...one('long-text', 'A string that grows too long', main('String s = "x";', 'for (int i = 0; i < 20; i++) {', '    s = s + s;', '}', 'System.out.println(s.length());')), kind: 'limit', code: 'text' },
  { ...one('much-output', 'Too much output', main('for (int i = 0; i < 100; i++) {', `    System.out.println("${'0123456789'.repeat(6)}");`, '}')), kind: 'limit', code: 'output' },
  { ...one('large-trace', 'Too much data for one trace', loop, { payload: 5000 }), kind: 'limit', code: 'payload' },
]
export const failures: Stopped[] = [
  { ...one('divide', 'Division by zero', main('int a = 5;', 'int b = 0;', 'System.out.println(a);', 'System.out.println(a / b);')), kind: 'exception', line: 6 },
  { ...objects('null', 'A field of null', ['Student s = null;', 's.name = "Sara";']), kind: 'exception', line: 12 },
  { ...one('null-array', 'An element of an array that is null', main('String[] names = null;', 'names[0] = "Sara";')), kind: 'exception', line: 4 },
  { ...one('null-numbers', 'An element of an array of numbers that is null', main('int[] data = null;', 'data[0] = 1;')), kind: 'exception', line: 4 },
  { ...one('null-long', 'A field of the type long of null', `class Box {\n    long size = 1;\n}\n\n${main('Box box = null;', 'box.size = 5;')}`), kind: 'exception', line: 8 },
  { ...one('null-call', 'A method of null', `class Box {\n    int size() {\n        return 1;\n    }\n}\n\n${main('Box box = null;', 'System.out.println(box.size());')}`), kind: 'exception', line: 10 },
  { ...one('index', 'An index that does not exist', main('int[] data = new int[2];', 'data[2] = 7;')), kind: 'exception', line: 4 },
  { ...one('type-error', 'A type that does not fit', main('int a = 10;', '', 'int b = "x";')), kind: 'compile-error', code: 'compiler.err.prob.found.req', line: 5 },
  { ...one('syntax-error', 'A missing semicolon', main('int a = 10', 'int b = 2;')), kind: 'compile-error', code: 'compiler.err.expected', line: 3 },
]
const refused = (id: string, code: string, line: number, title: string, source: string): Stopped => ({ ...one(id, title, source), kind: 'unsupported', code, line })
export const unsupported: Stopped[] = [
  refused('u-and', 'syntax', 4, 'A condition with &&', main('int a = 1;', 'if (a > 0 && a < 5) {', '    System.out.println(a);', '}')),
  refused('u-ternary', 'syntax', 4, 'The operator ?:', main('int a = 1;', 'int b = a > 0 ? 1 : 2;', 'System.out.println(b);')),
  refused('u-switch', 'syntax', 4, 'switch', main('int a = 1;', 'switch (a) {', '    default: System.out.println(a);', '}')),
  refused('u-each', 'syntax', 3, 'A loop over all elements', main('for (int n : new int[] {1, 2}) {', '    System.out.println(n);', '}')),
  refused('u-lambda', 'syntax', 3, 'A lambda', main('Runnable r = () -> System.out.println("x");', 'r.run();')),
  refused('u-try', 'syntax', 3, 'try and catch', main('try {', '    System.out.println(1 / 0);', '} catch (ArithmeticException e) {', '    System.out.println("x");', '}')),
  refused('u-inheritance', 'inheritance', 4, 'Inheritance', `class A {\n}\n\nclass B extends A {\n}\n\n${main('B b = new B();', 'System.out.println(b == null);')}`),
  refused('u-inner', 'nested-class', 2, 'A class inside a class', 'public class Main {\n    static class A {\n    }\n\n    public static void main(String[] args) {\n        A a = new A();\n    }\n}\n'),
  refused('u-static', 'static-field', 2, 'A static field', 'public class Main {\n    static int count = 0;\n\n    public static void main(String[] args) {\n        count++;\n    }\n}\n'),
  refused('u-list', 'syntax', 1, 'Imports and generic types', `import java.util.ArrayList;\n\n${main('ArrayList<String> names = new ArrayList<>();', 'names.add("Sara");')}`),
  refused('u-object-text', 'object-as-text', 11, 'Printing an object calls its toString', `${student()}\n${main('System.out.println("s: " + new Student("Sara"));')}`),
  refused('u-boxing', 'library', 3, 'A number as an object', main('Object n = 5;', 'System.out.println(n == null);')),
  refused('u-exit', 'library', 3, 'System.exit', main('System.exit(0);')),
  refused('u-input', 'syntax', 1, 'Reading input', `import java.util.Scanner;\n\n${main('Scanner in = new Scanner(System.in);')}`),
  refused('u-new-string', 'library', 3, 'new String', main('String s = new String("a");', 'System.out.println(s == "a");')),
  refused('u-no-value', 'no-first-value', 3, 'A variable without a first value', main('int a;', 'a = 3;', 'System.out.println(a);')),
  refused('u-constant', 'constant-condition', 3, 'A condition that the compiler already knows', main('while (true) {', '    System.out.println("x");', '}')),
  refused('u-unseen', 'unseen-variable', 5, 'A variable that the compiler leaves out', main('int a = 1;', 'if (a > 0) {', '    int lost = 5;', '}', 'System.out.println(a);')),
  refused('u-nested-condition', 'condition', 5, 'A comparison inside a condition', main('int a = 1;', 'boolean b = true;', 'if ((a > 0) == b) {', '    System.out.println(a);', '}')),
  refused('u-waiting-object', 'value-in-transit', 12, 'A new object waits while a variable changes', `${student()}\n${main('int a = 1;', 'Student s = new Student("n" + a++);', 'System.out.println(s.name);')}`),
  refused('u-waiting-array', 'value-in-transit', 4, 'A new array waits while a variable changes', main('int a = 1;', 'int[] data = {a++, a++};', 'System.out.println(data[1]);')),
  refused('u-tracer', 'library', 3, 'A call to the tracer itself', main('cs102run.Live.call(0);', 'System.out.println("x");')),
  refused('u-finalize', 'finalize', 2, 'A method that Java calls by itself', `class A {\n    protected void finalize() {\n        System.out.println("x");\n    }\n}\n\n${main('A a = new A();', 'System.out.println(a == null);')}`),
]

export const supported = [...families.flatMap((f) => f.fixtures), ...semantics]
