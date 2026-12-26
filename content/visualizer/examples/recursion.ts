import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
public class Main {
    static int factorial(int n) {
        if (n <= 1) {
            return 1;
        }
        return n * factorial(n - 1);
    }

    public static void main(String[] args) {
        int result = factorial(4);
        System.out.println(result);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'frame-push', line: 'factorial(int n)', nth: 2 },
      why: { en: 'The method calls itself, and this is a normal call: it gets a frame of its own. The earlier call is not finished. It waits below for the result.', ar: 'تستدعي الدالة نفسها، وهذا استدعاء عادي له إطار خاص به. الاستدعاء السابق `factorial(4)` لم ينته، بل ينتظر النتيجة تحته.' },
      mistake: { en: 'There is not one `n` that counts down. Every call has its own `n`.', ar: 'لا يوجد `n` واحد ينقص. لكل استدعاء `n` خاص به.' },
    },
    {
      on: { kind: 'branch', nth: 4 },
      why: { en: 'This is the base case. For `n <= 1` the method answers without calling itself, and so the calls come to an end.', ar: 'هذه هي الحالة الأساسية (base case). عندما تكون `n <= 1` تجيب الدالة دون أن تستدعي نفسها، فتتوقف الاستدعاءات.' },
      deeper: { en: 'Without a base case the frames would pile up until the stack is full, and Java would throw a `StackOverflowError`.', ar: 'بدون حالة أساسية تتراكم الإطارات حتى يمتلئ الـ stack، فترمي Java الخطأ `StackOverflowError`.' },
    },
    {
      on: { kind: 'method-return', line: 'return n * factorial', nth: 1 },
      why: { en: 'The result of the inner call was `1`. Only now can the waiting line go on: `2 * 1` gives `2`.', ar: 'كانت نتيجة الاستدعاء الداخلي `1`. الآن فقط يكمل السطر المنتظر: `2 * 1` يساوي `2`.' },
    },
    {
      on: { kind: 'method-return', line: 'return n * factorial', nth: 3 },
      why: { en: 'The first call finishes last: `4 * 6` gives `24`. The multiplications happen on the way back.', ar: 'الاستدعاء الأول ينتهي أخيرًا: `4 * 6` يساوي `24`. تحدث عمليات الضرب في طريق العودة.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'frame-pop', nth: 1 },
      ask: { frame: 'n' },
      question: { en: 'Four calls of `factorial` are open. Which one disappears first?', ar: 'هناك أربعة استدعاءات مفتوحة من `factorial`. أي واحد يختفي أولًا؟' },
      options: ['n = 1', 'n = 4', 'n = 2'],
      mistake: { en: 'The call with `n = 4` started first, but it waits for all the others. The last call that started is the first that ends.', ar: 'الاستدعاء الذي فيه `n = 4` بدأ أولًا، لكنه ينتظر كل الاستدعاءات الأخرى. آخر استدعاء بدأ هو أول استدعاء ينتهي.' },
    },
    {
      on: { kind: 'declare', line: 'int result' },
      ask: { variable: 'result' },
      question: { en: 'What does `result` hold?', ar: 'ماذا يحمل `result`؟' },
      options: ['24', '1', '4', '10'],
      mistake: { en: '`1` is only the answer of the innermost call. Each waiting call multiplies it: `4 * 3 * 2 * 1`.', ar: 'العدد `1` هو جواب الاستدعاء الأعمق فقط. ثم يضرب كل استدعاء منتظر: `4 * 3 * 2 * 1`.' },
    },
  ],
}
