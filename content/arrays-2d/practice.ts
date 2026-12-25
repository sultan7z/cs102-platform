import { java, program, type Bug, type Problem } from '../types.ts'

const ARRAYS = 'import java.util.Arrays;'

const totalDemo = java`
int[][] t = {{1, 2, 3}, {4, 5, 6}};
System.out.println(total(t));
`
const columnDemo = java`
int[][] t = {{1, 2, 3}, {4, 5, 6}};
System.out.println(Arrays.toString(column(t, 1)));
`
const tableDemo = java`
System.out.println(Arrays.deepToString(table(3)));
`
const bestDemo = java`
int[][] t = {{5, 5}, {9, 3}, {1, 2}};
System.out.println(bestRow(t));
`
const transposeDemo = java`
int[][] t = {{1, 2, 3}, {4, 5, 6}};
System.out.println(Arrays.deepToString(transpose(t)));
`
const symmetricDemo = java`
int[][] t = {{1, 7}, {7, 2}};
System.out.println(isSymmetric(t));
`
const minesDemo = java`
boolean[][] mines = {
    {true, false, false},
    {false, false, true}
};
System.out.println(around(mines, 0, 1));
`
const magicDemo = java`
int[][] t = {{2, 7, 6}, {9, 5, 1}, {4, 3, 8}};
System.out.println(isMagic(t));
`

