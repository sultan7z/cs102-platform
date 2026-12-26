import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
public class Main {
    static void check(int age) {
        if (age < 18) {
            throw new IllegalArgumentException("too young");
        }
        System.out.println("age is fine");
    }

    static void register(int age) {
        try {
            check(age);
            System.out.println("registered");
        } finally {
            System.out.println("form closed");
        }
    }

    public static void main(String[] args) {
        try {
            register(15);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
        System.out.println("done");
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'allocate' },
      why: { en: 'An exception is an object like any other. `new` creates it, but creating it does not stop anything yet.', ar: 'الاستثناء كائن مثل غيره. تنشئه `new`، لكن إنشاءه لا يوقف شيئًا بعد.' },
    },
    {
      on: { kind: 'throw' },
      why: { en: '`throw` ends the normal way through the program. Java now looks for a matching `catch`, first in this method and then in its callers.', ar: 'توقف `throw` الطريق العادي للبرنامج. تبحث Java الآن عن `catch` مناسبة، في هذه الدالة أولًا ثم في الدوال التي استدعتها.' },
      mistake: { en: 'The line after `throw` does not run, and the method does not return a value.', ar: 'لا يعمل السطر الذي بعد `throw`، ولا ترجع الدالة أي قيمة.' },
    },
    {
      on: { kind: 'propagate', nth: 1 },
      why: { en: '`check` has no `try`, so the exception leaves the method. It appears again at the line in `register` that made the call.', ar: 'لا توجد `try` في `check`، لذلك يخرج الاستثناء من الدالة. ويظهر من جديد عند السطر الذي استدعاها في `register`.' },
    },
    {
      on: { kind: 'finally' },
      why: { en: '`register` has a `try`, but no `catch`. Its `finally` block runs on the way out, whatever happened in the `try`.', ar: 'في `register` توجد `try` لكن لا توجد `catch`. ويعمل جزء `finally` في طريق الخروج مهما حدث داخل `try`.' },
      mistake: { en: '`finally` does not stop the exception. After the block it goes on to the caller.', ar: 'لا توقف `finally` الاستثناء. بعد هذا الجزء يكمل طريقه إلى من استدعى الدالة.' },
    },
    {
      on: { kind: 'catch' },
      why: { en: '`main` has a `catch` for `IllegalArgumentException`, and the object is of this class. The exception is handled here and goes no further.', ar: 'في `main` توجد `catch` للنوع `IllegalArgumentException`، والكائن من هذا الصنف. يُعالج الاستثناء هنا ولا يكمل طريقه.' },
      deeper: { en: 'A `catch` for a superclass such as `RuntimeException` or `Exception` would fit too.', ar: 'كانت `catch` لصنف أب مثل `RuntimeException` أو `Exception` ستناسب أيضًا.' },
    },
    {
      on: { kind: 'output', line: '"done"' },
      why: { en: 'After the `catch` block the program goes on normally below it. It does not go back to the line that threw.', ar: 'بعد جزء `catch` يكمل البرنامج بشكل عادي في الأسفل. ولا يعود إلى السطر الذي رمى الاستثناء.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'frame-pop', nth: 1 },
      ask: { frame: true },
      question: { en: 'The exception was thrown and there is no handler here. Which call ends first?', ar: 'رُمي الاستثناء ولا توجد `catch` هنا. أي استدعاء ينتهي أولًا؟' },
      options: ['Main.check(int)', 'Main.register(int)', 'Main.main()'],
      mistake: { en: 'The exception travels from the newest call to the oldest. `check` is on top of the stack, so it ends first.', ar: 'ينتقل الاستثناء من أحدث استدعاء إلى أقدمه. الدالة `check` في أعلى الـ stack، لذلك تنتهي أولًا.' },
    },
    {
      on: { kind: 'output', line: '"form closed"' },
      ask: { output: true },
      question: { en: 'What is printed next?', ar: 'ما الذي يُطبع بعد ذلك؟' },
      options: ['form closed', 'registered', 'too young', 'done'],
      mistake: { en: '`registered` stands after the call that failed and is skipped. `finally` runs before the `catch` of `main`.', ar: 'السطر `registered` يأتي بعد الاستدعاء الذي فشل، لذلك يُتخطى. وتعمل `finally` قبل `catch` الموجودة في `main`.' },
    },
  ],
}
