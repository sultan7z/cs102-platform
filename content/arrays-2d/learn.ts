import { java, type Lesson, type Question, type Trace } from '../types.ts'

export const lesson: Lesson = {
  intro: {
    en: 'A 2D array is an array whose elements are arrays. Think of a table: the first index picks the row, the second picks the column. Most exam mistakes come from mixing up the two.',
    ar: 'المصفوفة الثنائية هي مصفوفة عناصرها مصفوفات. تخيّل جدولًا: الرقم الأول يختار الصف والثاني يختار العمود. أغلب أخطاء الاختبار تأتي من الخلط بينهما.',
  },
  sections: [
    {
      title: 'Declare and create',
      body: {
        en: '`new int[2][3]` makes 2 rows with 3 columns each, filled with 0. When you know the values, list the rows inside braces.',
        ar: 'تنشئ `new int[2][3]` صفين في كل منهما 3 أعمدة، وكلها مملوءة بالقيمة 0. إذا كنت تعرف القيم فاكتب الصفوف داخل أقواس `{}`.',
      },
      code: java`
int[][] empty = new int[2][3];
int[][] marks = {
    {90, 75, 60},
    {82, 88, 95}
};
System.out.println(empty[1][2]);
System.out.println(marks[1][0]);
`,
    },
    {
      title: 'Row count and column count',
      body: {
        en: '`marks.length` is the number of rows. `marks[r].length` is the number of columns in row `r`. Rows can have different lengths, so ask each row for its own length.',
        ar: 'تعطي `marks.length` عدد الصفوف. وتعطي `marks[r].length` عدد الأعمدة في الصف `r`. قد تختلف أطوال الصفوف، لذلك اسأل كل صف عن طوله.',
      },
      code: java`
int[][] steps = {{1}, {2, 3}, {4, 5, 6}};
System.out.println(steps.length);
System.out.println(steps[0].length);
System.out.println(steps[2].length);
`,
    },
    {
      title: 'Visit every element',
      body: {
        en: 'Use a loop inside a loop. The outer loop picks a row, and the inner loop runs completely for that row. Swap the loops to go column by column.',
        ar: 'استخدم حلقة داخل حلقة. الحلقة الخارجية تختار الصف، والداخلية تعمل كاملة لذلك الصف. بدّل ترتيب الحلقتين لتتحرك عمودًا عمودًا.',
      },
      code: java`
int[][] grid = {{1, 2, 3}, {4, 5, 6}};
for (int r = 0; r < grid.length; r++) {
    for (int c = 0; c < grid[r].length; c++) {
        System.out.print(grid[r][c] + " ");
    }
    System.out.println();
}
`,
    },
    {
      title: 'A row is a real array',
      body: {
        en: '`grid[0]` is an `int[]`. You can store it, pass it to a method or use a for-each loop on it. Changing it changes the table.',
        ar: 'القيمة `grid[0]` من نوع `int[]`. يمكنك تخزينها أو تمريرها إلى دالة أو المرور عليها بحلقة for-each. وتغييرها يغيّر الجدول.',
      },
      code: java`
int[][] grid = {{1, 2}, {3, 4}};
int[] first = grid[0];
first[1] = 99;
System.out.println(grid[0][1]);
`,
    },
  ],
  example: {
    title: 'Student averages and the hardest test',
    files: {
      'Main.java': java`
public class Main {
    static double rowAverage(int[] row) {
        int sum = 0;
        for (int mark : row) {
            sum += mark;
        }
        return (double) sum / row.length;
    }

    static int columnSum(int[][] marks, int col) {
        int sum = 0;
        for (int r = 0; r < marks.length; r++) {
            sum += marks[r][col];
        }
        return sum;
    }

    public static void main(String[] args) {
        int[][] marks = {
            {90, 60, 75},
            {80, 50, 95}
        };
        for (int r = 0; r < marks.length; r++) {
            System.out.println("Student " + r + ": "
                    + rowAverage(marks[r]));
        }
        int hardest = 0;
        for (int c = 1; c < marks[0].length; c++) {
            if (columnSum(marks, c)
                    < columnSum(marks, hardest)) {
                hardest = c;
            }
        }
        System.out.println("Hardest test: " + hardest);
    }
}
`,
    },
    notes: {
      en: 'A student is a row, so `marks[r]` can go straight into `rowAverage`. A test is a column, and Java has no column object, so `columnSum` visits every row and keeps `col` fixed.',
      ar: 'الطالب هو صف، لذلك نمرر `marks[r]` مباشرة إلى `rowAverage`. والاختبار هو عمود، ولا يوجد في Java كائن للعمود، لذلك تمر `columnSum` على كل الصفوف مع تثبيت `col`.',
    },
  },
  mistakes: [
    {
      wrong: java`
int[][] grid = new int[2][3];
for (int r = 0; r < grid[0].length; r++) {
    for (int c = 0; c < grid.length; c++) {
        grid[r][c] = r + c;
    }
}
`,
      right: java`
int[][] grid = new int[2][3];
for (int r = 0; r < grid.length; r++) {
    for (int c = 0; c < grid[r].length; c++) {
        grid[r][c] = r + c;
    }
}
`,
      result: 'crashes',
      why: {
        en: '`grid.length` counts rows. Here the limits are swapped, so `r` reaches 2 in a table that only has rows 0 and 1.',
        ar: 'تعطي `grid.length` عدد الصفوف. الحدود هنا معكوسة، لذلك تصل `r` إلى 2 في جدول فيه الصفان 0 و1 فقط.',
      },
    },
    {
      wrong: java`
int[][] grid = {{1, 2, 3}, {4, 5, 6}};
int sum = 0;
for (int r = 0; r < grid.length; r++) {
    sum = 0;
    for (int c = 0; c < grid[r].length; c++) {
        sum += grid[r][c];
    }
}
System.out.println(sum);
`,
      right: java`
int[][] grid = {{1, 2, 3}, {4, 5, 6}};
int sum = 0;
for (int r = 0; r < grid.length; r++) {
    for (int c = 0; c < grid[r].length; c++) {
        sum += grid[r][c];
    }
}
System.out.println(sum);
`,
      result: 'wrong output',
      why: {
        en: 'Resetting `sum` inside the outer loop keeps only the last row. For a total of the whole table, set it once before both loops. For a row sum, reset it for each row.',
        ar: 'إعادة `sum` إلى صفر داخل الحلقة الخارجية تُبقي الصف الأخير فقط. لمجموع الجدول كله ضعها مرة واحدة قبل الحلقتين. ولمجموع كل صف أعدها مع كل صف.',
      },
    },
    {
      wrong: java`
int[][] a = {{1, 2}, {3, 4}};
int[][] copy = a.clone();
copy[0][0] = 99;
System.out.println(a[0][0]);
`,
      right: java`
int[][] a = {{1, 2}, {3, 4}};
int[][] copy = new int[a.length][];
for (int r = 0; r < a.length; r++) {
    copy[r] = a[r].clone();
}
copy[0][0] = 99;
System.out.println(a[0][0]);
`,
      result: 'wrong output',
      why: {
        en: '`a.clone()` copies only the outer array. Both tables still share the same rows. Copy each row to get a separate table.',
        ar: 'تنسخ `a.clone()` المصفوفة الخارجية فقط، ويبقى الجدولان مشتركين في الصفوف نفسها. انسخ كل صف لتحصل على جدول مستقل.',
      },
    },
  ],
  check: [
    {
      id: 'c1',
      prompt: 'What does this print?',
      code: java`
int[][] a = {{5, 6, 7}, {8, 9, 10}};
System.out.println(a[1][0] + " " + a.length);
`,
      options: ['6 2', '8 2', '8 3', '6 3'],
      answer: 1,
      proof: 'output',
      why: {
        en: '`a[1][0]` is row 1, column 0, which is 8. `a.length` counts rows, and there are 2.',
        ar: 'القيمة `a[1][0]` هي الصف 1 والعمود 0، أي 8. وتعد `a.length` الصفوف وعددها 2.',
      },
    },
    {
      id: 'c2',
      prompt: 'Which loop header visits every column of row r, even when rows have different lengths?',
      options: ['for (int c = 0; c < a.length; c++)', 'for (int c = 0; c < a[0].length; c++)', 'for (int c = 0; c < a[r].length; c++)', 'for (int c = 0; c <= a[r].length; c++)'],
      answer: 2,
      why: {
        en: '`a[r].length` asks this exact row for its length. `a[0].length` is right only when all rows are equally long, and `<=` goes one step too far.',
        ar: 'تسأل `a[r].length` هذا الصف نفسه عن طوله. أما `a[0].length` فصحيحة فقط إذا تساوت الصفوف، و`<=` تتجاوز الحد بخطوة.',
      },
    },
    {
      id: 'c3',
      prompt: 'What does this print?',
      code: java`
int[][] a = {{1, 2}, {3, 4}};
int[] row = a[1];
row[0] = 7;
System.out.println(a[1][0] + a[0][1]);
`,
      options: ['5', '9', '72', '8'],
      answer: 1,
      proof: 'output',
      why: {
        en: '`row` is the same array as `a[1]`, so `a[1][0]` is now 7. `a[0][1]` is 2. Both are `int`, so `+` gives 9.',
        ar: 'المتغير `row` هو نفس المصفوفة `a[1]`، لذلك أصبحت `a[1][0]` بقيمة 7. وقيمة `a[0][1]` هي 2. كلاهما `int`، لذلك تعطي `+` الناتج 9.',
      },
    },
  ],
}

