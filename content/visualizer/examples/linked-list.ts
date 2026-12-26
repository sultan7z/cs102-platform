import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
import java.util.LinkedList;

public class Main {
    public static void main(String[] args) {
        LinkedList<String> line = new LinkedList<>();
        line.add("Ali");
        line.add("Mona");
        line.add(1, "Huda");
        line.remove("Ali");
        System.out.println(line);
        System.out.println(line.getFirst());
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'allocate' },
      why: { en: 'An empty list has no nodes, so `first` and `last` are `null`.', ar: 'القائمة الفارغة ليس فيها عُقد (nodes)، لذلك `first` و`last` هما `null`.' },
      deeper: { en: 'You normally do not see the nodes. They belong to the inside of `LinkedList`. The names `first`, `last`, `item`, `next` and `prev` are the ones that Java 8 uses. Another version may do it differently.', ar: 'لا ترى العُقد عادة لأنها جزء داخلي من `LinkedList`. الأسماء `first` و`last` و`item` و`next` و`prev` هي المستخدمة في Java 8. وقد تختلف في نسخة أخرى.' },
    },
    {
      on: { kind: 'collection', line: 'line.add("Ali")' },
      why: { en: 'Each element gets a node of its own. With one node, `first` and `last` lead to the same one, and it has no neighbours.', ar: 'لكل عنصر عقدة خاصة به. ومع عقدة واحدة يقود `first` و`last` إلى العقدة نفسها، وليس لها جيران.' },
    },
    {
      on: { kind: 'collection', line: 'line.add("Mona")' },
      why: { en: 'The new node is linked behind the last one: `next` of the old node and `prev` of the new node lead to each other, and `last` moves on.', ar: 'تُربط العقدة الجديدة بعد الأخيرة: يقود `next` في العقدة القديمة و`prev` في الجديدة كل منهما إلى الأخرى، وينتقل `last`.' },
    },
    {
      on: { kind: 'collection', line: 'line.add(1, "Huda")' },
      why: { en: 'The new node goes between two others. Only links change: `next` of the node before it and `prev` of the node after it. No element moves to another node.', ar: 'تدخل العقدة الجديدة بين عقدتين. تتغير الروابط فقط: `next` في العقدة التي قبلها و`prev` في العقدة التي بعدها. ولا ينتقل أي عنصر إلى عقدة أخرى.' },
      mistake: { en: 'Nothing is shifted as in an `ArrayList`. But to find index `1`, the list has to walk from node to node.', ar: 'لا يُزاح شيء كما في `ArrayList`. لكن للوصول إلى المكان `1` يجب أن تمشي القائمة من عقدة إلى عقدة.' },
    },
    {
      on: { kind: 'collection', line: 'line.remove("Ali")' },
      why: { en: 'The list takes the node out: `first` now leads to the next node, and the `prev` of that node becomes `null`. Nothing leads to the old node any more.', ar: 'تُخرج القائمة العقدة: يقود `first` الآن إلى العقدة التالية، ويصبح `prev` فيها `null`. ولم يعد شيء يقود إلى العقدة القديمة.' },
      deeper: { en: 'Java 8 also sets the fields of the removed node to `null`. That is a detail of this implementation.', ar: 'تضع Java 8 أيضًا القيمة `null` في حقول العقدة المحذوفة. هذا تفصيل يخص هذا التنفيذ.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'collection', line: 'line.add(1, "Huda")' },
      ask: { objects: 'Node' },
      question: { en: 'The next line is `line.add(1, "Huda")`. How many nodes are there after it?', ar: 'السطر التالي هو `line.add(1, "Huda")`. كم عقدة توجد بعده؟' },
      options: ['2', '3', '4'],
      mistake: { en: 'One new element needs exactly one new node. The other nodes stay and only change their links.', ar: 'العنصر الجديد `"Huda"` يحتاج إلى عقدة جديدة واحدة. أما العقد الأخرى فتبقى وتتغير روابطها فقط.' },
    },
    {
      on: { kind: 'output', line: 'println(line)' },
      ask: { output: true },
      question: { en: 'What does `System.out.println(line)` print?', ar: 'ماذا يطبع `System.out.println(line)`؟' },
      options: ['[Huda, Mona]', '[Mona, Huda]', '[Ali, Huda, Mona]'],
      mistake: { en: 'The order comes from the `next` links and not from the time when an element was added.', ar: 'يأتي الترتيب من الروابط `next` وليس من وقت إضافة العنصر.' },
    },
  ],
}
