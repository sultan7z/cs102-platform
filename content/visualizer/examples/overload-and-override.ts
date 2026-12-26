import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
class Printer {
    void show(Object o) {
        System.out.println("Object " + o);
    }

    void show(String s) {
        System.out.println("String " + s);
    }
}

class LoudPrinter extends Printer {
    @Override
    void show(Object o) {
        System.out.println("OBJECT " + o + "!");
    }
}

public class Main {
    public static void main(String[] args) {
        Printer p = new LoudPrinter();
        Object text = "hi";
        p.show(text);
        p.show("hi");
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'declare', line: 'Object text' },
      why: { en: 'The declared type of `text` is `Object`, although the value is a string. The compiler will only use the declared type.', ar: 'النوع المعلن للمتغير `text` هو `Object` مع أن القيمة نص. وسيستخدم المترجم النوع المعلن فقط.' },
    },
    {
      on: { kind: 'method-call', line: 'p.show(text)' },
      why: { en: 'First decision, by the compiler: `text` is declared as `Object`, so the signature is `show(Object)`. This is overloading. Second decision, while running: the object is a `LoudPrinter`, which overrides `show(Object)`, so its version runs.', ar: 'القرار الأول للمترجم: أُعلن `text` من نوع `Object`، لذلك التوقيع هو `show(Object)`. هذا هو overloading. القرار الثاني أثناء التشغيل: الكائن `LoudPrinter` يعيد تعريف `show(Object)`، لذلك تعمل نسخته.' },
      mistake: { en: 'Java does not look at the value of `text` to choose between overloads. At run time the signature is already fixed.', ar: 'لا تنظر Java إلى قيمة `text` لتختار بين الدوال ذات الاسم الواحد. فالتوقيع محدد قبل التشغيل.' },
      deeper: { en: 'Overloading: same name, other parameters, chosen by the compiler. Overriding: same signature in a subclass, chosen by the object.', ar: 'في overloading يكون الاسم نفسه والمعاملات مختلفة، ويختار المترجم. وفي overriding يكون التوقيع نفسه في صنف ابن مثل `LoudPrinter`، ويختار الكائن.' },
    },
    {
      on: { kind: 'method-call', line: 'p.show("hi")' },
      why: { en: 'The argument is a string literal, so the compiler chooses the closest match `show(String)`. `LoudPrinter` does not override this one, so the inherited version of `Printer` runs.', ar: 'المعامل نص مكتوب مباشرة، لذلك يختار المترجم الأقرب وهو `show(String)`. ولا يعيد `LoudPrinter` تعريفها، فتعمل النسخة الموروثة من `Printer`.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'method-call', line: 'p.show(text)' },
      ask: { method: true },
      question: { en: '`text` is declared as `Object` and holds `"hi"`. Which method runs for `p.show(text)`?', ar: 'أُعلن `text` من نوع `Object` ويحمل `"hi"`. أي دالة تعمل عند `p.show(text)`؟' },
      options: ['Printer.show(Object)', 'Printer.show(String)', 'LoudPrinter.show(Object)'],
      mistake: { en: '`show(String)` would need an argument with the declared type `String`. `Printer.show(Object)` would run if the object were a plain `Printer`.', ar: 'تحتاج `show(String)` إلى معامل نوعه المعلن `String`. وكانت `Printer.show(Object)` ستعمل لو كان الكائن `Printer` عاديًا.' },
    },
    {
      on: { kind: 'output', line: '"String "' },
      ask: { output: true },
      question: { en: 'What does `p.show("hi")` print?', ar: 'ماذا يطبع `p.show("hi")`؟' },
      options: ['String hi', 'OBJECT hi!', 'Object hi'],
      mistake: { en: 'The object is a `LoudPrinter`, but it has its own version only for `show(Object)`. The call was compiled as `show(String)`.', ar: 'الكائن هو `LoudPrinter`، لكن له نسخة خاصة من `show(Object)` فقط. أما هذا الاستدعاء فاختار له المترجم `show(String)`.' },
    },
  ],
}
