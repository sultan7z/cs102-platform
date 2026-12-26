import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
class Animal {
    String name = "none";

    Animal(String name) {
        System.out.println("Animal: " + this.name);
        this.name = name;
    }
}

class Dog extends Animal {
    int legs = 4;

    Dog(String name) {
        super(name);
        System.out.println("Dog: " + legs + " legs");
    }
}

public class Main {
    public static void main(String[] args) {
        Dog d = new Dog("Rex");
        System.out.println(d.name);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'allocate' },
      why: { en: '`new Dog(...)` creates one object with room for the fields of both classes: `name` from `Animal` and `legs` from `Dog`. Before any constructor runs they hold `null` and `0`.', ar: 'ينشئ `new Dog(...)` كائنًا واحدًا فيه مكان لحقول الصنفين: `name` من `Animal` و`legs` من `Dog`. وقبل عمل أي مُنشئ تكون القيم `null` و`0`.' },
      mistake: { en: 'There is no separate `Animal` object. It is one `Dog` that has the inherited part inside it.', ar: 'لا يوجد كائن `Animal` منفصل. إنه كائن `Dog` واحد وفي داخله الجزء الموروث.' },
    },
    {
      on: { kind: 'constructor-enter', line: 'super(name)' },
      why: { en: 'The superclass part must be ready first. This is why `super(...)` is the first statement of a constructor.', ar: 'يجب أن يكون جزء الصنف الأب جاهزًا أولًا. لذلك تكون `super(...)` أول جملة في المُنشئ.' },
      deeper: { en: 'If you leave out this line, the compiler adds `super();`. Then `Animal` would need a constructor without parameters.', ar: 'إذا حذفت هذا السطر فسيضيف المترجم `super();`. عندها يحتاج `Animal` إلى مُنشئ بلا معاملات.' },
    },
    {
      on: { kind: 'field-init', line: 'name = "none"' },
      why: { en: 'The initial values that stand beside the fields of `Animal` are written now: after its superclass is ready and before the body of its constructor.', ar: 'تُكتب الآن القيم الابتدائية المكتوبة بجانب حقول `Animal`: بعد أن يجهز الصنف الأب له، وقبل جسم مُنشئه.' },
    },
    {
      on: { kind: 'field-init', line: 'legs = 4' },
      why: { en: 'Only now, after `super(...)` is finished, does `legs` get its `4`. While the constructor of `Animal` was running it was still `0`.', ar: 'الآن فقط، وبعد انتهاء `super(...)`، يأخذ `legs` القيمة `4`. وأثناء عمل مُنشئ `Animal` كانت قيمته `0`.' },
      mistake: { en: 'Fields are not filled all at once. Each class fills its own fields, starting with the superclass.', ar: 'لا تُملأ الحقول كلها دفعة واحدة. كل صنف يملأ حقوله، ويبدأ الصنف الأب `Animal` أولًا.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'output', line: '"Animal: "' },
      ask: { output: true },
      question: { en: 'What is printed first?', ar: 'ما أول شيء يُطبع؟' },
      options: ['Animal: none', 'Animal: null', 'Animal: Rex', 'Dog: 4 legs'],
      mistake: { en: 'The body of the `Dog` constructor waits until `super(name)` is finished. And `this.name` gets `Rex` only on the line after the print.', ar: 'ينتظر جسم مُنشئ `Dog` حتى تنتهي `super(name)`. ولا يأخذ `this.name` القيمة `Rex` إلا في السطر الذي بعد الطباعة.' },
    },
  ],
}