export const quiz: Question[] = [
  {
    id: 'q1',
    prompt: 'How many int values can new int[4][5] hold?',
    options: ['9', '20', '4', '5'],
    answer: 1,
    why: { en: '4 rows with 5 columns each: 4 * 5 = 20.', ar: '4 صفوف في كل منها 5 أعمدة: 4 * 5 = 20.' },
  },
  {
    id: 'q2',
    prompt: 'What does this print?',
    code: java`
int[][] a = new int[3][];
a[0] = new int[] {1, 2};
System.out.println(a[0].length + " " + a[1]);
`,
    options: ['2 0', '2 null', '0 null', 'It crashes'],
    answer: 1,
    proof: 'output',
    why: {
      en: '`new int[3][]` creates 3 row slots but no rows, so each slot starts as `null`. Only row 0 was filled.',
      ar: 'تنشئ `new int[3][]` ثلاثة أماكن للصفوف بدون صفوف، لذلك يبدأ كل مكان بالقيمة `null`. وقد ملأنا الصف 0 فقط.',
    },
  },
  {
    id: 'q3',
    prompt: 'What happens when this runs?',
    code: java`
int[][] a = new int[2][];
a[0][0] = 5;
System.out.println(a[0][0]);
`,
    options: ['It prints 5', 'It prints 0', 'NullPointerException', 'It does not compile'],
    answer: 2,
    proof: 'crashes',
    why: {
      en: 'The rows were never created. `a[0]` is `null`, so there is no element 0 inside it.',
      ar: 'لم تُنشأ الصفوف. قيمة `a[0]` هي `null`، لذلك لا يوجد عنصر رقم 0 داخلها.',
    },
  },
  {
    id: 'q4',
    prompt: 'What does this print?',
    code: java`
int[][] a = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
int sum = 0;
for (int i = 0; i < a.length; i++) {
    sum += a[i][a.length - 1 - i];
}
System.out.println(sum);
`,
    options: ['15', '12', '18', '45'],
    answer: 0,
    proof: 'output',
    why: {
      en: 'The column goes 2, 1, 0 while the row goes 0, 1, 2. That is the other diagonal: 3 + 5 + 7 = 15.',
      ar: 'يتحرك العمود 2 ثم 1 ثم 0 بينما تتحرك `i` من 0 إلى 2. هذا هو القطر الآخر: 3 + 5 + 7 = 15.',
    },
  },
  {
    id: 'q5',
    prompt: 'What does this print?',
    code: java`
int[][] a = {{1, 2}, {3, 4}, {5, 6}};
for (int c = 0; c < a[0].length; c++) {
    int sum = 0;
    for (int r = 0; r < a.length; r++) {
        sum += a[r][c];
    }
    System.out.print(sum + " ");
}
`,
    options: ['3 7 11', '9 12', '6 15', '21'],
    answer: 1,
    proof: 'output',
    why: {
      en: 'The outer loop holds the column still, so these are column sums: 1 + 3 + 5 = 9 and 2 + 4 + 6 = 12.',
      ar: 'تثبّت الحلقة الخارجية العمود `c`، لذلك هذه مجاميع الأعمدة: 1 + 3 + 5 = 9 و2 + 4 + 6 = 12.',
    },
  },
  {
    id: 'q6',
    prompt: 'Which method header accepts a table of double values and returns one row?',
    options: ['static double row(double[][] t, int r)', 'static double[] row(double[][] t, int r)', 'static double[][] row(double[] t, int r)', 'static void row(double[][] t, int r)'],
    answer: 1,
    why: {
      en: 'The table is `double[][]`. One row is a normal array, so the return type is `double[]`.',
      ar: 'الجدول من نوع `double[][]`. والصف الواحد مصفوفة عادية، لذلك نوع الإرجاع `double[]`.',
    },
  },
  {
    id: 'q7',
    prompt: 'What does this print?',
    code: java`
String[][] seats = new String[2][2];
seats[0][1] = "Sara";
int empty = 0;
for (String[] row : seats) {
    for (String s : row) {
        if (s == null) {
            empty++;
        }
    }
}
System.out.println(empty);
`,
    options: ['4', '3', '1', '0'],
    answer: 1,
    proof: 'output',
    why: {
      en: 'New object arrays are filled with `null`. One of the 4 seats was set, so 3 are still `null`. Comparing with `null` is a correct use of `==`.',
      ar: 'تُملأ مصفوفات الكائنات الجديدة بالقيمة `null`. عُيّن مقعد واحد من 4، لذلك بقيت 3 بقيمة `null`. والمقارنة مع `null` استخدام صحيح لـ `==`.',
    },
  },
]

