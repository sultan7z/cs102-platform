import type { Text } from './types.ts'

/** The checklist asks questions and never gives project code. `topic` links to the lesson that helps. */
export interface ProjectPart {
  title: string
  say: Text
  notes?: { id: string; label: string; hint?: string; long?: true; topic?: string }[]
  checks?: { id: string; text: string; topic?: string }[]
}

export const project: ProjectPart[] = [
  {
    title: 'Ask your instructor',
    say: {
      en: 'The syllabus only says that the project is a team command-line Java app. Get these answers before you plan, and write them down here.',
      ar: 'يذكر المنهج فقط أن المشروع تطبيق Java جماعي يعمل من سطر الأوامر. احصل على هذه الإجابات قبل التخطيط واكتبها هنا.',
    },
    notes: [
      { id: 'due', label: 'When is it due, and are there earlier steps?' },
      { id: 'team', label: 'How many people may be in a team?' },
      { id: 'required', label: 'Which parts are required?', hint: 'Files? An interface? A certain number of classes?', long: true },
      { id: 'handin', label: 'What do we hand in, and do we present it?' },
    ],
  },
  {
    title: 'Plan the app',
    say: {
      en: 'Choose something small that you know well. If one sentence is not enough to explain it, make it smaller. Agree on the classes together before anyone writes code.',
      ar: 'اختاروا فكرة صغيرة تعرفونها جيدًا. إذا لم تكفِ جملة واحدة لشرحها فصغّروها. واتفقوا على الأصناف معًا قبل أن يكتب أي شخص الكود.',
    },
    notes: [
      { id: 'idea', label: 'The app in one sentence', hint: 'Who uses it, and what for?' },
      { id: 'commands', label: 'What can the user do?', hint: 'One action per line, five to eight are enough', long: true },
      { id: 'classes', label: 'The classes', hint: 'Name: what it knows, what it does', long: true },
      { id: 'roles', label: 'Who does what, and until when?', long: true },
    ],
    checks: [
      { id: 'one-job', text: 'Each class has one job, and its name says which.' },
      { id: 'diagram', text: 'We drew a class diagram on paper, and everyone agrees with it.' },
      { id: 'first', text: 'We chose the smallest version that already works, and we build that first.' },
      { id: 'share', text: 'We know how we share the code and who puts it together.' },
    ],
  },
  {
    title: 'Where is each OOP idea in our app?',
    say: {
      en: 'The project tests all OOP concepts. Write the class or method where each one appears. If a place feels forced, look for a better one. An empty line shows what is missing.',
      ar: 'يختبر المشروع كل مفاهيم البرمجة الكائنية. اكتب الصنف أو الدالة التي يظهر فيها كل مفهوم. إذا بدا المكان مصطنعًا فابحث عن مكان أفضل. والسطر الفارغ يبين ما ينقصكم.',
    },
    notes: [
      { id: 'encapsulation', label: 'Encapsulation', hint: 'Which rule does a class protect?', topic: 'class-design-2' },
      { id: 'constructors', label: 'Constructors', hint: 'Which object is complete right from the start?', topic: 'class-design-1' },
      { id: 'static', label: 'Static member', hint: 'What belongs to the class and not to one object?', topic: 'class-design-2' },
      { id: 'inheritance', label: 'Inheritance', hint: 'Which sentence "X is a Y" is really true?', topic: 'inheritance-1' },
      { id: 'polymorphism', label: 'Polymorphism', hint: 'Which call does different things for different objects?', topic: 'polymorphism' },
      { id: 'abstract', label: 'Abstract class', hint: 'Which parent makes no sense as an object?', topic: 'polymorphism' },
      { id: 'interface', label: 'Interface', hint: 'Which different classes can do the same thing?', topic: 'polymorphism' },
      { id: 'compare', label: 'Comparable or Comparator', hint: 'What do we sort, and by what?', topic: 'polymorphism' },
      { id: 'collections', label: 'Collections', hint: 'Which one, and why this one?', topic: 'collections' },
      { id: 'generics', label: 'Generics', hint: 'Where do we write < > ourselves?', topic: 'generics' },
      { id: 'exceptions', label: 'Exceptions', hint: 'What can go wrong, and who handles it?', topic: 'exceptions-files-lambdas' },
      { id: 'files', label: 'Text files', hint: 'What must still be there tomorrow?', topic: 'exceptions-files-lambdas' },
    ],
  },
  {
    title: 'Review the code',
    say: {
      en: 'Do this with a part that a teammate wrote, not with your own. Tick a point only after you looked at the code or ran it.',
      ar: 'افعل هذا مع جزء كتبه زميل في الفريق وليس مع كودك. ضع العلامة فقط بعد أن تنظر إلى الكود أو تشغّله.',
    },
    checks: [
      { id: 'private', text: 'Every field is private, and there is a setter only where a value really changes.', topic: 'class-design-2' },
      { id: 'invalid', text: 'No object can get into an impossible state, such as a negative price.', topic: 'class-design-2' },
      { id: 'instanceof', text: 'There are no long chains of if and instanceof where an overridden method would do.', topic: 'inheritance-2' },
      { id: 'override', text: 'Every overriding method has @Override.', topic: 'inheritance-1' },
      { id: 'types', text: 'Variables and parameters use the superclass or interface when the exact class does not matter.', topic: 'polymorphism' },
      { id: 'input', text: 'Only one class reads from the keyboard. The others can be tested without typing.' },
      { id: 'duplicate', text: 'The same code does not appear twice.' },
      { id: 'letters', text: 'Letters where a number is expected do not crash the app. We tried it.', topic: 'exceptions-files-lambdas' },
      { id: 'empty', text: 'An empty line and an unknown command do not crash it either. We tried both.' },
      { id: 'missing-file', text: 'The app starts when its data file is missing or empty. We tried it.', topic: 'exceptions-files-lambdas' },
      { id: 'catch', text: 'No catch block is empty.', topic: 'exceptions-files-lambdas' },
    ],
  },
  {
    title: 'Before you hand it in',
    say: {
      en: 'Do this at least two days early. Most problems on the last evening come from putting the parts together, not from the code itself.',
      ar: 'افعلوا ذلك قبل الموعد بيومين على الأقل. معظم مشاكل الليلة الأخيرة تأتي من جمع الأجزاء وليس من الكود نفسه.',
    },
    checks: [
      { id: 'netbeans', text: 'Clean and Build works in NetBeans 8.2 without errors.' },
      { id: 'other-computer', text: 'It runs on a computer that is not ours. File names have no path such as C:\\Users.' },
      { id: 'explain', text: 'Every member can explain every class, also the ones they did not write.' },
      { id: 'demo', text: 'We played through the demo once from start to end, with the same data.' },
      { id: 'answers', text: 'We compared the app with the answers of the instructor above.' },
      { id: 'backup', text: 'There is a copy in a second place.' },
    ],
  },
]
