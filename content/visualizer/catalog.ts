import type { CatalogEntry } from './types.ts'

/** The order is the order of learning. Ids never change, because links use them. */
export const catalog: { title: string; examples: CatalogEntry[] }[] = [
  {
    title: 'Values and references',
    examples: [
      {
        id: 'primitive-copy', title: 'Copy a primitive value', topic: 'cs101-review',
        objective: { en: 'Predict what stays in `a` after `b = a` and a later change of `b`.', ar: 'توقّع ما يبقى في `a` بعد `b = a` ثم تغيير `b`.' },
      },
      {
        id: 'shared-object', title: 'Two references, one object', topic: 'class-design-1',
        objective: { en: 'Explain why a change through `s2` is visible through `s1`.', ar: 'اشرح لماذا يظهر التغيير الذي تم عن طريق `s2` عند القراءة من `s1`.' },
      },
      {
        id: 'reassign-reference', title: 'Point a reference at another object', topic: 'class-design-1',
        objective: { en: 'Tell apart changing a variable and changing an object, and find the object that nothing refers to.', ar: 'فرّق بين تغيير المتغير وتغيير الكائن، وحدّد الكائن الذي لم يعد يشير إليه شيء.' },
      },
    ],
  },
  {
    title: 'Methods and parameters',
    examples: [
      {
        id: 'primitive-parameter', title: 'Pass a primitive value', topic: 'cs101-review',
        objective: { en: 'Explain why a method cannot change the `int` variable of its caller.', ar: 'اشرح لماذا لا تستطيع الدالة تغيير متغير `int` عند من استدعاها.' },
      },
      {
        id: 'object-parameter', title: 'Pass a reference value', topic: 'class-design-1',
        objective: { en: 'Explain how a method changes an object although Java copies every argument.', ar: 'اشرح كيف تغيّر الدالة كائنًا مع أن Java تنسخ كل قيمة تُمرَّر.' },
      },
      {
        id: 'reassign-parameter', title: 'Assign a new object to a parameter', topic: 'class-design-1',
        objective: { en: 'Prove with `replace` that Java passes arguments by value, also for references.', ar: 'أثبت عن طريق `replace` أن Java تمرّر المعاملات بالقيمة، حتى مع المراجع.' },
      },
    ],
  },
  {
    title: 'Objects and classes',
    examples: [
      {
        id: 'constructor-order', title: 'Order of the constructors', topic: 'inheritance-1',
        objective: { en: 'Put superclass constructor, field values and subclass constructor of one `new` in the right order.', ar: 'رتّب مُنشئ الصنف الأب وقيم الحقول ومُنشئ الصنف الابن عند تنفيذ `new` واحدة.' },
      },
      {
        id: 'static-and-instance', title: 'Static and instance fields', topic: 'class-design-2',
        objective: { en: 'Predict which field exists once and which exists in every `Ticket`.', ar: 'توقّع أي حقل موجود مرة واحدة وأي حقل موجود في كل `Ticket`.' },
      },
      {
        id: 'dynamic-dispatch', title: 'One call, two versions', topic: 'inheritance-2',
        objective: { en: 'Find the method that runs from the object and not from the type of the variable `pet`.', ar: 'حدّد الدالة التي تعمل من الكائن وليس من نوع المتغير `pet`.' },
      },
      {
        id: 'overload-and-override', title: 'Overloading and overriding', topic: 'polymorphism',
        objective: { en: 'Separate what the compiler decides for `show` from what the running program decides.', ar: 'افصل بين ما يقرره المترجم عند استدعاء `show` وما يقرره البرنامج أثناء التشغيل.' },
      },
    ],
  },
  {
    title: 'Arrays and lists',
    examples: [
      {
        id: 'array-references', title: 'Two variables, one array', topic: 'cs101-review',
        objective: { en: 'Predict the elements of `a` after changes through `b`, before and after `b` gets a new array.', ar: 'توقّع عناصر `a` بعد التغيير عن طريق `b`، قبل أن تأخذ `b` مصفوفة جديدة وبعد ذلك.' },
      },
      {
        id: 'array-loop', title: 'A loop over an array', topic: 'cs101-review',
        objective: { en: 'Follow `i` and `total` through every check of the condition, also the last one.', ar: 'تتبّع `i` و`total` في كل فحص للشرط، حتى الفحص الأخير.' },
      },
      {
        id: 'array-list', title: 'Insert into and remove from an ArrayList', topic: 'collections',
        objective: { en: 'Predict the indices after `add(0, ...)` and `remove(1)`, and what happens to the objects.', ar: 'توقّع أماكن العناصر بعد `add(0, ...)` و`remove(1)`، وما يحدث للكائنات نفسها.' },
      },
      {
        id: 'linked-list', title: 'Nodes of a LinkedList', topic: 'collections',
        objective: { en: 'Name the links that change when a node of a `LinkedList` is added or removed.', ar: 'حدّد الروابط التي تتغير عند إضافة عقدة إلى `LinkedList` أو حذفها.' },
      },
    ],
  },
  {
    title: 'Recursion and exceptions',
    examples: [
      {
        id: 'recursion', title: 'A method that calls itself', topic: 'cs101-review',
        objective: { en: 'Follow the calls of `factorial` down to the base case and the results on the way back.', ar: 'تتبّع استدعاءات `factorial` حتى الحالة الأساسية، ثم النتائج في طريق العودة.' },
      },
      {
        id: 'exception-path', title: 'The path of an exception', topic: 'exceptions-files-lambdas',
        objective: { en: 'Name the calls that end, the `finally` that runs and the `catch` that stops the exception.', ar: 'حدّد الاستدعاءات التي تنتهي، و`finally` التي تعمل، و`catch` التي توقف الاستثناء.' },
      },
    ],
  },
]

export const entries = catalog.flatMap((g) => g.examples)
