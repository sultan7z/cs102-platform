import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
class Student {
    String name;

    Student(String name) {
        this.name = name;
    }
}

public class Main {
    public static void main(String[] args) {
        Student s1 = new Student("Sara");
        Student s2 = s1;
        s2.name = "Omar";
        System.out.println(s1.name);
        System.out.println(s1 == s2);
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'field-write', line: 'this.name = name' },
      why: { en: '`this.name` is the field of the object. `name` alone is the parameter, because it is the nearer variable with this name.', ar: 'التعبير `this.name` هو حقل الكائن. أما `name` وحده فهو المعامل، لأنه المتغير الأقرب الذي له هذا الاسم.' },
    },
    {
      on: { kind: 'declare', line: 'Student s1' },
      why: { en: 'The variable `s1` does not contain the student. It holds a reference: the way to the object.', ar: 'المتغير `s1` لا يحتوي على الطالب نفسه. إنه يحمل مرجعًا (reference)، أي الطريق إلى الكائن.' },
      mistake: { en: 'A reference is not a second object. It is a value in the variable, drawn here as an arrow.', ar: 'المرجع ليس كائنًا ثانيًا. إنه قيمة في المتغير، ونرسمها هنا على شكل سهم في `s1`.' },
    },
    {
      on: { kind: 'declare', line: 'Student s2 = s1' },
      why: { en: 'Java copies the value in `s1`, and that value is a reference. Now two variables lead to the same object. `new` did not run, so there is still one object.', ar: 'تنسخ Java القيمة الموجودة في `s1`، وهذه القيمة مرجع. الآن يقود متغيران إلى الكائن نفسه. لم تُنفّذ `new`، لذلك ما زال هناك كائن واحد.' },
      mistake: { en: '`s2 = s1` does not copy the student. A real copy needs `new` or a method that creates an object.', ar: 'السطر `s2 = s1` لا ينسخ الطالب. النسخة الحقيقية تحتاج إلى `new` أو إلى دالة تنشئ كائنًا.' },
      deeper: { en: 'Two references to one object are called aliases. This is useful and also a common source of surprises.', ar: 'المرجعان إلى كائن واحد يسميان aliases. هذا مفيد، وهو أيضًا سبب مفاجآت كثيرة.' },
    },
    {
      on: { kind: 'field-write', line: 's2.name = "Omar"' },
      why: { en: 'Java follows the arrow of `s2` to the object and changes the field there. The variables `s1` and `s2` themselves stay as they are.', ar: 'تتبع Java سهم `s2` إلى الكائن وتغيّر الحقل هناك. أما المتغيران `s1` و`s2` فلا يتغيران.' },
    },
    {
      on: { kind: 'output', line: 's1 == s2' },
      why: { en: 'For references, `==` asks: do both lead to the same object? Here they do, so the result is `true`.', ar: 'مع المراجع يسأل `==`: هل يقود الاثنان إلى الكائن نفسه؟ هنا نعم، لذلك النتيجة `true`.' },
      mistake: { en: '`==` does not compare the contents of two objects. That is the job of `equals`, when the class has its own version of it.', ar: 'المقارنة `==` لا تقارن محتوى كائنين. هذه مهمة `equals` عندما يكتب الصنف نسخته منها.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'declare', line: 'Student s2 = s1' },
      ask: { objects: 'Student' },
      question: { en: 'The next line is `Student s2 = s1;`. How many `Student` objects exist after it?', ar: 'السطر التالي هو `Student s2 = s1;`. كم كائنًا من `Student` يوجد بعده؟' },
      options: ['1', '2', '3'],
      mistake: { en: 'A new variable is not a new object. Only `new` creates one, and this line has no `new`.', ar: 'المتغير الجديد ليس كائنًا جديدًا. الكائن تنشئه `new` فقط، وهي غير موجودة في هذا السطر.' },
    },
    {
      on: { kind: 'output', line: 's1.name' },
      ask: { output: true },
      question: { en: 'What does `System.out.println(s1.name)` print?', ar: 'ماذا يطبع `System.out.println(s1.name)`؟' },
      options: ['Omar', 'Sara', 'null'],
      mistake: { en: 'The name was changed through `s2`, but `s1` leads to the same object, so it shows the change too.', ar: 'تغيّر الاسم عن طريق `s2`، لكن `s1` يقود إلى الكائن نفسه، فيظهر التغيير عنده أيضًا.' },
    },
  ],
}