export const problems: Problem[] = [
  {
    id: 'p1',
    title: 'Total of a table',
    level: 'easy',
    prompt: 'Complete `total`. It returns the sum of every value in the table. Rows can have different lengths, and a row can be empty.',
    starter: program(java`
static int total(int[][] t) {
    return 0;
}
`, totalDemo),
    solution: program(java`
static int total(int[][] t) {
    int sum = 0;
    for (int r = 0; r < t.length; r++) {
        for (int c = 0; c < t[r].length; c++) {
            sum += t[r][c];
        }
    }
    return sum;
}
`, totalDemo),
    tests: [
      { name: 'Two rows, three columns', code: java`
System.out.println(Main.total(new int[][] {{1, 2, 3}, {4, 5, 6}}));
` },
      { name: 'More rows than columns', code: java`
System.out.println(Main.total(new int[][] {{1}, {2}, {3}}));
` },
      { name: 'Rows of different lengths', code: java`
System.out.println(Main.total(new int[][] {{5}, {}, {1, 1, 1}}));
` },
    ],
    hints: [
      { en: 'You need a loop inside a loop, and one variable for the sum.', ar: 'تحتاج إلى حلقة داخل حلقة ومتغير واحد للمجموع.' },
      { en: '`t.length` counts rows. `t[r].length` counts the columns of row `r`.', ar: 'تعد `t.length` الصفوف. وتعد `t[r].length` أعمدة الصف `r`.' },
      { en: 'Set `sum` to 0 once, before both loops.', ar: 'اجعل `sum` تساوي 0 مرة واحدة قبل الحلقتين.' },
    ],
    note: { en: 'Because the inner loop uses `t[r].length`, empty and uneven rows work without extra code. Two for-each loops work too.', ar: 'لأن الحلقة الداخلية تستخدم `t[r].length` تعمل الصفوف الفارغة والمختلفة بدون كود إضافي. ويمكن أيضًا استخدام حلقتي for-each.' },
  },
  {
    id: 'p2',
    title: 'Take out one column',
    level: 'easy',
    prompt: 'Complete `column`. It returns a new array with the values of column `c`, from top to bottom. Every row has that column.',
    starter: program(java`
static int[] column(int[][] t, int c) {
    return new int[0];
}
`, columnDemo, ARRAYS),
    solution: program(java`
static int[] column(int[][] t, int c) {
    int[] result = new int[t.length];
    for (int r = 0; r < t.length; r++) {
        result[r] = t[r][c];
    }
    return result;
}
`, columnDemo, ARRAYS),
    tests: [
      { name: 'Middle column', code: java`
int[][] t = {{1, 2, 3}, {4, 5, 6}};
System.out.println(Arrays.toString(Main.column(t, 1)));
` },
      { name: 'First and last column', code: java`
int[][] t = {{1, 2}, {3, 4}, {5, 6}};
System.out.println(Arrays.toString(Main.column(t, 0)));
System.out.println(Arrays.toString(Main.column(t, 1)));
` },
      { name: 'The table does not change', code: java`
int[][] t = {{1, 2}, {3, 4}};
Main.column(t, 0)[0] = 99;
System.out.println(t[0][0]);
` },
    ],
    hints: [
      { en: 'How many values does a column have? One for each row.', ar: 'كم قيمة في العمود؟ واحدة لكل صف، أي `t.length`.' },
      { en: 'Create `new int[t.length]` and fill it with one loop over the rows.', ar: 'أنشئ `new int[t.length]` واملأها بحلقة واحدة على الصفوف.' },
      { en: 'Keep the column fixed and change the row: `t[r][c]`.', ar: 'ثبّت العمود وغيّر الصف: `t[r][c]`.' },
    ],
    note: { en: 'A row is already an array, so `t[r]` is enough. A column has to be built.', ar: 'الصف مصفوفة جاهزة، لذلك تكفي `t[r]`. أما العمود فيجب بناؤه.' },
  },
  {
    id: 'p3',
    title: 'Multiplication table',
    level: 'easy',
    prompt: 'Complete `table`. It returns an `n` by `n` table where row 0 and column 0 stand for the number 1.\n\nFor `n = 3` the result is `{{1, 2, 3}, {2, 4, 6}, {3, 6, 9}}`.',
    starter: program(java`
static int[][] table(int n) {
    return new int[0][0];
}
`, tableDemo, ARRAYS),
    solution: program(java`
static int[][] table(int n) {
    int[][] result = new int[n][n];
    for (int r = 0; r < n; r++) {
        for (int c = 0; c < n; c++) {
            result[r][c] = (r + 1) * (c + 1);
        }
    }
    return result;
}
`, tableDemo, ARRAYS),
    tests: [
      { name: 'Size 3', code: java`
System.out.println(Arrays.deepToString(Main.table(3)));
` },
      { name: 'Size 1', code: java`
System.out.println(Arrays.deepToString(Main.table(1)));
` },
      { name: 'Last value of size 12', code: java`
System.out.println(Main.table(12)[11][11]);
` },
    ],
    hints: [
      { en: 'Create the table first with `new int[n][n]`, then fill it.', ar: 'أنشئ الجدول أولًا باستخدام `new int[n][n]` ثم املأه.' },
      { en: 'Row index 0 stands for 1, so the number of a row is `r + 1`.', ar: 'الصف 0 يمثل العدد 1، لذلك رقم الصف هو `r + 1`.' },
      { en: 'Each cell is `(r + 1) * (c + 1)`. The parentheses matter.', ar: 'كل خلية هي `(r + 1) * (c + 1)`. الأقواس مهمة.' },
    ],
    note: { en: 'Without parentheses, `r + 1 * c + 1` multiplies first and gives `r + c + 1`.', ar: 'بدون الأقواس تضرب `r + 1 * c + 1` أولًا فتعطي `r + c + 1`.' },
  },
  {
    id: 'p4',
    title: 'Best row',
    level: 'medium',
    prompt: 'Complete `bestRow`. It returns the index of the row with the largest sum. If two rows are equal, return the first one. Values can be negative.',
    starter: program(java`
static int bestRow(int[][] t) {
    return 0;
}
`, bestDemo),
    solution: program(java`
static int sum(int[] row) {
    int sum = 0;
    for (int value : row) {
        sum += value;
    }
    return sum;
}

static int bestRow(int[][] t) {
    int best = 0;
    for (int r = 1; r < t.length; r++) {
        if (sum(t[r]) > sum(t[best])) {
            best = r;
        }
    }
    return best;
}
`, bestDemo),
    tests: [
      { name: 'Best row in the middle', code: java`
System.out.println(Main.bestRow(new int[][] {{5, 5}, {9, 3}, {1, 2}}));
` },
      { name: 'Two equal rows', code: java`
System.out.println(Main.bestRow(new int[][] {{1, 1}, {4, 2}, {3, 3}}));
` },
      { name: 'Negative sums', code: java`
System.out.println(Main.bestRow(new int[][] {{-9}, {-4, -4}, {-2}}));
` },
    ],
    hints: [
      { en: 'Write a small helper that adds one row. A row is an `int[]`.', ar: 'اكتب دالة مساعدة تجمع صفًا واحدًا. الصف من نوع `int[]`.' },
      { en: 'Remember the index of the best row, not only its sum.', ar: 'تذكر رقم أفضل صف `best` وليس مجموعه فقط.' },
      { en: 'Start with row 0 and use `>`, not `>=`, so the first of two equal rows wins.', ar: 'ابدأ بالصف 0 واستخدم `>` وليس `>=` حتى يفوز الأول عند التساوي.' },
    ],
    note: { en: 'Splitting the work into `sum` and `bestRow` makes both easy to read and test.', ar: 'تقسيم العمل إلى `sum` و`bestRow` يجعل قراءة كل دالة واختبارها أسهل.' },
  },
  {
    id: 'p5',
    title: 'Turn rows into columns',
    level: 'medium',
    prompt: 'Complete `transpose`. It returns a new table where the rows of `t` become columns. All rows have the same length.\n\nA 2 by 3 table becomes 3 by 2.',
    starter: program(java`
static int[][] transpose(int[][] t) {
    return t;
}
`, transposeDemo, ARRAYS),
    solution: program(java`
static int[][] transpose(int[][] t) {
    int[][] result = new int[t[0].length][t.length];
    for (int r = 0; r < t.length; r++) {
        for (int c = 0; c < t[r].length; c++) {
            result[c][r] = t[r][c];
        }
    }
    return result;
}
`, transposeDemo, ARRAYS),
    tests: [
      { name: '2 by 3 becomes 3 by 2', code: java`
int[][] t = {{1, 2, 3}, {4, 5, 6}};
System.out.println(Arrays.deepToString(Main.transpose(t)));
` },
      { name: 'One row', code: java`
int[][] t = {{7, 8, 9}};
System.out.println(Arrays.deepToString(Main.transpose(t)));
` },
      { name: 'Square table, original unchanged', code: java`
int[][] t = {{1, 2}, {3, 4}};
System.out.println(Arrays.deepToString(Main.transpose(t)));
System.out.println(Arrays.deepToString(t));
` },
    ],
    hints: [
      { en: 'What size must the new table have? Swap the two sizes.', ar: 'ما حجم الجدول الجديد؟ بدّل عدد الصفوف مع عدد الأعمدة، أي `t[0].length` ثم `t.length`.' },
      { en: 'Loop over the old table in the normal way.', ar: 'مر على الجدول القديم `t` بالطريقة العادية.' },
      { en: 'The value at `t[r][c]` goes to `result[c][r]`.', ar: 'القيمة في `t[r][c]` تذهب إلى `result[c][r]`.' },
    ],
    note: { en: 'Swapping inside the same table works only for square tables, and needs care not to swap each pair twice.', ar: 'التبديل داخل الجدول `t` نفسه يعمل فقط مع الجداول المربعة، ويحتاج إلى الانتباه حتى لا تبدّل كل زوج مرتين.' },
  },
  {
    id: 'p6',
    title: 'Symmetric table',
    level: 'medium',
    prompt: 'Complete `isSymmetric`. It returns `true` when the table is square and every `t[r][c]` equals `t[c][r]`. A table that is not square returns `false` and must not crash.',
    starter: program(java`
static boolean isSymmetric(int[][] t) {
    return false;
}
`, symmetricDemo),
    solution: program(java`
static boolean isSymmetric(int[][] t) {
    for (int[] row : t) {
        if (row.length != t.length) {
            return false;
        }
    }
    for (int r = 0; r < t.length; r++) {
        for (int c = 0; c < r; c++) {
            if (t[r][c] != t[c][r]) {
                return false;
            }
        }
    }
    return true;
}
`, symmetricDemo),
    tests: [
      { name: 'Symmetric 3 by 3', code: java`
int[][] t = {{1, 2, 3}, {2, 5, 6}, {3, 6, 9}};
System.out.println(Main.isSymmetric(t));
` },
      { name: 'One value differs', code: java`
int[][] t = {{1, 2, 3}, {2, 5, 6}, {3, 7, 9}};
System.out.println(Main.isSymmetric(t));
` },
      { name: 'Not square', code: java`
System.out.println(Main.isSymmetric(new int[][] {{1, 2, 3}, {2, 1, 4}}));
System.out.println(Main.isSymmetric(new int[][] {{1}, {2}}));
` },
      { name: 'One cell', code: java`
System.out.println(Main.isSymmetric(new int[][] {{4}}));
` },
    ],
    hints: [
      { en: 'Check the shape first: every row must be as long as the number of rows.', ar: 'افحص الشكل أولًا: يجب أن يكون طول كل صف مساويًا لعدد الصفوف `t.length`.' },
      { en: 'Then look for one pair that is different. One is enough to return `false`.', ar: 'ثم ابحث عن زوج مختلف. واحد يكفي لإرجاع `false`.' },
      { en: 'It is enough to check cells below the diagonal, where `c < r`.', ar: 'يكفي فحص الخلايا تحت القطر حيث `c < r`.' },
    ],
    note: { en: 'The shape check comes first because `t[c][r]` can be outside a table that is not square.', ar: 'يأتي فحص الشكل أولًا لأن `t[c][r]` قد تكون خارج جدول غير مربع.' },
  },
  {
    id: 'p7',
    title: 'Mines around a cell',
    level: 'exam',
    prompt: 'Complete `around`. `mines[r][c]` is `true` where there is a mine. Return how many of the neighbours of cell (`r`, `c`) are mines. A cell has up to 8 neighbours, including diagonal ones. Do not count the cell itself, and do not go outside the table.',
    starter: program(java`
static int around(boolean[][] mines, int r, int c) {
    return 0;
}
`, minesDemo),
    solution: program(java`
static boolean isMine(boolean[][] mines, int r, int c) {
    return r >= 0 && r < mines.length
            && c >= 0 && c < mines[r].length
            && mines[r][c];
}

static int around(boolean[][] mines, int r, int c) {
    int count = 0;
    for (int row = r - 1; row <= r + 1; row++) {
        for (int col = c - 1; col <= c + 1; col++) {
            boolean self = row == r && col == c;
            if (!self && isMine(mines, row, col)) {
                count++;
            }
        }
    }
    return count;
}
`, minesDemo),
    tests: [
      { name: 'Cell in the middle', code: java`
boolean[][] m = {
    {true, true, false},
    {false, false, true},
    {true, false, true}
};
System.out.println(Main.around(m, 1, 1));
` },
      { name: 'Corners', code: java`
boolean[][] m = {
    {false, true, false},
    {true, true, false},
    {false, false, false}
};
System.out.println(Main.around(m, 0, 0));
System.out.println(Main.around(m, 2, 2));
` },
      { name: 'The cell itself is a mine', code: java`
boolean[][] m = {{true, false}, {false, false}};
System.out.println(Main.around(m, 0, 0));
System.out.println(Main.around(m, 1, 1));
` },
      { name: 'One row', code: java`
boolean[][] m = {{true, false, true, true}};
System.out.println(Main.around(m, 0, 1));
System.out.println(Main.around(m, 0, 3));
` },
    ],
    hints: [
      { en: 'Neighbours have rows from `r - 1` to `r + 1` and columns from `c - 1` to `c + 1`.', ar: 'صفوف الجيران من `r - 1` إلى `r + 1` وأعمدتها من `c - 1` إلى `c + 1`.' },
      { en: 'Before reading a cell, check that its row and column exist. A helper method keeps this tidy.', ar: 'قبل قراءة خلية تأكد أن صفها وعمودها موجودان. دالة مساعدة مثل `isMine` ترتب ذلك.' },
      { en: 'Skip the case where the row equals `r` and the column equals `c`.', ar: 'تجاوز الحالة التي يكون فيها الصف `r` والعمود `c` معًا.' },
    ],
    note: { en: 'The order of the conditions matters. `&&` stops at the first `false`, so `mines[r][c]` is read only when both indexes are valid.', ar: 'ترتيب الشروط مهم. تتوقف `&&` عند أول `false`، لذلك تُقرأ `mines[r][c]` فقط عندما يكون الموقعان صحيحين.' },
  },
  {
    id: 'p8',
    title: 'Magic square',
    level: 'exam',
    prompt: 'Complete `isMagic`. A square table is magic when every row, every column and both diagonals have the same sum. The table is always square with at least one row.',
    starter: program(java`
static boolean isMagic(int[][] t) {
    return false;
}
`, magicDemo),
    solution: program(java`
static boolean isMagic(int[][] t) {
    int n = t.length;
    int down = 0;
    int up = 0;
    for (int i = 0; i < n; i++) {
        down += t[i][i];
        up += t[i][n - 1 - i];
    }
    if (down != up) {
        return false;
    }
    for (int i = 0; i < n; i++) {
        int row = 0;
        int col = 0;
        for (int j = 0; j < n; j++) {
            row += t[i][j];
            col += t[j][i];
        }
        if (row != down || col != down) {
            return false;
        }
    }
    return true;
}
`, magicDemo),
    tests: [
      { name: 'A real magic square', code: java`
int[][] t = {{2, 7, 6}, {9, 5, 1}, {4, 3, 8}};
System.out.println(Main.isMagic(t));
` },
      { name: 'Only the columns are wrong', code: java`
int[][] t = {{1, 2, 3}, {2, 2, 2}, {1, 2, 3}};
System.out.println(Main.isMagic(t));
` },
      { name: 'Only the rows are wrong', code: java`
int[][] t = {{1, 2, 1}, {2, 2, 2}, {3, 2, 3}};
System.out.println(Main.isMagic(t));
` },
      { name: 'Only a diagonal is wrong', code: java`
int[][] t = {{1, 2, 3}, {2, 3, 1}, {3, 1, 2}};
System.out.println(Main.isMagic(t));
` },
      { name: 'One cell', code: java`
System.out.println(Main.isMagic(new int[][] {{5}}));
` },
    ],
    hints: [
      { en: 'Choose one sum as the target, for example the main diagonal, and compare everything with it.', ar: 'اختر مجموعًا واحدًا كهدف، مثل القطر الرئيسي `t[i][i]`، وقارن كل شيء به.' },
      { en: 'The second diagonal uses `t[i][n - 1 - i]`.', ar: 'القطر الثاني يستخدم `t[i][n - 1 - i]`.' },
      { en: 'One pair of loops can add row `i` with `t[i][j]` and column `i` with `t[j][i]` together.', ar: 'تستطيع حلقتان فقط جمع الصف `i` عبر `t[i][j]` والعمود `i` عبر `t[j][i]` معًا.' },
    ],
    note: { en: 'Reset `row` and `col` for every `i`. Forgetting this is the most common mistake here.', ar: 'أعد `row` و`col` إلى صفر مع كل `i`. نسيان ذلك هو أكثر خطأ شائع هنا.' },
  },
]

