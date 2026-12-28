import type { Files } from '../content/types.ts'

/** Small programs about one thing: what happens when Java writes a value. Nothing here says what they print. JDK 8 decides that. */
export interface Program {
  name: string
  group: string
  main: string
  code: string
  /** Known to give something else, in the browser at least. See docs/development-roadmap.md. */
  known?: true
}

/** Helpers for all programs. `say` shows when a part of an expression is evaluated. */
const KIT = `class Thing {
    boolean z;
    byte b;
    short s;
    char c = 'a';
    int i;
    long j;
    float f;
    double d;
    String t = "t";
    Object o;
    Thing next;
    int[] ints;
    String[] names;
    static int count;

    public String toString() {
        return "thing";
    }
}

class SubThing extends Thing {
    int extra;
}

class Kit {
${['boolean', 'byte', 'short', 'char', 'int', 'long', 'float', 'double', 'String', 'Object', 'Thing', 'SubThing', 'int[]', 'String[]', 'Object[]', 'Thing[]', 'int[][]'].map((t) => `    static ${t} say(String part, ${t} value) {
        System.out.println(part);
        return value;
    }
`).join('\n')}
    static <T> T boom(String part) {
        System.out.println(part);
        throw new IllegalStateException(part);
    }

    static String show(Object value) {
        if (value instanceof int[]) return java.util.Arrays.toString((int[]) value);
        if (value instanceof Object[]) return java.util.Arrays.deepToString((Object[]) value);
        return String.valueOf(value);
    }
}
`

type Kind = { field: string; type: string; value: string; other: string; number?: boolean; compound?: string }
const KINDS: Kind[] = [
  { field: 'z', type: 'boolean', value: 'true', other: 'false', compound: '|= Kit.say("right", true)' },
  { field: 'b', type: 'byte', value: '(byte) 7', other: '(byte) -1', number: true },
  { field: 's', type: 'short', value: '(short) 300', other: '(short) -1', number: true },
  { field: 'c', type: 'char', value: "'x'", other: "'y'", number: true },
  { field: 'i', type: 'int', value: '42', other: '-1', number: true },
  { field: 'j', type: 'long', value: '5000000000L', other: '-1L', number: true },
  { field: 'f', type: 'float', value: '1.5f', other: '-1f', number: true },
  { field: 'd', type: 'double', value: '2.25', other: '-1.0', number: true },
  { field: 't', type: 'String', value: '"Sara"', other: 'null', compound: '+= Kit.say("right", "!")' },
  { field: 'o', type: 'Object', value: '"object"', other: 'null' },
  { field: 'next', type: 'Thing', value: 'new Thing()', other: 'null' },
  { field: 'ints', type: 'int[]', value: 'new int[] {1, 2}', other: 'null' },
  { field: 'names', type: 'String[]', value: 'new String[] {"a"}', other: 'null' },
]

/**
 * Each program does its work twice: inside try, catch and finally, and then again without them.
 * So one run shows the state, the kind and the place of an exception, and how it ends the program.
 */
