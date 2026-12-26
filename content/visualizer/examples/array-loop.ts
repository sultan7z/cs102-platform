import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
public class Main {
    public static void main(String[] args) {
        int[] data = {4, 6, 1};
        int total = 0;
        for (int i = 0; i < data.length; i++) {
            total = total + data[i];
        }
        System.out.println(total);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'declare', line: 'int i = 0' },
      why: { en: 'The first part of the `for` runs once, before the first check. `i` exists only inside the loop.', ar: 'يعمل الجزء الأول من `for` مرة واحدة قبل أول فحص. ويوجد `i` داخل الحلقة فقط.' },
    },
    {
      on: { kind: 'loop', nth: 1 },
      why: { en: 'The condition is checked before every round, also before the first one. `0 < 3` is true, so the body runs.', ar: 'يُفحص الشرط قبل كل دورة، حتى قبل الأولى. التعبير `0 < 3` صحيح، لذلك يعمل جسم الحلقة.' },
    },
    {
      on: { kind: 'assign', line: 'i++', nth: 1 },
      why: { en: '`i++` runs after the body, and then the condition is checked again. This one line of source runs in three separate moments.', ar: 'يعمل `i++` بعد جسم الحلقة، ثم يُفحص الشرط مرة أخرى. هذا السطر الواحد يعمل في ثلاث لحظات مختلفة.' },
      mistake: { en: 'A line is not one step. `int i = 0`, `i < data.length` and `i++` stand on one line and run at different times.', ar: 'السطر ليس خطوة واحدة. الأجزاء `int i = 0` و`i < data.length` و`i++` في سطر واحد لكنها تعمل في أوقات مختلفة.' },
    },
    {
      on: { kind: 'loop', nth: 4 },
      why: { en: 'The fourth check is `3 < 3`, which is false. The body does not run again, and `i` disappears because its block is over.', ar: 'الفحص الرابع هو `3 < 3` وهو خطأ. لذلك لا يعمل جسم الحلقة مرة أخرى، ويختفي `i` لأن نطاقه انتهى.' },
      mistake: { en: 'Three elements need four checks. With `i <= data.length` the body would run a fourth time and `data[3]` does not exist.', ar: 'ثلاثة عناصر تحتاج إلى أربعة فحوص. ومع `i <= data.length` كان الجسم سيعمل مرة رابعة، والعنصر `data[3]` غير موجود.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'assign', line: 'total = total + data[i]', nth: 2 },
      ask: { variable: 'total' },
      question: { en: 'Second round, `i` is `1`. What does `total` hold after this line?', ar: 'الدورة الثانية و`i` يساوي `1`. ماذا يحمل `total` بعد هذا السطر؟' },
      options: ['6', '10', '11', '5'],
      mistake: { en: '`total` keeps the sum of the earlier rounds. `6` would be only the new element, and `11` already the end of the loop.', ar: 'يحتفظ `total` بمجموع الدورات السابقة. العدد `6` هو العنصر الجديد وحده، والعدد `11` هو النتيجة في نهاية الحلقة.' },
    },
  ],
}