export const bugs: Bug[] = [
  {
    id: 'b1',
    title: 'Works only on square tables',
    level: 'easy',
    task: '`print` should show every value of the table.',
    files: { 'Main.java': java`
public class Main {
    static void print(int[][] t) {
        for (int r = 0; r < t.length; r++) {
            for (int c = 0; c < t.length; c++) {
                System.out.print(t[r][c] + " ");
            }
            System.out.println();
        }
    }

    public static void main(String[] args) {
        print(new int[][] {{1, 2, 3}, {4, 5, 6}});
    }
}
` },
    line: 'for (int c = 0; c < t.length; c++) {',
    fix: 'for (int c = 0; c < t[r].length; c++) {',
    result: 'wrong output',
    why: { en: '`t.length` is the number of rows. The inner loop needs the number of columns of this row, `t[r].length`.', ar: 'تعطي `t.length` عدد الصفوف. والحلقة الداخلية تحتاج إلى عدد أعمدة هذا الصف وهو `t[r].length`.' },
  },
  {
    id: 'b2',
    title: 'The other diagonal',
    level: 'medium',
    task: 'The program should add the values from the top right corner to the bottom left corner.',
    files: { 'Main.java': java`
public class Main {
    static int diagonal(int[][] t) {
        int sum = 0;
        for (int i = 0; i < t.length; i++) {
            sum += t[i][t.length - i];
        }
        return sum;
    }

    public static void main(String[] args) {
        int[][] t = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
        System.out.println(diagonal(t));
    }
}
` },
    line: 'sum += t[i][t.length - i];',
    fix: 'sum += t[i][t.length - 1 - i];',
    result: 'crashes',
    why: { en: 'When `i` is 0, the column is 3, but the last column is 2. The last index is always `length - 1`.', ar: 'عندما تكون `i` صفرًا يصبح العمود 3، لكن آخر عمود هو 2. آخر موقع هو دائمًا `length - 1`.' },
  },
  {
    id: 'b3',
    title: 'Rows that do not exist',
    level: 'easy',
    task: 'The program should create a 3 by 2 table and set one value.',
    files: { 'Main.java': java`
public class Main {
    static int[][] create(int rows) {
        int[][] t = new int[rows][];
        return t;
    }

    public static void main(String[] args) {
        int[][] t = create(3);
        t[1][0] = 5;
        System.out.println(t[1][0] + t[2][1]);
    }
}
` },
    line: 'int[][] t = new int[rows][];',
    fix: 'int[][] t = new int[rows][2];',
    result: 'crashes',
    why: { en: '`new int[rows][]` makes empty slots that hold `null`. The crash appears in `main`, but the cause is here, where the columns were left out.', ar: 'تنشئ `new int[rows][]` أماكن فارغة قيمتها `null`. يظهر التوقف في `main` لكن السبب هنا حيث لم يُحدد عدد الأعمدة.' },
  },
  {
    id: 'b4',
    title: 'The coldest day is wrong',
    level: 'exam',
    task: '`lowest` should return the lowest temperature in the table.',
    files: { 'Main.java': java`
public class Main {
    static int lowest(int[][] temps) {
        int low = 0;
        for (int[] week : temps) {
            for (int t : week) {
                if (t < low) {
                    low = t;
                }
            }
        }
        return low;
    }

    public static void main(String[] args) {
        int[][] winter = {{4, -2}, {1, 3}};
        int[][] summer = {{41, 38}, {44, 39}};
        System.out.println(lowest(winter));
        System.out.println(lowest(summer));
    }
}
` },
    line: 'int low = 0;',
    fix: 'int low = temps[0][0];',
    result: 'wrong output',
    why: { en: 'No summer value is below 0, so `low` never changes. Start with a real value from the table. The winter test passes by luck.', ar: 'لا توجد قيمة صيفية أقل من 0، لذلك لا تتغير `low`. ابدأ بقيمة حقيقية من الجدول مثل `temps[0][0]`. ونجح مثال الشتاء بالصدفة.' },
  },
]