export const traces: Trace[] = [
  {
    id: 't1',
    title: 'Row by row',
    level: 'easy',
    files: {
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        int[][] a = {{3, 1}, {4, 2}};
        for (int r = 0; r < a.length; r++) {
            int sum = 0;
            for (int c = 0; c < a[r].length; c++) {
                sum += a[r][c];
            }
            System.out.println(r + ":" + sum);
        }
        System.out.println(a[1][0] - a[0][1]);
    }
}
`,
    },
    steps: [
      { line: 'int[][] a = {{3, 1}, {4, 2}};', say: { en: 'Row 0 is {3, 1} and row 1 is {4, 2}.', ar: 'الصف 0 هو {3, 1} والصف 1 هو {4, 2}.' } },
      { line: 'int sum = 0;', say: { en: 'Each row starts with a fresh `sum` of 0.', ar: 'يبدأ كل صف مع `sum` جديدة بقيمة 0.' } },
      { line: 'println(r + ":" + sum)', say: { en: 'Row 0: 3 + 1 = 4.', ar: 'الصف 0: 3 + 1 = 4.' } },
      { line: 'int sum = 0;', say: { en: '`r` is now 1, and `sum` is 0 again.', ar: 'أصبحت `r` بقيمة 1، وعادت `sum` إلى 0.' } },
      { line: 'println(r + ":" + sum)', say: { en: 'Row 1: 4 + 2 = 6.', ar: 'الصف 1: 4 + 2 = 6.' } },
      { line: 'a[1][0] - a[0][1]', say: { en: 'Row 1 column 0 is 4. Row 0 column 1 is 1. 4 - 1 = 3.', ar: 'الصف 1 العمود 0 هو 4. والصف 0 العمود 1 هو 1. إذن 4 - 1 = 3.' } },
    ],
  },
  {
    id: 't2',
    title: 'Rows of different lengths',
    level: 'medium',
    files: {
      'Main.java': java`
public class Main {
    public static void main(String[] args) {
        int[][] t = new int[3][];
        for (int r = 0; r < t.length; r++) {
            t[r] = new int[r + 1];
            t[r][r] = r * 10;
        }
        for (int[] row : t) {
            System.out.print(row.length + "| ");
            for (int v : row) {
                System.out.print(v + " ");
            }
            System.out.println();
        }
    }
}
`,
    },
    steps: [
      { line: 'new int[3][];', say: { en: 'Three empty slots for rows. No row exists yet.', ar: 'ثلاثة أماكن فارغة للصفوف. لا يوجد أي صف بعد.' } },
      { line: 't[r] = new int[r + 1];', say: { en: 'Row 0 gets 1 column.', ar: 'يحصل الصف 0 على عمود واحد.' } },
      { line: 't[r][r] = r * 10;', say: { en: 'Its last element becomes 0 * 10 = 0.', ar: 'يصبح آخر عنصر فيه 0 * 10 = 0.' } },
      { line: 't[r][r] = r * 10;', say: { en: 'Row 1 has 2 columns: 0 and 1 * 10 = 10.', ar: 'الصف 1 فيه عمودان: 0 و 1 * 10 = 10.' } },
      { line: 't[r][r] = r * 10;', say: { en: 'Row 2 has 3 columns: 0, 0 and 20.', ar: 'الصف 2 فيه 3 أعمدة: 0 و0 و20.' } },
      { line: 'print(row.length', say: { en: 'First row: length 1. `print` stays on the same line.', ar: 'الصف الأول: الطول 1. وتبقى `print` على السطر نفسه.' } },
      { line: 'System.out.println();', say: { en: 'After its single value, `println()` ends the line.', ar: 'بعد قيمته الوحيدة تنهي `println()` السطر.' } },
      { line: 'System.out.println();', say: { en: 'Second row: length 2, values 0 and 10.', ar: 'الصف الثاني: الطول 2 والقيمتان 0 و10.' } },
      { line: 'System.out.println();', say: { en: 'Third row: length 3, values 0, 0 and 20.', ar: 'الصف الثالث: الطول 3 والقيم 0 و0 و20.' } },
    ],
  },
  {
    id: 't3',
    title: 'Swapping with a transpose',
    level: 'medium',
    files: {
      'Main.java': java`
public class Main {
    static int[][] flip(int[][] a) {
        int[][] b = new int[a[0].length][a.length];
        for (int r = 0; r < a.length; r++) {
            for (int c = 0; c < a[0].length; c++) {
                b[c][r] = a[r][c];
            }
        }
        return b;
    }

    public static void main(String[] args) {
        int[][] a = {{1, 2, 3}, {4, 5, 6}};
        int[][] b = flip(a);
        System.out.println(b.length + "x" + b[0].length);
        System.out.println(b[2][0] + " " + b[0][1]);
        b[0][0] = 50;
        System.out.println(a[0][0]);
    }
}
`,
    },
    steps: [
      { line: 'int[][] b = new int[a[0].length][a.length];', say: { en: '`a` is 2 by 3, so `b` is created 3 by 2.', ar: 'المصفوفة `a` أبعادها 2 في 3، لذلك تُنشأ `b` بأبعاد 3 في 2.' } },
      { line: 'b[c][r] = a[r][c];', say: { en: 'Each value moves to the swapped position. Row 0 of `a` becomes column 0 of `b`.', ar: 'تنتقل كل قيمة إلى الموقع المعكوس. الصف 0 في `a` يصبح العمود 0 في `b`.' } },
      { line: 'return b;', say: { en: '`b` is now {{1, 4}, {2, 5}, {3, 6}}.', ar: 'أصبحت `b` هي {{1, 4}, {2, 5}, {3, 6}}.' } },
      { line: 'b.length + "x"', say: { en: '3 rows, 2 columns.', ar: '3 صفوف وعمودان.' } },
      { line: 'b[2][0] + " "', say: { en: '`b[2][0]` is `a[0][2]`, which is 3. `b[0][1]` is `a[1][0]`, which is 4.', ar: 'القيمة `b[2][0]` هي `a[0][2]` أي 3. والقيمة `b[0][1]` هي `a[1][0]` أي 4.' } },
      { line: 'b[0][0] = 50;', say: { en: '`b` is a new table with its own rows.', ar: 'المصفوفة `b` جدول جديد له صفوفه الخاصة.' } },
      { line: 'println(a[0][0])', say: { en: '`a` did not change, so this is still 1.', ar: 'لم تتغير `a`، لذلك ما زالت القيمة 1.' } },
    ],
  },
  {
    id: 't4',
    title: 'Two rows, one array',
    level: 'exam',
    files: {
      'Main.java': java`
public class Main {
    static void bump(int[] row) {
        for (int i = 0; i < row.length; i++) {
            row[i]++;
        }
    }

    public static void main(String[] args) {
        int[] line = {1, 2};
        int[][] g = {line, line, {1, 2}};
        bump(g[0]);
        System.out.println(g[1][0] + " " + g[2][0]);
        g[1] = new int[] {8, 9};
        bump(g[1]);
        System.out.println(line[1] + " " + g[1][1]);
        System.out.println(g[0] == line);
        System.out.println(g[0] == g[1]);
    }
}
`,
    },
    steps: [
      { line: 'int[][] g = {line, line, {1, 2}};', say: { en: 'Rows 0 and 1 are the same array object. Row 2 looks equal but is separate.', ar: 'الصفان 0 و1 هما كائن المصفوفة نفسه `line`. والصف 2 يبدو مساويًا لكنه مستقل.' } },
      { line: 'row[i]++;', say: { en: '`bump` changes the shared array to {2, 3}.', ar: 'تغيّر `bump` المصفوفة المشتركة إلى {2, 3}.' } },
      { line: 'g[1][0] + " " + g[2][0]', say: { en: 'Row 1 shows the change: 2. Row 2 still has 1.', ar: 'يظهر التغيير في الصف 1: القيمة 2. وما زال الصف 2 فيه 1. راجع `g[1][0]` و`g[2][0]`.' } },
      { line: 'g[1] = new int[] {8, 9};', say: { en: 'Row 1 now refers to a new array. `line` and row 0 are not affected.', ar: 'يشير الصف 1 الآن إلى مصفوفة جديدة. ولا يتأثر `line` ولا الصف 0.' } },
      { line: 'row[i]++;', say: { en: 'The new array becomes {9, 10}.', ar: 'تصبح المصفوفة الجديدة {9, 10} بعد `row[i]++`.' } },
      { line: 'line[1] + " " + g[1][1]', say: { en: '`line` is still {2, 3}, so this prints 3 and then 10.', ar: 'ما زالت `line` هي {2, 3}، لذلك يُطبع 3 ثم 10.' } },
      { line: 'println(g[0] == line)', say: { en: 'Same object, so true.', ar: 'الكائن نفسه، لذلك `true`.' } },
      { line: 'println(g[0] == g[1])', say: { en: 'Different objects now, so false.', ar: 'أصبحا كائنين مختلفين، لذلك `false`.' } },
    ],
  },
  {
    id: 't5',
    title: 'Search that stops early',
    level: 'exam',
    files: {
      'Main.java': java`
public class Main {
    static int looks = 0;

    static String find(int[][] a, int key) {
        for (int r = 0; r < a.length; r++) {
            for (int c = 0; c < a[r].length; c++) {
                looks++;
                if (a[r][c] > key) {
                    break;
                }
                if (a[r][c] == key) {
                    return r + "," + c;
                }
            }
        }
        return "none";
    }

    public static void main(String[] args) {
        int[][] a = {{2, 9, 4}, {5}, {1, 4, 6}};
        System.out.println(find(a, 4));
        System.out.println(looks);
        System.out.println(find(a, 0));
        System.out.println(looks);
    }
}
`,
    },
    steps: [
      { line: 'looks++;', say: { en: 'Row 0: looks at 2. It is not above 4 and not equal to 4.', ar: 'الصف 0: ننظر إلى 2. ليست أكبر من 4 ولا تساوي 4. أصبحت `looks` بقيمة 1.' } },
      { line: 'break;', say: { en: 'Looks at 9, which is above 4. `break` leaves the inner loop only, so the 4 in row 0 is never checked.', ar: 'ننظر إلى 9 وهي أكبر من 4. تخرج `break` من الحلقة الداخلية فقط، لذلك لا نفحص 4 الموجودة في الصف 0.' } },
      { line: 'break;', say: { en: 'Row 1: 5 is above 4, so `break` again. That is 3 looks.', ar: 'الصف 1: القيمة 5 أكبر من 4، فتعمل `break` مرة أخرى. هذه 3 نظرات.' } },
      { line: 'return r + "," + c;', say: { en: 'Row 2: looks at 1, then finds 4 at column 1. `return` leaves the whole method.', ar: 'الصف 2: ننظر إلى 1 ثم نجد 4 في العمود 1. تخرج `return` من الدالة كلها.' } },
      { line: 'println(looks);', nth: 1, say: { en: 'Total looks: 2 in row 0, 1 in row 1 and 2 in row 2. That is 5.', ar: 'مجموع النظرات: 2 في الصف 0، و1 في الصف 1، و2 في الصف 2. إذن `looks` تساوي 5.' } },
      { line: 'break;', say: { en: 'Searching for 0: every row starts with a bigger number, so each row stops after one look.', ar: 'البحث عن 0: كل صف يبدأ بعدد أكبر، لذلك تعمل `break` بعد نظرة واحدة في كل صف.' } },
      { line: 'return "none";', say: { en: 'Nothing was found.', ar: 'لم نجد القيمة، لذلك ترجع الدالة `"none"`.' } },
      { line: 'println(looks);', nth: 2, say: { en: '`looks` is static, so it kept its value: 5 + 3 = 8.', ar: 'المتغير `looks` ثابت الانتماء للصنف (static)، لذلك احتفظ بقيمته: 5 + 3 = 8.' } },
    ],
  },
]
