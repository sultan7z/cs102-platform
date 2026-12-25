import type { Text } from './types.ts'

export interface Difference { id: string; when: (facts: { code: string; stdout: string; stderr: string; end: string }) => boolean; say: Text }

/** Places where a run in the browser can differ from NetBeans. Shown next to the result they affect. */
export const differences: Difference[] = [
  {
    id: 'timeout',
    when: ({ end }) => end === 'timeout' || end === 'lost',
    say: {
      en: 'This app stops a program after 5 seconds. NetBeans would keep running it until you press Stop.',
      ar: 'يوقف هذا التطبيق البرنامج بعد 5 ثوانٍ. أما NetBeans فيستمر في تشغيله حتى تضغط Stop.',
    },
  },
  {
    id: 'depth',
    when: ({ stderr, stdout }) => /StackOverflowError/.test(stderr + stdout),
    say: {
      en: 'This app stops at 1,000 calls inside each other, because phones have little stack memory. Real Java allows many more. A recursion that never ends fails in both.',
      ar: 'يتوقف هذا التطبيق عند 1,000 استدعاء متداخل لأن ذاكرة المكدس في الجوال صغيرة. وتسمح Java الحقيقية بعدد أكبر بكثير. أما الاستدعاء الذاتي الذي لا ينتهي فيفشل في الاثنين.',
    },
  },
  {
    id: 'trace',
    when: ({ stderr }) => /^\s+at (java|sun)\./m.test(stderr),
    say: {
      en: 'Lines that start with `at java.` come from the Java library. NetBeans also shows line numbers for them. The lines for your own files are the same.',
      ar: 'الأسطر التي تبدأ بـ `at java.` تأتي من مكتبة Java. ويعرض NetBeans أرقام أسطرها أيضًا. أما أسطر ملفاتك فهي متطابقة.',
    },
  },
  {
    id: 'hash',
    when: ({ stdout }) => /[A-Za-z\]]@[0-9a-f]{3,8}\b/.test(stdout),
    say: {
      en: 'The number after `@` comes from the object\'s hash code. It is different on every computer, and sometimes on every run.',
      ar: 'الرقم بعد `@` يأتي من hash code الخاص بالكائن. ويختلف من جهاز إلى آخر، وأحيانًا من تشغيل إلى آخر.',
    },
  },
  {
    id: 'nio-append',
    when: ({ code }) => /\bAPPEND\b/.test(code),
    say: {
      en: 'Appending with `StandardOpenOption.APPEND` overwrites the start of the file here. Use `new FileWriter(name, true)`, which works, or test this in NetBeans.',
      ar: 'الإضافة باستخدام `StandardOpenOption.APPEND` تكتب فوق بداية الملف هنا. استخدم `new FileWriter(name, true)` فهي تعمل، أو جرّب ذلك في NetBeans.',
    },
  },
  {
    id: 'files',
    when: ({ code }) => /\b(FileWriter|PrintWriter|FileReader|FileOutputStream|FileInputStream|new File|Paths?\.)\b/.test(code),
    say: {
      en: 'Files live in a temporary folder in the browser, and every run starts with an empty one. In NetBeans they stay in the project folder until you delete them.',
      ar: 'توجد الملفات في مجلد مؤقت داخل المتصفح، ويبدأ كل تشغيل بمجلد فارغ. أما في NetBeans فتبقى في مجلد المشروع حتى تحذفها.',
    },
  },
]
