import { java } from '../../types.ts'
import type { VisualExample } from '../types.ts'

export const example: VisualExample = {
  files: {
    'Main.java': java`
class Animal {
    String speak() {
        return "...";
    }
}

class Dog extends Animal {
    @Override
    String speak() {
        return "Woof";
    }
}

public class Main {
    public static void main(String[] args) {
        Animal pet = new Dog();
        System.out.println(pet.speak());
        pet = new Animal();
        System.out.println(pet.speak());
    }
}
`,
  },
  notes: [
    {
      on: { kind: 'constructor-enter', line: 'new Dog()' },
      why: { en: '`Dog` has no constructor in the source, so the compiler gave it one without parameters. It only calls the constructor of `Animal`.', ar: 'لا يوجد مُنشئ مكتوب في `Dog`، لذلك أعطاه المترجم مُنشئًا بلا معاملات. وكل ما يفعله هو استدعاء مُنشئ `Animal`.' },
    },
    {
      on: { kind: 'declare', line: 'Animal pet' },
      why: { en: 'The declared type of the variable is `Animal`. The runtime type of the object is `Dog`. This is allowed, because every `Dog` is an `Animal`.', ar: 'النوع المعلن للمتغير هو `Animal`. ونوع الكائن أثناء التشغيل هو `Dog`. هذا مسموح لأن كل `Dog` هو `Animal`.' },
      mistake: { en: 'The assignment does not change the object. It stays a `Dog`, also behind a variable of type `Animal`.', ar: 'لا يغيّر الإسناد الكائن. يبقى الكائن `Dog` حتى خلف متغير من نوع `Animal`.' },
    },
    {
      on: { kind: 'method-call', line: 'pet.speak()', nth: 1 },
      why: { en: 'Two decisions. The compiler looked at the declared type `Animal` and checked that it has `speak()`. The running program looks at the object, finds a `Dog` and runs the version of `Dog`.', ar: 'هنا قراران. نظر المترجم إلى النوع المعلن `Animal` وتأكد أن فيه `speak()`. أما البرنامج أثناء التشغيل فينظر إلى الكائن، ويجده `Dog`، فيشغّل نسخة `Dog`.' },
      deeper: { en: 'This is called dynamic dispatch. It works for instance methods that a subclass overrides. Fields, static methods and private methods are chosen by the declared type.', ar: 'يسمى هذا dynamic dispatch. وهو يعمل مع دوال الكائن التي يعيد الصنف الابن تعريفها. أما الحقول والدوال `static` و`private` فتُختار حسب النوع المعلن.' },
    },
    {
      on: { kind: 'method-call', line: 'pet.speak()', nth: 2 },
      why: { en: 'The source line is the same as before, and so is the declared type. The object is another one, so another version runs.', ar: 'السطر هو نفسه كما في المرة السابقة، والنوع المعلن للمتغير `pet` هو نفسه. لكن الكائن مختلف، لذلك تعمل نسخة أخرى.' },
    },
  ],
  checkpoints: [
    {
      on: { kind: 'method-call', line: 'pet.speak()', nth: 1 },
      ask: { method: true },
      question: { en: '`pet` is declared as `Animal`. Which method will run for `pet.speak()`?', ar: 'أُعلن `pet` من نوع `Animal`. أي دالة ستعمل عند `pet.speak()`؟' },
      options: ['Animal.speak()', 'Dog.speak()'],
      mistake: { en: 'The type of the variable decides only what may be called. The object decides which version runs.', ar: 'يحدد نوع المتغير ما يجوز استدعاؤه فقط. أما الكائن `Dog` فهو الذي يحدد النسخة التي تعمل.' },
    },
  ],
}
