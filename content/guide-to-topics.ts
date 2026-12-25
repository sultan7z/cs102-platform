import type { Text } from './types.ts'

/** What each topic builds on, and what the student can do after it. Written for this app from its lessons. The syllabus lists only the topics. */
export interface TopicGuide { needs: string[]; goals: Text[] }

export const topicGuides: Record<string, TopicGuide> = {
  'cs101-review': {
    needs: [],
    goals: [
      { en: 'Predict the result of `int` division, casts and `+` with text.', ar: 'تتوقع نتيجة قسمة `int` والـ cast واستخدام `+` مع النصوص.' },
      { en: 'Compare text with `equals` and explain why `==` can fail.', ar: 'تقارن النصوص بـ `equals` وتشرح لماذا قد يفشل `==`.' },
      { en: 'Say what a method can change through its parameters.', ar: 'تحدد ما الذي تستطيع الـ method تغييره عبر الـ parameters.' },
    ],
  },
  'arrays-2d': {
    needs: ['cs101-review'],
    goals: [
      { en: 'Create a table and visit it by rows, columns or diagonals.', ar: 'تنشئ جدولًا وتمر عليه بالصفوف أو الأعمدة أو الأقطار.' },
      { en: 'Work with rows of different lengths.', ar: 'تتعامل مع صفوف مختلفة الأطوال.' },
      { en: 'Explain why a row is an array of its own.', ar: 'تشرح لماذا يعد كل صف array مستقلًا.' },
    ],
  },
  'class-design-1': {
    needs: ['cs101-review'],
    goals: [
      { en: 'Write a class with fields, methods and several constructors.', ar: 'تكتب class فيه fields وmethods وأكثر من constructor.' },
      { en: 'Know when Java adds a default constructor.', ar: 'تعرف متى تضيف Java الـ default constructor.' },
      { en: 'Trace two variables that refer to the same object.', ar: 'تتابع متغيرين يشيران إلى الـ object نفسه.' },
    ],
  },
  'class-design-2': {
    needs: ['class-design-1'],
    goals: [
      { en: 'Protect a class with private fields and methods that check values.', ar: 'تحمي الـ class بـ private fields وmethods تتحقق من القيم.' },
      { en: 'Decide what is `static` and what belongs to one object.', ar: 'تقرر ما يكون `static` وما يخص object واحدًا.' },
      { en: 'Use `this` and `this(...)` correctly.', ar: 'تستخدم `this` و`this(...)` بشكل صحيح.' },
      { en: 'Finish an abstract class in a subclass.', ar: 'تكمل abstract class داخل subclass.' },
    ],
  },
  'inheritance-1': {
    needs: ['class-design-2'],
    goals: [
      { en: 'Build a subclass with `extends` and `super(...)`.', ar: 'تبني subclass باستخدام `extends` و`super(...)`.' },
      { en: 'Say in which order constructors run.', ar: 'تحدد ترتيب تنفيذ الـ constructors.' },
      { en: 'Override a method and reuse the old version.', ar: 'تعمل override لـ method وتستفيد من النسخة القديمة.' },
      { en: 'Choose between "is a" and "has a".', ar: 'تختار بين علاقة "is a" وعلاقة "has a".' },
    ],
  },
  'inheritance-2': {
    needs: ['inheritance-1'],
    goals: [
      { en: 'Keep different subclasses in one array of the superclass.', ar: 'تضع subclasses مختلفة في array واحد من نوع الـ superclass.' },
      { en: 'Separate what the compiler checks from what runs.', ar: 'تفرق بين ما يفحصه الـ compiler وما ينفذ فعلًا.' },
      { en: 'Use `instanceof` and `protected` where they fit.', ar: 'تستخدم `instanceof` و`protected` في مكانهما المناسب.' },
    ],
  },
  polymorphism: {
    needs: ['inheritance-2'],
    goals: [
      { en: 'Upcast, and downcast safely.', ar: 'تعمل upcast، وتعمل downcast بأمان.' },
      { en: 'Write and implement an interface.', ar: 'تكتب interface وتنفذه في class.' },
      { en: 'Sort objects with `Comparable` and `Comparator`.', ar: 'ترتب objects باستخدام `Comparable` و`Comparator`.' },
    ],
  },
  collections: {
    needs: ['polymorphism'],
    goals: [
      { en: 'Choose the right list, set, map or queue for a task.', ar: 'تختار الـ list أو الـ set أو الـ map أو الـ queue المناسبة للمهمة.' },
      { en: 'Count and group values with a `HashMap`.', ar: 'تعد القيم وتجمعها باستخدام `HashMap`.' },
      { en: 'Remove items safely while you go through a list.', ar: 'تحذف عناصر بأمان أثناء المرور على list.' },
    ],
  },
  generics: {
    needs: ['collections'],
    goals: [
      { en: 'Write a generic class and a generic method.', ar: 'تكتب generic class وgeneric method.' },
      { en: 'Limit a type with `extends`.', ar: 'تقيد النوع باستخدام `extends`.' },
      { en: 'Explain why a list of dogs is not a list of animals.', ar: 'تشرح لماذا `List<Dog>` ليست `List<Animal>`.' },
    ],
  },
  'exceptions-files-lambdas': {
    needs: ['inheritance-1', 'collections'],
    goals: [
      { en: 'Follow an exception from `throw` to the `catch` that handles it.', ar: 'تتبع الـ exception من `throw` إلى الـ `catch` الذي يعالجه.' },
      { en: 'Write your own exception class.', ar: 'تكتب exception class خاصًا بك.' },
      { en: 'Write and read a text file.', ar: 'تكتب ملفًا نصيًا وتقرؤه.' },
      { en: 'Pass a lambda to a collection.', ar: 'تمرر lambda إلى collection.' },
    ],
  },
}
