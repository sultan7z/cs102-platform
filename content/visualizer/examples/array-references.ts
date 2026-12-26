import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
public class Main {
    public static void main(String[] args) {
        int[] a = {5, 8, 2};
        int[] b = a;
        b[0] = 9;
        System.out.println(a[0]);
        b = new int[2];
        b[1] = 7;
        System.out.println(a[1] + " " + a.length);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'allocate-array', line: '{5, 8, 2}' },
      why: { en: 'An array is an object, so it lies on the heap. Java first creates it with three zeros and then writes the values one after the other.', ar: 'المصفوفة كائن، لذلك توجد في الـ heap. تنشئها Java أولًا وفيها ثلاثة أصفار، ثم تكتب القيم `5` و`8` و`2` واحدة بعد الأخرى.' },
    },
    {
      on: { kind: 'declare', line: 'int[] b = a' },
      why: { en: 'The variable of an array holds a reference. `b` gets a copy of this reference, so both variables lead to one array.', ar: 'متغير المصفوفة يحمل مرجعًا. يأخذ `b` نسخة من هذا المرجع، فيقود المتغيران إلى مصفوفة واحدة.' },
      mistake: { en: '`int[] b = a` does not copy the elements. For that you need a loop or `Arrays.copyOf(a, a.length)`.', ar: 'السطر `int[] b = a` لا ينسخ العناصر. تحتاج لذلك إلى حلقة أو إلى `Arrays.copyOf(a, a.length)`.' },
    },
    {
      on: { kind: 'element-write', line: 'b[0] = 9' },
      why: { en: 'Java follows `b` to the array and writes into the place with index `0`. `a` sees the change, because it is the same array.', ar: 'تتبع Java المتغير `b` إلى المصفوفة وتكتب في المكان رقم `0`. ويرى `a` هذا التغيير لأنها المصفوفة نفسها.' },
    },
    {
      on: { kind: 'assign', line: 'b = new int[2]' },
      why: { en: 'Now `b` leads to another array. The first array is not changed and still belongs to `a`.', ar: 'يقود `b` الآن إلى مصفوفة أخرى. أما المصفوفة الأولى فلم تتغير وما زال `a` يشير إليها.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'output', line: 'println(a[0])' },
      ask: { output: true },
      question: { en: 'What does `System.out.println(a[0])` print?', ar: 'ماذا يطبع `System.out.println(a[0])`؟' },
      options: ['5', '9', '0'],
      mistake: { en: 'The program wrote through `b`, but there is only one array. `a[0]` and `b[0]` are the same place.', ar: 'كتب البرنامج عن طريق `b`، لكن المصفوفة واحدة. فالتعبيران `a[0]` و`b[0]` هما المكان نفسه.' },
    },
    {
      on: { kind: 'element-write', line: 'b[1] = 7' },
      ask: { changed: true },
      question: { en: 'Which array changes when `b[1] = 7` runs?', ar: 'أي مصفوفة تتغير عند تنفيذ `b[1] = 7`؟' },
      options: ['int[]#1', 'int[]#2'],
      mistake: { en: 'Since the last assignment `b` refers to the new array. The old connection to the array of `a` is gone.', ar: 'منذ الإسناد الأخير يشير `b` إلى المصفوفة الجديدة. ولم تعد هناك صلة بمصفوفة `a`.' },
    },
  ],
}
