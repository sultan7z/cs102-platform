import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
public class Main {
    public static void main(String[] args) {
        int a = 10;
        int b = a;
        b = 20;
        System.out.println(a + " " + b);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'declare', line: 'int b = a' },
      why: { en: 'Java reads the value in `a` and writes a copy of it into `b`. From now on the two variables have nothing to do with each other.', ar: 'تقرأ Java القيمة الموجودة في `a` وتكتب نسخة منها في `b`. من الآن لا علاقة لأي من المتغيرين بالآخر.' },
      mistake: { en: '`int b = a` does not tie `b` to `a`. It is done once, now, and is not a rule for later.', ar: 'السطر `int b = a` لا يربط `b` بالمتغير `a`. إنه ينفذ مرة واحدة الآن، وليس قاعدة تستمر بعد ذلك.' },
      deeper: { en: 'There is no arrow here, because an `int` variable holds the number itself. All eight primitive types work like this: `byte`, `short`, `int`, `long`, `float`, `double`, `char` and `boolean`.', ar: 'لا يوجد سهم هنا لأن متغير `int` يحمل العدد نفسه. وهكذا تعمل الأنواع البسيطة الثمانية: `byte` و`short` و`int` و`long` و`float` و`double` و`char` و`boolean`.' },
    },
    {
      on: { kind: 'assign', line: 'b = 20' },
      why: { en: 'The assignment writes only into the variable on its left side. `a` keeps its own `10`.', ar: 'يكتب الإسناد في المتغير الذي على يساره فقط. أما `a` فيحتفظ بقيمته `10`.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'assign', line: 'b = 20' },
      ask: { variable: 'a' },
      question: { en: 'The next line is `b = 20`. What does `a` hold after it?', ar: 'السطر التالي هو `b = 20`. ماذا يحمل `a` بعده؟' },
      options: ['10', '20', '0'],
      mistake: { en: 'Whoever expects `20` thinks that `a` and `b` are one box with two names. They are two boxes, and only the number was copied.', ar: 'من يتوقع `20` يظن أن `a` و`b` صندوق واحد له اسمان. لكنهما صندوقان، والذي نُسخ هو العدد فقط.' },
    },
  ],
}