function program(group: string, name: string, lines: string[], { setup = [], after = [], extra = '' }: { setup?: string[]; after?: string[]; extra?: string } = {}): Omit<Program, 'main'> {
  const pad = (list: string[], n: number) => list.map((l) => ' '.repeat(n) + l).join('\n')
  return {
    group, name,
    code: `public class MAIN {
${setup.map((l) => `    static ${l}`).join('\n')}
${extra}
    static void work() {
        System.out.println("before");
${pad(lines, 8)}
        System.out.println("after");
    }

    static void state() {
${pad(after.map((a) => `System.out.println("${a.replace(/"/g, '')} " + Kit.show(${a}));`), 8)}
    }

    public static void main(String[] args) {
        try {
            work();
            System.out.println("no exception");
        } catch (RuntimeException e) {
            System.out.println("caught " + e + " at " + e.getStackTrace()[0]);
        } finally {
            System.out.println("finally");
        }
        state();
        work();
    }
}
`,
  }
}

const fieldPrograms = () => KINDS.flatMap(({ field, type, value, other, number, compound }) => {
  const make = (form: string, lines: string[], options?: Parameters<typeof program>[3]) => program(`field ${type}`, form, lines, options)
  const [none, some] = [['Thing x = null;'], ['Thing x = new Thing();']]
  const after = [`x.${field}`]
  const changes = number ? [`+= Kit.say("right", 1)`, `-= Kit.say("right", 1)`, `*= Kit.say("right", 3)`] : compound ? [compound] : []
  return [
    make('null receiver', [`x.${field} = ${value};`], { setup: none }),
    make('object', [`x.${field} = ${value};`], { setup: some, after }),
    make('null receiver, right side is shown', [`Kit.say("left", x).${field} = Kit.say("right", ${value});`], { setup: none }),
    make('object, right side is shown', [`Kit.say("left", x).${field} = Kit.say("right", ${value});`], { setup: some, after }),
    make('null receiver, right side throws', [`x.${field} = Kit.<${{ int: 'Integer', char: 'Character' }[type] ?? type.replace(/^[a-z]/, (l) => l.toUpperCase()).replace('Int[]', 'int[]')}>boom("right");`], { setup: none }),
    make('null receiver, value of the assignment', [`${type} r = (x.${field} = ${value});`, 'System.out.println(Kit.show(r));'], { setup: none }),
    make('object, value of the assignment', [`${type} r = (x.${field} = ${value});`, 'System.out.println(Kit.show(r));'], { setup: some, after }),
    make('chain, first is null', [`Kit.say("one", x).${field} = Kit.say("two", y).${field} = Kit.say("right", ${value});`], { setup: [...none, 'Thing y = new Thing();'], after: [`y.${field}`] }),
    make('chain, second is null', [`Kit.say("one", x).${field} = Kit.say("two", y).${field} = Kit.say("right", ${value});`], { setup: [...some, 'Thing y = null;'], after }),
    make('nested, last is null', [`x.next.${field} = Kit.say("right", ${value});`], { setup: some, after }),
    make('nested, objects', [`x.next = new Thing();`, `x.next.${field} = Kit.say("right", ${value});`], { setup: some, after: [`x.next.${field}`] }),
    make('inherited, null', [`x.${field} = Kit.say("right", ${value});`], { setup: ['SubThing x = null;'] }),
    make('inherited, object', [`x.${field} = ${value};`, `x.${field} = ${other};`], { setup: ['SubThing x = new SubThing();'], after }),
    ...changes.flatMap((c) => [
      make(`null receiver ${c.slice(0, 2)}`, [`Kit.say("left", x).${field} ${c};`], { setup: none }),
      make(`object ${c.slice(0, 2)}`, [`Kit.say("left", x).${field} ${c};`], { setup: some, after }),
    ]),
    ...(number ? ['x.F++', 'x.F--', '++x.F', '--x.F'] : []).flatMap((e) => [
      make(`null ${e.replace('F', 'f')}`, [`System.out.println(${e.replace('F', field)});`], { setup: none }),
      make(`object ${e.replace('F', 'f')}`, [`System.out.println(${e.replace('F', field)});`], { setup: some, after }),
    ]),
  ]
})

const specialPrograms = () => [
  program('field, special', 'static field through null', ['x.count = Kit.say("right", 3);', 'x.count += 2;', 'x.count++;'], { setup: ['Thing x = null;'], after: ['Thing.count'] }),
  program('field, special', 'static field through a method that returns null', ['Kit.say("left", x).count = Kit.say("right", 3);'], { setup: ['Thing x = null;'], after: ['Thing.count'] }),
  program('field, special', 'several lines', ['x', '    .next', '    .i = Kit.say("one", 1)', '    + Kit.say("two", 2)', '    * Kit.say("three", 3);'], { setup: ['Thing x = new Thing();'], after: ['x.i'] }),
  program('field, special', 'condition as the right side', ['x.d = Kit.say("test", 1) > 0 ? Kit.say("yes", 1.5) : Kit.say("no", 2.5);'], { setup: ['Thing x = null;'] }),
  program('field, special', 'in a loop, with break and finally', ['for (int n = 0; n < 3; n++) {', '    try {', '        if (n == 1) {', '            break;', '        }', '        x.j = n;', '    } catch (NullPointerException e) {', '        System.out.println("npe " + n);', '    } finally {', '        System.out.println("inner " + n);', '    }', '}'], { setup: ['Thing x = null;'] }),
  program('field, special', 'finally replaces the exception', ['try {', '    x.t = "a";', '} finally {', '    y.d = 1;', '}'], { setup: ['Thing x = null;', 'Thing y = null;'] }),
  program('field, special', 'a catch block that does not fit', ['try {', '    x.i = 1;', '} catch (ArithmeticException e) {', '    System.out.println("wrong block");', '} finally {', '    System.out.println("inner finally");', '}'], { setup: ['Thing x = null;'] }),
  program('field, special', 'thrown deep inside calls', ['a(3);'], { extra: '    static void a(int n) {\n        if (n == 0) {\n            ((Thing) null).i = 1;\n        }\n        a(n - 1);\n    }\n' }),
  program('field, special', 'in a static initialiser', ['new Late();'], { extra: '    static class Late {\n        static Thing x;\n\n        static {\n            try {\n                x.j = 5;\n            } catch (NullPointerException e) {\n                System.out.println("in the initialiser");\n            }\n        }\n    }\n' }),
  program('field, special', 'an initialiser that fails', ['try {', '    new Late();', '} catch (ExceptionInInitializerError e) {', '    System.out.println(e.getCause());', '} catch (NoClassDefFoundError e) {', '    System.out.println("second time");', '}'], { extra: '    static class Late {\n        static Thing x;\n\n        static {\n            x.d = 5;\n        }\n    }\n' }),
  program('field, special', 'private field of a nested class', ['box.size = Kit.say("right", 5L);'], { setup: ['Box box;'], extra: '    static class Box {\n        private long size;\n    }\n' }),
  program('field, special', 'private field of a nested class, += and ++', ['box.size += Kit.say("right", 5L);', 'box.size++;'], { setup: ['Box box;'], extra: '    static class Box {\n        private long size;\n    }\n' }),
  program('field, special', 'private field of the outer class', ['new Inner().put();'], { setup: ['MAIN other;'], after: ['1'], extra: '    private double secret;\n\n    static class Inner {\n        void put() {\n            other.secret = Kit.say("right", 2.5);\n        }\n    }\n' }),
  program('field, special', 'a type parameter', ['Box<String> box = null;', 'box.value = Kit.say("right", "x");'], { extra: '    static class Box<T> {\n        T value;\n    }\n' }),
  program('field, special', 'a lambda', ['Runnable r = () -> x.f = Kit.say("right", 2f);', 'r.run();'], { setup: ['Thing x = null;'] }),
  program('field, special', 'an interface method and a subclass', ['Writer w = new Writer();', 'w.write(null);'], { extra: '    interface Writes {\n        void write(Thing t);\n    }\n\n    static class Writer implements Writes {\n        public void write(Thing t) {\n            t.c = Kit.say("right", \'q\');\n        }\n    }\n' }),
  program('field, special', 'only one path has an object', ['for (int n = 0; n < 2; n++) {', '    Thing x = n == 0 ? new Thing() : null;', '    x.j += 1;', '    x.j = x.j * 2;', '    System.out.println(x.j);', '}']),
  program('constructor', 'all kinds of fields', ['System.out.println(new All(3).sum());'], { extra: '    static class All {\n        final long a;\n        final double b;\n        int c = 4;\n        boolean d = true;\n        String e = "e";\n        float[] f = {1, 2};\n        char g = \'g\';\n\n        All(int n) {\n            this(n, 2.5);\n            c += n;\n        }\n\n        All(long a, double b) {\n            this.a = a;\n            this.b = b;\n        }\n\n        String sum() {\n            return a + b + c + e + f[1] + g + d;\n        }\n    }\n' }),
  program('constructor', 'an inner class writes its outer object before super', ['System.out.println(new MAIN().new Inner(7).get());'], { extra: '    long base = 5;\n\n    class Inner extends SubThing {\n        long own;\n\n        Inner(long n) {\n            super();\n            own = n + base;\n            i = 3;\n        }\n\n        long get() {\n            return own + i;\n        }\n    }\n' }),
  program('constructor', 'anonymous classes keep local variables before super', ['final long big = Kit.say("big", 6000000000L);', 'final double half = Kit.say("half", 0.5);', 'final String word = Kit.say("word", "w");', 'Thing x = new SubThing() {', '    double both = big + half;', '', '    public String toString() {', '        return word + both + big + half;', '    }', '};', 'System.out.println(x);']),
  program('constructor', 'an argument of super writes to null', ['new Child(null);'], { extra: '    static class Parent {\n        Parent(double d) {\n            System.out.println("parent " + d);\n        }\n    }\n\n    static class Child extends Parent {\n        int x = Kit.say("field", 1);\n\n        Child(Thing t) {\n            super(t.d = Kit.say("right", 1.5));\n        }\n    }\n' }),
  program('constructor', 'an argument of super writes to an object', ['new Child(new Thing());'], { extra: '    static class Parent {\n        Parent(double d) {\n            System.out.println("parent " + d);\n        }\n    }\n\n    class Unused {\n    }\n\n    static class Child extends Parent {\n        Child(Thing t) {\n            super(t.d = Kit.say("right", 1.5));\n        }\n    }\n' }),
  program('constructor', 'an inner class with an argument of super that writes to null', ['new MAIN().new Child(null);'], { extra: '    class Child extends Thing {\n        Child(Thing t) {\n            this(t.j = Kit.say("right", 8L));\n        }\n\n        Child(long n) {\n            j = n;\n        }\n    }\n' }),
  program('constructor', 'the constructor fails half way', ['new Half(null);'], { extra: '    static class Half {\n        int a = Kit.say("a", 1);\n        int b;\n\n        Half(Thing t) {\n            b = 2;\n            t.i = b;\n            b = 3;\n        }\n    }\n' }),
  program('constructor', 'an enum with fields', ['System.out.println(Size.BIG.cm + Size.SMALL.name);', 'Size s = null;', 's.cm = 1;'], { extra: '    enum Size {\n        SMALL("s", 1.5), BIG("b", 9.5);\n\n        String name;\n        double cm;\n\n        Size(String name, double cm) {\n            this.name = name;\n            this.cm = cm;\n        }\n    }\n' }),
]

type Cells = { type: string; make: string; full: string; value: string; number?: boolean; text?: boolean; wrong?: [string, string] }
const CELLS: Cells[] = [
  { type: 'boolean', make: 'new boolean[2]', full: 'new boolean[] {true, false}', value: 'true' },
  { type: 'byte', make: 'new byte[2]', full: 'new byte[] {1, 2}', value: '(byte) 7', number: true },
  { type: 'short', make: 'new short[2]', full: 'new short[] {1, 2}', value: '(short) 7', number: true },
  { type: 'char', make: 'new char[2]', full: "new char[] {'a', 'b'}", value: "'x'", number: true },
  { type: 'int', make: 'new int[2]', full: 'new int[] {1, 2}', value: '7', number: true },
  { type: 'long', make: 'new long[2]', full: 'new long[] {1, 2}', value: '7000000000L', number: true },
  { type: 'float', make: 'new float[2]', full: 'new float[] {1, 2}', value: '7.5f', number: true },
  { type: 'double', make: 'new double[2]', full: 'new double[] {1, 2}', value: '7.5', number: true },
  { type: 'String', make: 'new String[2]', full: 'new String[] {"a", "b"}', value: '"x"', text: true },
  { type: 'Object', make: 'new Object[2]', full: 'new Object[] {"a", null}', value: '"x"', wrong: ['new String[2]', 'Integer.valueOf(3)'] },
  { type: 'Thing', make: 'new Thing[2]', full: 'new Thing[] {new Thing(), null}', value: 'new Thing()', wrong: ['new SubThing[2]', 'new Thing()'] },
  { type: 'int[]', make: 'new int[2][]', full: 'new int[][] {{1}, null}', value: 'new int[] {5}' },
  { type: 'Integer', make: 'new Integer[2]', full: 'new Integer[] {1, null}', value: '7' },
  { type: 'Object[]', make: 'new Object[2][]', full: 'new Object[][] {{1}, null}', value: 'new Object[] {5}', wrong: ['new String[2][]', 'new Object[] {5}'] },
]

const arrayPrograms = () => CELLS.flatMap(({ type, make, full, value, number, text, wrong }) => {
  const a = type.endsWith('[]') ? `${type}[]` : `${type}[]`
  const reference = !number && type !== 'boolean'
  const add = (form: string, lines: string[], options?: Parameters<typeof program>[3]) => program(`array ${a}`, form, lines, options)
  const extra = `    static ${a} array(${a} value) {\n        System.out.println("array");\n        return value;\n    }\n\n    static ${type} right(${type} value) {\n        System.out.println("right");\n        return value;\n    }\n\n    static ${type} fail() {\n        System.out.println("right");\n        throw new IllegalStateException("right");\n    }\n`
  const shown = 'java.util.Arrays.toString(x)'
  const printed = !['Thing', 'int[]', 'Object[]'].includes(type) ? [shown] : ['x[0] != null']
  const [none, some, empty] = [[`${a} x = null;`], [`${a} x = ${make};`], [`${a} x = ${make.replace('2', '0')};`]]
  const all = `array(x)[Kit.say("index", 0)] = right(${value});`
  return [
    add('null array', [`x[0] = ${value};`], { setup: none }),
    add('array', [`x[0] = ${value};`], { setup: some, after: printed }),
    add('null array, parts are shown', [all], { setup: none, extra }),
    add('array, parts are shown', [all], { setup: some, extra, after: printed }),
    add('null array, right side throws', ['array(x)[Kit.say("index", 0)] = fail();'], { setup: none, extra }),
    add('null array, index throws', [`array(x)[Kit.<Integer>boom("index")] = right(${value});`], { setup: none, extra }),
    add('null array, bad index', [`array(x)[Kit.say("index", -1)] = right(${value});`], { setup: none, extra }),
    add('index -1', [`array(x)[Kit.say("index", -1)] = right(${value});`], { setup: some, extra }),
    add('index too large', [`array(x)[Kit.say("index", 2)] = right(${value});`], { setup: some, extra }),
    add('bad index, right side throws', ['array(x)[Kit.say("index", 2)] = fail();'], { setup: some, extra }),
    add('empty array', [`x[0] = ${value};`], { setup: empty }),
    add('null array, value of the assignment', [`${type} r = (x[0] = ${value});`, 'System.out.println("value");'], { setup: none }),
    add('array, value of the assignment', [`${type} r = (x[1] = ${value});`, 'System.out.println(r == x[1]);'], { setup: some }),
    add('chain, first is null', [`x[0] = y[0] = ${value};`], { setup: [...none, `${a} y = ${make};`], after: ['y[0] != null'].filter(() => reference) }),
    add('chain, second is null', [`x[0] = y[0] = ${value};`], { setup: [...some, `${a} y = null;`], after: printed }),
    ...reference ? [
      add('null array, value null', ['x[0] = null;'], { setup: none }),
      add('array, value null', ['x[0] = null;'], { setup: [`${a} x = ${full};`], after: printed }),
      add('null in a row of rows', ['x[1][0] = null;'], { setup: [`${a}[] x = new ${a.replace('[]', '[2][]')};`.replace(/new (\w+)\[2\]\[\]((?:\[\])*)/, 'new $1[2][]$2')] }),
    ] : [add('null in a row of rows', [`x[1][0] = ${value};`], { setup: [`${a}[] x = new ${type}[2][];`] })],
    ...number || text ? [
      add('null array +=', ['array(x)[Kit.say("index", 0)] += Kit.say("right", 1);'], { setup: none, extra }),
      add('array +=', ['array(x)[Kit.say("index", 0)] += Kit.say("right", 1);'], { setup: some, extra, after: printed }),
      add('bad index +=', ['array(x)[Kit.say("index", 5)] += Kit.say("right", 1);'], { setup: some, extra }),
    ] : [],
    ...number ? [add('null array ++', ['x[0]++;'], { setup: none }), add('array ++', ['System.out.println(x[1]++);', 'System.out.println(--x[1]);'], { setup: some, after: printed })] : [],
    ...wrong ? [
      add('wrong kind of value', [`array(x)[Kit.say("index", 0)] = right(${wrong[1]});`], { setup: [`${a} x = ${wrong[0]};`], extra }),
      add('wrong kind of value and bad index', [`array(x)[Kit.say("index", 9)] = right(${wrong[1]});`], { setup: [`${a} x = ${wrong[0]};`], extra }),
      add('null fits every array', ['x[0] = null;'], { setup: [`${a} x = ${wrong[0]};`], after: ['x[0]'] }),
    ] : [],
  ]
})

const mixedPrograms = () => [
  program('array, special', 'index changed by the right side', ['int i = 0;', 'x[i] = i = 1;', 'x[i++] += i;', 'System.out.println(i);'], { setup: ['int[] x = {5, 6, 7};'], after: ['x'] }),
  program('array, special', 'array changed by the right side', ['x[0] = (x = null) == null ? "old array" : "no";', 'System.out.println(x == null);'], { setup: ['String[] x = new String[1];'] }),
  program('array, special', 'array in a field that is null', ['t.names[0] = Kit.say("right", "x");'], { setup: ['Thing t = new Thing();'] }),
  program('array, special', 'array in a field of null', ['t.names[Kit.say("index", 0)] = Kit.say("right", "x");'], { setup: ['Thing t = null;'] }),
  program('array, special', 'field of an element that is null', ['x[1].d = Kit.say("right", 1.5);'], { setup: ['Thing[] x = {new Thing(), null};'] }),
  program('array, special', 'field of an element of a null array', ['x[1].t = Kit.say("right", "x");'], { setup: ['Thing[] x = null;'] }),
  program('array, special', 'field, array and field again', ['x.next.next = new Thing();', 'x.next.names = new String[] {null};', 'x.next.names[0] = "deep";', 'x.next.next.names[0] = "deeper";'], { setup: ['Thing x = fresh();'], after: ['x.next.names'], extra: '    static Thing fresh() {\n        Thing t = new Thing();\n        t.next = new Thing();\n        return t;\n    }\n' }),
  program('array, special', 'rows', ['x[0] = Kit.say("row", new int[] {1, 2});', 'x[0][1] = 9;', 'x[1][0] = Kit.say("right", 3);'], { setup: ['int[][] x = new int[2][];'], after: ['x'] }),
  program('array, special', 'row of null', ['x[0] = Kit.say("row", new int[] {1, 2});'], { setup: ['int[][] x = null;'] }),
  program('array, special', 'variable arguments and lists', ['String[] all = String.format("%s-%s", "a", "b").split("-");', 'all[0] = all[1];', 'Object[] copy = java.util.Arrays.asList(all).toArray();', 'copy[1] = null;', 'System.out.println(Kit.show(copy));', 'copy = null;', 'copy[0] = 1;']),
  program('array, special', 'a type parameter', ['put(new String[1], "x");', 'put((String[]) null, "x");'], { extra: '    static <T> void put(T[] x, T value) {\n        x[0] = value;\n        System.out.println(x[0]);\n    }\n' }),
  program('array, special', 'finally writes to null', ['try {', '    x[0] = "a";', '} catch (NullPointerException e) {', '    System.out.println("npe");', '    throw new IllegalArgumentException("second");', '} finally {', '    System.out.println("inner finally");', '}'], { setup: ['Object[] x = null;'] }),
]

/** Where the failing line stands. The line before it belongs to another branch, so a wrong order in the launcher shows here. */
const linePrograms = () => {
  const failing: [string, string][] = [['field', 'x.d = 1;'], ['array', 'a[0] = null;'], ['int array', 'n[0] = 1;'], ['field ++', 'x.i++;'], ['method', 's.length();'], ['division', 'zero = 1 / zero;']]
  const places: [string, (line: string) => string[]][] = [
    ['after an if', (l) => ['if (zero > 0) {', '    zero = 5;', '}', l]],
    ['first line of an else', (l) => ['if (zero > 0) {', '    zero = 5;', '} else {', `    ${l}`, '}']],
    ['after a loop', (l) => ['for (int i = 0; i < 2; i++) {', '    System.out.println(i);', '}', l]],
    ['after continue', (l) => ['for (int i = 0; i < 2; i++) {', '    if (i == 0) {', '        continue;', '    }', `    ${l}`, '}']],
    ['a case of a switch', (l) => ['switch (zero) {', '    case 1:', '        System.out.println(1);', '        break;', '    case 0:', `        ${l}`, '}']],
    ['first line of a catch', (l) => ['try {', '    Integer.parseInt("x");', '} catch (NumberFormatException e) {', `    ${l}`, '}']],
    ['after a try', (l) => ['try {', '    System.out.println(1);', '} catch (IllegalStateException e) {', '    System.out.println(2);', '}', l]],
    ['first line of a finally', (l) => ['try {', '    System.out.println(1);', '} finally {', `    ${l}`, '}']],
    ['one line with the if', (l) => ['if (zero == 0) ' + l]],
  ]
  const setup = ['Thing x = null;', 'Object[] a = null;', 'int[] n = null;', 'String s = null;', 'int zero = 0;']
  return failing.flatMap(([what, line]) => places.map(([where, lines]) => program('line numbers', `${what}, ${where}`, lines(line), { setup })))
}

/** Other uses of null. They are not assignments and must stay as they are. */
const otherNulls = () => {
  const setup = ['Thing x = null;', 'Thing[] things = null;', 'int[] ints = null;', 'String s = null;', 'Integer boxed = null;', 'java.util.List<String> list = null;', 'Runnable run = null;', 'RuntimeException error = null;', 'MAIN own = null;']
  const extra = '    private int secret;\n\n    private int hidden() {\n        return 1;\n    }\n'
  const uses: [string, string[]][] = [
    ['read a field', ['System.out.println(x.i);']], ['read a long field', ['long v = x.j;']], ['read an element', ['System.out.println(things[0]);']],
    ['length', ['System.out.println(ints.length);']], ['for each, array', ['for (int v : ints) {', '    System.out.println(v);', '}']],
    ['for each, list', ['for (String v : list) {', '    System.out.println(v);', '}']], ['method', ['System.out.println(x.toString());']],
    ['method of an interface', ['run.run();']], ['private method', ['System.out.println(own.hidden());']], ['private field', ['System.out.println(own.secret);']],
    ['unboxing', ['int v = boxed;']], ['boxed ++', ['boxed++;']], ['switch on a String', ['switch (s) {', '    case "a":', '        System.out.println("a");', '}']],
    ['synchronized', ['synchronized (x) {', '    System.out.println("inside");', '}']], ['throw', ['if (error == null) {', '    throw error;', '}']], ['text', ['System.out.println("a" + s + x);']],
    ['instanceof and cast', ['System.out.println(x instanceof SubThing);', 'SubThing y = (SubThing) x;', 'System.out.println(y);']], ['compare', ['System.out.println(x == null && s == null);']],
    ['inner class of null', ['System.out.println(own.new Inner());']],
  ]
  return uses.map(([name, lines]) => program('other uses of null', name, lines, { setup, extra: `${extra}\n    class Inner {\n    }\n` }))
}

/** Calls of methods through null. Arguments run first, and only then Java looks at the object. */
const callPrograms = () => {
  const extra = `    int size = 2;
    MAIN next;

    private int hidden() {
        return 1;
    }

    private long hidden(long a, String b, double c, int[] d) {
        System.out.println("inside " + a + b + c + d.length + size);
        return a;
    }

    private void nothing(int a) {
        System.out.println("inside " + a);
    }

    private int sum() {
        return size + next.sum();
    }

    private static int shared(MAIN m) {
        return 7;
    }

    final int last() {
        return 3;
    }

    int open(String a) {
        return 4;
    }

    static final class Closed {
        private int secret() {
            return 5;
        }

        int get() {
            return 6;
        }
    }

    static class Child extends MAIN {
        int size() {
            return super.open("a") + super.last();
        }
    }
