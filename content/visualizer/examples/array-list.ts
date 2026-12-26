import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
import java.util.ArrayList;

class Book {
    String title;

    Book(String title) {
        this.title = title;
    }
}

public class Main {
    public static void main(String[] args) {
        ArrayList<Book> shelf = new ArrayList<>();
        Book first = new Book("Java");
        shelf.add(first);
        shelf.add(new Book("Math"));
        shelf.add(0, new Book("Art"));
        shelf.remove(1);
        System.out.println(shelf.get(1).title);
        System.out.println(first.title);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'allocate', line: 'new ArrayList' },
      why: { en: 'The list is an object of its own. It is empty and holds no books yet.', ar: 'القائمة `shelf` كائن مستقل. وهي فارغة ولا تحمل أي كتاب بعد.' },
      deeper: { en: 'Inside, an `ArrayList` keeps its elements in an array that it replaces by a larger one when needed. This picture shows only the places in use. The rest is an implementation detail.', ar: 'تحفظ `ArrayList` عناصرها داخل مصفوفة، وتستبدلها بمصفوفة أكبر عند الحاجة. تعرض هذه الصورة الأماكن المستخدمة فقط. أما الباقي فتفصيل داخلي.' },
    },
    {
      on: { kind: 'collection', line: 'shelf.add(first)' },
      why: { en: 'The list stores a copy of the reference in `first`. The book is not copied: the variable and the list lead to the same object.', ar: 'تحفظ القائمة نسخة من المرجع الموجود في `first`. لم يُنسخ الكتاب: المتغير والقائمة يقودان إلى الكائن نفسه.' },
      mistake: { en: 'A list does not contain objects, it contains references to them.', ar: 'لا تحتوي القائمة `shelf` على الكائنات نفسها، بل على مراجع إليها.' },
    },
    {
      on: { kind: 'collection', line: 'shelf.add(0,' },
      why: { en: '`add(0, ...)` makes room at the front: every reference moves one index to the right. The books themselves do not move or change.', ar: 'تفرغ `add(0, ...)` مكانًا في البداية: كل مرجع ينتقل مكانًا واحدًا إلى اليمين. أما الكتب نفسها فلا تنتقل ولا تتغير.' },
      deeper: { en: 'The more elements stand behind the index, the more references move. At the end of the list nothing has to move.', ar: 'كلما زاد عدد العناصر بعد المكان المطلوب زاد عدد المراجع التي تنتقل. وعند الإضافة في النهاية مثل `add(x)` لا ينتقل شيء.' },
    },
    {
      on: { kind: 'collection', line: 'shelf.remove(1)' },
      why: { en: 'The reference at index `1` is taken out, and the elements after it move one place to the left. `size` becomes smaller by one.', ar: 'يُحذف المرجع الموجود في المكان `1`، وتنتقل العناصر التي بعده مكانًا واحدًا إلى اليسار. ويقل `size` بمقدار واحد.' },
      mistake: { en: '`remove` does not delete the book. `first` still refers to it, so the object lives on.', ar: 'لا تحذف `remove` الكتاب نفسه. ما زال `first` يشير إليه، لذلك يبقى الكائن.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'output', line: 'shelf.get(1).title' },
      ask: { output: true },
      question: { en: 'After `shelf.remove(1)`: what does `shelf.get(1).title` print?', ar: 'بعد `shelf.remove(1)`: ماذا يطبع `shelf.get(1).title`؟' },
      options: ['Math', 'Java', 'Art'],
      mistake: { en: 'No gap stays behind. The element that stood at index `2` moved to index `1`.', ar: 'لا يبقى مكان فارغ. العنصر الذي كان في المكان `2` انتقل إلى المكان `1`.' },
    },
    {
      on: { kind: 'output', line: 'first.title' },
      ask: { output: true },
      question: { en: 'That book was removed from the list. What does `first.title` print?', ar: 'حُذف ذلك الكتاب من القائمة. ماذا يطبع `first.title`؟' },
      options: ['Java', 'null', 'NullPointerException'],
      mistake: { en: 'The list gave up its reference. The variable `first` has its own one, and the object is unchanged.', ar: 'تخلت القائمة عن مرجعها. أما المتغير `first` فله مرجعه الخاص، والكائن لم يتغير.' },
    },
  ],
}
