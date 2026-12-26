import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
class Account {
    int balance;

    Account(int balance) {
        this.balance = balance;
    }
}

public class Main {
    static void deposit(Account target, int amount) {
        target.balance = target.balance + amount;
    }

    public static void main(String[] args) {
        Account mine = new Account(100);
        deposit(mine, 50);
        System.out.println(mine.balance);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'bind', line: 'deposit(Account target', nth: 1 },
      why: { en: 'Java copies the value in `mine`, and this value is a reference. The parameter `target` and the variable `mine` now lead to the same account.', ar: 'تنسخ Java القيمة الموجودة في `mine`، وهذه القيمة مرجع. الآن يقود المعامل `target` والمتغير `mine` إلى الحساب نفسه.' },
      mistake: { en: 'Java does not pass objects by reference. It passes a copy of the reference, by value. The object is not copied and does not move.', ar: 'لا تمرّر Java الكائنات بالمرجع (by reference). إنها تمرّر نسخة من قيمة المرجع. أما الكائن فلا يُنسخ ولا ينتقل، وما زال `mine` يحمل مرجعه.' },
    },
    {
      on: { kind: 'field-write', line: 'target.balance' },
      why: { en: 'The method follows its copy of the reference to the one account and changes the field there. This is why the change stays after the method ends.', ar: 'تتبع الدالة نسختها من المرجع إلى الحساب الوحيد وتغيّر الحقل `balance` هناك. لذلك يبقى التغيير بعد انتهاء الدالة.' },
    },
    {
      on: { kind: 'frame-pop', line: '}', nth: 2 },
      why: { en: '`target` and `amount` are gone with the frame. The account is not in the frame, it is on the heap, and `mine` still refers to it.', ar: 'اختفى `target` و`amount` مع الإطار. أما الحساب فليس في الإطار بل في الـ heap، وما زال `mine` يشير إليه.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'field-write', line: 'target.balance' },
      ask: { changed: true },
      question: { en: 'Which object changes when `target.balance = target.balance + amount` runs?', ar: 'أي كائن يتغير عند تنفيذ `target.balance = target.balance + amount`؟' },
      options: ['Account#1', 'Account#2'],
      mistake: { en: 'There is no second account. The call copied the reference and not the object, so `target` means the account of `main`.', ar: 'لا يوجد حساب ثانٍ. نسخ الاستدعاء المرجع وليس الكائن، لذلك يعني `target` حساب `main` نفسه.' },
    },
    {
      on: { kind: 'output', line: 'mine.balance' },
      ask: { output: true },
      question: { en: 'What does `System.out.println(mine.balance)` print?', ar: 'ماذا يطبع `System.out.println(mine.balance)`؟' },
      options: ['100', '150', '50'],
      mistake: { en: 'The parameter was a copy, but a copy of the way to the object. The object itself was changed.', ar: 'كان المعامل `target` نسخة، لكنها نسخة من الطريق إلى الكائن. أما الكائن نفسه فقد تغيّر.' },
    },
  ],
}
