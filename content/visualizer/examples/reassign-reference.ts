import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
class Book {
    String title;

    Book(String title) {
        this.title = title;
    }
}

public class Main {
    public static void main(String[] args) {
        Book a = new Book("Java");
        Book b = new Book("Java");
        System.out.println(a == b);
        a = b;
        System.out.println(a == b);
        b = null;
        System.out.println(a.title);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'output', line: 'a == b', nth: 1 },
      why: { en: 'Both books have the title `Java`, but `new` ran twice. Two objects can look equal and still be two objects, so `==` gives `false`.', ar: 'للكتابين العنوان نفسه `Java`، لكن `new` نُفّذت مرتين. قد يتشابه كائنان ويبقيان كائنين، لذلك تعطي `==` القيمة `false`.' },
      mistake: { en: 'Identity and equality are different questions. `==` asks about identity: is it the same object?', ar: 'الهوية والتساوي سؤالان مختلفان. المقارنة `==` تسأل عن الهوية: هل هو الكائن نفسه؟' },
    },
    {
      on: { kind: 'assign', line: 'a = b' },
      why: { en: 'The arrow of `a` moves to the object of `b`. No field changes and no object is created. `Book#1` has lost its only reference.', ar: 'ينتقل سهم `a` إلى كائن `b`. لا يتغير أي حقل ولا يُنشأ كائن جديد. وقد فقد `Book#1` مرجعه الوحيد.' },
      mistake: { en: '`a = b` changes the variable, `a.title = "..."` changes the object. These are two different things.', ar: 'السطر `a = b` يغيّر المتغير، أما `a.title = "..."` فيغيّر الكائن. هذان أمران مختلفان.' },
      deeper: { en: 'The program can never reach `Book#1` again, so it is eligible for garbage collection. Java decides if and when the memory is really freed. Nothing promises that this happens now.', ar: 'لن يستطيع البرنامج الوصول إلى `Book#1` مرة أخرى، لذلك أصبح مؤهلًا لجمع المهملات (garbage collection). تقرر Java هل تُحرَّر الذاكرة ومتى. ولا شيء يضمن أن يحدث ذلك الآن.' },
    },
    {
      on: { kind: 'assign', line: 'b = null' },
      why: { en: '`null` means: this variable leads to no object. The object itself stays, because `a` still refers to it.', ar: 'القيمة `null` تعني أن هذا المتغير لا يقود إلى أي كائن. أما الكائن فيبقى لأن `a` ما زال يشير إليه.' },
      mistake: { en: '`b = null` does not delete the object, and `null` is not an empty object.', ar: 'السطر `b = null` لا يحذف الكائن. وكذلك `null` ليست كائنًا فارغًا.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'assign', line: 'a = b' },
      ask: { variable: 'a' },
      question: { en: 'The next line is `a = b;`. Which object does `a` refer to after it?', ar: 'السطر التالي هو `a = b;`. إلى أي كائن يشير `a` بعده؟' },
      options: ['Book#1', 'Book#2', 'Book#3'],
      mistake: { en: 'The assignment replaces the reference in `a`. It copies nothing into the old book and creates no third one.', ar: 'يستبدل الإسناد المرجع الموجود في `a`. وهو لا ينسخ شيئًا إلى الكتاب القديم ولا ينشئ كتابًا ثالثًا.' },
    },
    {
      on: { kind: 'output', line: 'a.title' },
      ask: { output: true },
      question: { en: '`b` is now `null`. What does `System.out.println(a.title)` print?', ar: 'أصبح `b` الآن `null`. ماذا يطبع `System.out.println(a.title)`؟' },
      options: ['Java', 'null', 'NullPointerException'],
      mistake: { en: 'Only `b` became `null`. `a` has its own copy of the reference and still leads to the book.', ar: 'الذي أصبح `null` هو `b` فقط. أما `a` فله نسخته من المرجع وما زال يقود إلى الكتاب.' },
    },
  ],
}
