import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
public class Main {
    static void addTen(int x) {
        x = x + 10;
        System.out.println("x = " + x);
    }

    public static void main(String[] args) {
        int a = 5;
        addTen(a);
        System.out.println("a = " + a);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'bind', line: 'addTen(int x)' },
      why: { en: 'Java passes arguments by value. The parameter `x` is a new variable in the new frame, and it starts with a copy of the `5`.', ar: 'تمرّر Java المعاملات بالقيمة (by value). المعامل `x` متغير جديد في الإطار الجديد، ويبدأ بنسخة من `5`.' },
      mistake: { en: '`x` is not another name for `a`. The method does not know which variable the value came from.', ar: 'المعامل `x` ليس اسمًا آخر للمتغير `a`. ولا تعرف الدالة من أي متغير جاءت القيمة.' },
    },
    {
      on: { kind: 'assign', line: 'x = x + 10' },
      why: { en: 'Java calculates `5 + 10` and writes the result into `x`, in the frame of `addTen`. The frame of `main` is not touched.', ar: 'تحسب Java `5 + 10` وتكتب الناتج في `x` داخل إطار `addTen`. أما إطار `main` فلا يتغير.' },
    },
    {
      on: { kind: 'frame-pop', line: '}', nth: 1 },
      why: { en: 'The call is over, so its frame disappears, and `x` with the value `15` disappears with it. Nothing was given back to `main`.', ar: 'انتهى الاستدعاء فاختفى إطاره، واختفى معه `x` وقيمته `15`. ولم يُرجَع شيء إلى `main`.' },
      deeper: { en: 'If `main` should get the new number, the method must return it: `a = addTen(a);` with `return x;` inside.', ar: 'إذا أردت أن يصل العدد الجديد إلى `main` فيجب أن ترجعه الدالة: `a = addTen(a);` مع `return x;` في داخلها.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'output', line: '"a = "' },
      ask: { output: true },
      question: { en: 'In `addTen` the parameter became `15`. What does the last line print?', ar: 'أصبح المعامل داخل `addTen` يساوي `15`. ماذا يطبع السطر الأخير؟' },
      options: ['a = 5', 'a = 15', 'a = 10'],
      mistake: { en: 'Whoever expects `15` thinks that `x` and `a` are the same variable. The method changed only its own copy.', ar: 'من يتوقع `15` يظن أن `x` و`a` متغير واحد. لكن الدالة غيّرت نسختها فقط.' },
    },
  ],
}