`
  const add = (name: string, lines: string[], setup: string[] = []) => program('calls through null', name, lines, { setup: ['MAIN none = null;', 'MAIN some = new MAIN();', 'Closed closed = null;', ...setup], extra })
  const known = (name: string, lines: string[]) => ({ ...add(name, lines), known: true as const })
  const all = (on: string) => `System.out.println(Kit.say("left", ${on}.size) + ${on}.hidden(Kit.say("a", 5L), Kit.say("b", "b"), Kit.say("c", 2.5), Kit.say("d", new int[] {1})));`
  return [
    add('private, no argument', ['System.out.println(none.hidden());']),
    add('private, result not used', ['none.hidden();']),
    add('private, void', ['none.nothing(Kit.say("a", 1));']),
    add('private, arguments of all sizes', ['System.out.println(none.hidden(Kit.say("a", 5L), Kit.say("b", "b"), Kit.say("c", 2.5), Kit.say("d", new int[] {1})));']),
    add('private, arguments, object', [all('some')]),
    add('private, an argument throws', ['none.nothing(Kit.<Integer>boom("a"));']),
    add('private, an argument is a call', ['none.nothing(some.hidden() + none.hidden());']),
    add('private, inside a sum', ['System.out.println("sum " + (1 + some.hidden() * none.hidden()));']),
    add('private, end of a list', ['some.next = new MAIN();', 'System.out.println(some.sum());']),
    add('private, after an if', ['if (some == null) {', '    System.out.println("no");', '}', 'none.nothing(1);']),
    add('private, in a loop with break', ['for (int i = 0; i < 3; i++) {', '    MAIN m = i == 1 ? null : some;', '    try {', '        m.nothing(i);', '    } catch (NullPointerException e) {', '        System.out.println("npe " + i);', '        break;', '    }', '}']),
    add('private, argument from a new object', ['none.hidden(1L, new StringBuilder("x").append(2).toString(), some.size, new int[some.hidden()]);']),
    add('private method of a nested class', ['System.out.println(closed.secret());']),
    add('private static through null', ['System.out.println(none.shared(null));']),
    add('private, in a lambda', ['Runnable r = () -> none.nothing(Kit.say("a", 1));', 'r.run();']),
    add('private, reference of an object', ['Runnable r = some::hidden;', 'r.run();', 'r = none::hidden;', 'r.run();']),
    add('private, reference of the class', ['java.util.function.Function<MAIN, Integer> f = MAIN::hidden;', 'System.out.println(f.apply(some));', 'System.out.println(f.apply(null));']),
    known('reference of the class', ['java.util.function.Function<MAIN, Integer> f = MAIN::last;', 'System.out.println(f.apply(some));', 'System.out.println(f.apply(null));']),
    add('final method', ['System.out.println(some.last());', 'System.out.println(none.last());']),
    add('normal method', ['System.out.println(none.open(Kit.say("a", "a")));']),
    add('method of a final class', ['System.out.println(closed.get());']),
    add('super', ['System.out.println(new Child().size());']),
    add('getClass', ['System.out.println(none.getClass());']),
  ]
}

/** What `throw` does with and without an exception. */
const throwPrograms = () => {
  const extra = '    static RuntimeException make() {\n        System.out.println("make");\n        return null;\n    }\n\n    static class Own extends RuntimeException {\n        Own(String text) {\n            super(text);\n        }\n    }\n'
  const add = (name: string, lines: string[]) => program('throw', name, lines, { setup: ['RuntimeException none = null;', 'RuntimeException some = new Own("own");', 'boolean yes = true;'], extra })
  const on = (l: string) => ['if (yes) {', `    ${l}`, '}']
  return [
    add('null in a variable', on('throw none;')),
    add('null from a method', on('throw make();')),
    add('null from a cast', on('throw (Own) none;')),
    add('null from a condition', on('throw yes ? none : some;')),
    { ...add('an object from another line', on('throw some;')), known: true as const },
    add('a new object', on('throw new Own("new");')),
    add('null, caught as itself', ['try {', ...on('throw none;').map((l) => `    ${l}`), '} catch (NullPointerException e) {', '    System.out.println("npe " + e.getStackTrace()[0]);', '}']),
    add('null, a catch block that does not fit', ['try {', ...on('throw none;').map((l) => `    ${l}`), '} catch (Own e) {', '    System.out.println("own");', '} finally {', '    System.out.println("inner finally");', '}']),
    add('again in a catch', ['try {', '    none.toString();', '} catch (RuntimeException e) {', '    System.out.println("again");', '    throw e;', '}']),
    add('null in a catch', ['try {', ...on('throw some;').map((l) => `    ${l}`), '} catch (Own e) {', '    e = null;', '    throw e;', '}']),
    add('null in a synchronized block', ['synchronized (some) {', ...on('throw none;').map((l) => `    ${l}`), '}']),
  ]
}

/** Programs that nobody has looked at. The same seed gives the same programs. */
export function randomPrograms(seed: number, count: number): Omit<Program, 'main'>[] {
  let state = (seed * 2654435761) >>> 0
  const next = (n: number) => { state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) >>> 0; return state % n }
  const pick = <T>(list: readonly T[]) => list[next(list.length)]
  let parts = 0
  const say = (value: string) => (next(2) ? `Kit.say("p${++parts}", ${value})` : value)
  const things = ['a', 'b', 'none']
  const thing = (depth = 0): string => { const base = say(pick(things)); return depth < 2 && next(3) === 0 ? `${base}.next` : base }
  const index = () => say(pick(['0', '1', '1', '2', '-1']))
  const strings = () => pick(['words', 'words', 'noWords', 'a.names', 'none.names', 'grid[1]', 'grid[0]'])
  const longValue = (depth = 0): string => pick([() => `${next(9)}L`, () => say(`${next(9)}L`), () => `${thing()}.j`, () => (depth < 2 ? `(${thing()}.j = ${longValue(depth + 1)})` : '1L'), () => 'Kit.<Long>boom("x")'])()
  const text = (depth = 0): string => pick([() => `"${next(99)}"`, () => say(`"${next(99)}"`), () => 'null', () => (depth < 2 ? `(${strings()}[${index()}] = ${text(depth + 1)})` : '"z"'), () => (depth < 2 ? `(${thing()}.t = ${text(depth + 1)})` : '"y"')])()
  const line = () => pick([
    () => `${thing()}.j ${pick(['=', '=', '+=', '*='])} ${longValue()};`,
    () => `${thing()}.d ${pick(['=', '-='])} ${longValue()};`,
    () => `${thing()}.i${pick(['++', '--'])};`,
    () => `${thing()}.t ${pick(['=', '+='])} ${text()};`,
    () => `${strings()}[${index()}] ${pick(['=', '=', '+='])} ${text()};`,
    () => `${pick(['numbers', 'noNumbers'])}[${index()}] ${pick(['=', '+='])} ${longValue()};`,
    () => `${pick(['objects', 'noObjects'])}[${index()}] = ${pick(['null', '"s"', 'words', '3', 'new Thing()'])};`,
    () => `${thing()}.next = ${pick(['a', 'b', 'null', 'new Thing()'])};`,
    () => `${pick(['grid', 'noGrid'])}[${index()}] = ${pick(['words', 'null', 'new String[] {"n", null}'])};`,
  ])()
  return Array.from({ length: count }, (_, n) => {
    parts = 0
    const lines = Array.from({ length: 8 }, (_, i) => {
      const own = line()
      // The last one is not caught, so it can end the program.
      return i === 7 ? [own] : ['try {', `    ${own}`, `} catch (RuntimeException e) {`, `    System.out.println("${i} " + e + " " + e.getStackTrace()[0]);`, '}']
    }).flat()
    return program('random', `${seed}-${n}`, lines, {
      setup: ['Thing a = new Thing();', 'Thing b = new Thing();', 'Thing none;', 'String[] words = {"w", null};', 'String[] noWords;', 'long[] numbers = {1, 2};', 'long[] noNumbers;', 'Object[] objects = new String[2];', 'Object[] noObjects;', 'String[][] grid = {null, {"g", "h"}};', 'String[][] noGrid;'],
      after: ['a.j', 'a.d', 'a.i', 'a.t', 'b.j', 'b.d', 'b.i', 'b.t', 'a.next == b', 'words', 'numbers[0]', 'numbers[1]', 'objects', 'grid'],
    })
  })
}

const named = (list: Omit<Program, 'main'>[]): Program[] => list.map((p, i) => {
  const main = `P${String(i + 1).padStart(4, '0')}`
  return { ...p, main, code: p.code.replaceAll('MAIN', main) }
})
export const programs = (seed: number, random: number) => named([...fieldPrograms(), ...specialPrograms(), ...arrayPrograms(), ...mixedPrograms(), ...linePrograms(), ...otherNulls(), ...callPrograms(), ...throwPrograms(), ...randomPrograms(seed, random)])

/** Programs that are compiled together. Each one has its own class with a `main`. */
export const batches = (list: Program[], size = 40): { files: Files; list: Program[] }[] =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size)).map((part) => ({ list: part, files: { 'Kit.java': KIT, ...Object.fromEntries(part.map((p) => [`${p.main}.java`, p.code])) } }))
