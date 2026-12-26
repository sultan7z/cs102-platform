import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
class Ticket {
    static int count = 0;
    int number;

    Ticket() {
        count = count + 1;
        number = count;
    }
}

public class Main {
    public static void main(String[] args) {
        Ticket t1 = new Ticket();
        Ticket t2 = new Ticket();
        System.out.println(t1.number + " " + t2.number);
        System.out.println(Ticket.count);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'class-init' },
      why: { en: 'The program uses `Ticket` for the first time, so Java prepares the class. The static field `count` belongs to the class and exists before any object.', ar: 'يستخدم البرنامج `Ticket` لأول مرة، لذلك تجهّز Java الصنف. الحقل الثابت (static) `count` يخص الصنف، ويوجد قبل أي كائن.' },
      mistake: { en: 'A static field is not part of an object. It is drawn in its own area for the class.', ar: 'الحقل `static` ليس جزءًا من الكائن. لذلك نرسمه في مكان خاص بالصنف.' },
    },
    {
      on: { kind: 'field-write', line: 'count = count + 1', nth: 1 },
      why: { en: '`count` without anything before it means `Ticket.count`. There is one such field for all tickets.', ar: 'كتابة `count` وحدها تعني `Ticket.count`. يوجد حقل واحد فقط منه لكل التذاكر.' },
    },
    {
      on: { kind: 'field-write', line: 'number = count', nth: 1 },
      why: { en: '`number` means `this.number`: the field of the object that is being created. The value is copied, so later changes of `count` do not reach it.', ar: 'كتابة `number` تعني `this.number`، أي حقل الكائن الذي يُنشأ الآن. القيمة نُسخت، لذلك لا تصل إليه تغييرات `count` التالية.' },
    },
    {
      on: { kind: 'field-write', line: 'count = count + 1', nth: 2 },
      why: { en: 'The second object uses the same `count`. It did not start again at `0`, because creating an object does not prepare the class again.', ar: 'يستخدم الكائن الثاني `count` نفسه. ولم يبدأ من `0` مرة أخرى، لأن إنشاء كائن لا يجهّز الصنف من جديد.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'output', line: 't1.number' },
      ask: { output: true },
      question: { en: 'What does the line with `t1.number + " " + t2.number` print?', ar: 'ماذا يطبع السطر الذي فيه `t1.number + " " + t2.number`؟' },
      options: ['1 2', '2 2', '1 1', '0 1'],
      mistake: { en: 'Each ticket has its own `number`. Only `count` is shared. `2 2` would be right if `number` were static too.', ar: 'لكل تذكرة `number` خاص بها. المشترك هو `count` فقط. وكان الجواب `2 2` سيصح لو كان `number` من نوع `static` أيضًا.' },
    },
  ],
}
