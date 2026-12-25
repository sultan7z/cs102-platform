import type { Text } from './types.ts'

/** How to read the class diagrams of the lessons. */
export const legend: { title: string; signs?: [string, string][]; say: Text }[] = [
  {
    title: 'One box, one class',
    say: {
      en: 'The top part is the name. Then come the fields, and then the constructors and methods. A field is written as `name: type`. After the brackets of a method comes the type it returns. If nothing is there, the method is `void`.',
      ar: 'في الأعلى اسم الصنف، ثم الحقول، ثم المنشئات والدوال. يُكتب الحقل هكذا `name: type`. وبعد أقواس الدالة يأتي نوع القيمة المرجعة. وإذا لم يُكتب شيء فالدالة `void`.',
    },
  },
  {
    title: 'Who may use it',
    signs: [['+', 'public'], ['-', 'private'], ['#', 'protected'], ['~', 'no modifier']],
    say: {
      en: 'Fields should almost always have a `-`. The methods with a `+` are what other classes work with.',
      ar: 'يجب أن تبدأ الحقول غالبًا بعلامة `-`. والدوال التي تبدأ بعلامة `+` هي ما تستخدمه الأصناف الأخرى.',
    },
  },
  {
    title: 'Underlined and italic',
    signs: [['static', 'underlined'], ['abstract', 'italic']],
    say: {
      en: 'An underlined member is `static`: it belongs to the class and not to one object. An italic name is `abstract`. Every normal subclass must write such a method itself.',
      ar: 'العضو الذي تحته خط هو `static`، أي يتبع الصنف وليس كائنًا واحدًا. والاسم المائل هو `abstract`. ويجب أن يكتب كل صنف فرعي عادي هذه الدالة بنفسه.',
    },
  },
  {
    title: 'Lines between boxes',
    say: {
      en: 'The triangle points to the parent. A solid line means `extends`, and a dashed line means `implements`. Read it from the child: a `Phone` is a `Device`. A line with "has" means that a field holds an object of another class.',
      ar: 'يشير المثلث إلى الأب. الخط المتصل يعني `extends` والخط المتقطع يعني `implements`. اقرأه من الابن: `Phone` هو `Device`. وكلمة "has" تعني أن حقلًا يحمل كائنًا من صنف آخر.',
    },
  },
]
