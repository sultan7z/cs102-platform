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
    static void replace(Account target) {
        target = new Account(500);
        target.balance = 900;
    }

    public static void main(String[] args) {
        Account mine = new Account(100);
        replace(mine);
        System.out.println(mine.balance);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'bind', line: 'replace(Account target)' },
      why: { en: '`target` starts with a copy of the reference in `mine`. Two arrows, one account.', ar: 'يبدأ `target` بنسخة من المرجع الموجود في `mine`. سهمان وحساب واحد.' },
    },
    {
      on: { kind: 'assign', line: 'target = new Account(500)' },
      why: { en: 'The assignment replaces the reference in the parameter. The arrow of `target` moves to the new account, and the arrow of `mine` stays where it is.', ar: 'يستبدل الإسناد المرجع الموجود في المعامل. ينتقل سهم `target` إلى الحساب الجديد، ويبقى سهم `mine` في مكانه.' },
      mistake: { en: 'This line does not turn the account of `main` into another one. With pass by reference it would, but Java has only pass by value.', ar: 'هذا السطر لا يحوّل حساب `main` إلى حساب آخر. كان ذلك سيحدث مع التمرير بالمرجع، لكن Java تمرّر بالقيمة فقط.' },
    },
    {
      on: { kind: 'field-write', line: 'target.balance = 900' },
      why: { en: '`target` leads to the new account, so the new account changes. The first account is not reached from here any more.', ar: 'يقود `target` إلى الحساب الجديد، لذلك يتغير الحساب الجديد. ولم يعد الحساب الأول متاحًا من هنا.' },
    },
    {
      on: { kind: 'frame-pop', line: '}', nth: 3 },
      why: { en: 'The variable `target` was the only reference to `Account#2`. With the frame it disappears, and nothing leads to that account any more.', ar: 'كان المتغير `target` هو المرجع الوحيد إلى `Account#2`. وقد اختفى مع الإطار، فلم يعد شيء يقود إلى ذلك الحساب.' },
      deeper: { en: 'An object without any way to it is eligible for garbage collection. When Java frees the memory is not fixed.', ar: 'الكائن الذي لا يوجد طريق إليه، مثل `Account#2`، مؤهل لجمع المهملات (garbage collection). أما موعد تحرير الذاكرة فغير محدد.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'allocate', line: 'new Account(500)' },
      ask: { objects: 'Account' },
      question: { en: 'The next line starts with `target = new Account(500)`. How many `Account` objects are there after `new`?', ar: 'السطر التالي يبدأ بـ `target = new Account(500)`. كم كائنًا من `Account` يوجد بعد `new`؟' },
      options: ['1', '2', '3'],
      mistake: { en: '`new` always creates another object. The first account is not replaced, because `mine` still refers to it.', ar: 'تنشئ `new` كائنًا آخر دائمًا. ولا يُستبدل الحساب الأول لأن `mine` ما زال يشير إليه.' },
    },
    {
      on: { kind: 'output', line: 'mine.balance' },
      ask: { output: true },
      question: { en: 'What does `System.out.println(mine.balance)` print?', ar: 'ماذا يطبع `System.out.println(mine.balance)`؟' },
      options: ['100', '500', '900'],
      mistake: { en: '`500` and `900` belong to the other account. `mine` was never assigned again after its first line.', ar: 'القيمتان `500` و`900` تخصان الحساب الآخر. ولم يُسند شيء إلى `mine` بعد سطره الأول.' },
    },
  ],
}
