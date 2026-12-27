import type { Text } from '../../content/types.ts'
import type { ExecutionEvent, JavaValue, Note } from '../../content/visualizer/types.ts'
import { valueText } from './describe.ts'
import type { ExecutionState } from './engine.ts'

export interface ExecutionExplanation {
  /** What just happened. */
  what: Text
  /** Why it happened. */
  why?: Text
  mistake?: Text
  deeper?: Text
}

const text = (en: string, ar: string): Text => ({ en, ar })
const code = (s: string) => `\`${s.replaceAll('`', "'")}\``
const named = (value: JavaValue) => code(valueText(value))

const isReference = (v: JavaValue) => v.kind === 'reference'

/** "a copy of the value 10 from `a`" and its Arabic. A calculated value is not called a copy. A string is an object too, so its reference is copied. */
function stored(value: JavaValue, from?: string): Text {
  const v = named(value)
  if (value.kind === 'string') return from ? text(`a copy of the reference in ${code(from)}, so both mean the string ${v}`, `نسخة من المرجع الموجود في ${code(from)}، فكلاهما يعني النص ${v}`) : text(`a reference to the string ${v}`, `مرجعًا إلى النص ${v}`)
  if (value.kind === 'null') return text('`null`, so it leads to no object', 'القيمة `null`، أي أنه لا يقود إلى أي كائن')
  if (isReference(value)) return from ? text(`a copy of the reference in ${code(from)}, which leads to ${v}`, `نسخة من المرجع الموجود في ${code(from)}، وهو يقود إلى ${v}`) : text(`a reference to ${v}`, `مرجعًا إلى ${v}`)
  return from ? text(`a copy of the value ${v} from ${code(from)}`, `نسخة من القيمة ${v} الموجودة في ${code(from)}`) : text(`the value ${v}`, `القيمة ${v}`)
}

function explainKind(event: ExecutionEvent, before: ExecutionState, after: ExecutionState): ExecutionExplanation {
  const caller = before.frames.at(-2)
  switch (event.kind) {
    case 'program-start': return {
      what: text('Java has loaded the program and looks for `main`.', 'حمّلت Java البرنامج وتبحث عن الدالة `main`.'),
      why: text('Every program starts in `main`. The order of the classes in the file does not matter.', 'يبدأ كل برنامج من `main`. ولا يهم ترتيب الأصناف في الملف.'),
    }
    case 'program-end': return {
      what: text('`main` is over, so the program ends.', 'انتهت `main`، لذلك ينتهي البرنامج.'),
      why: text('No method is left on the stack. The complete output is in the console.', 'لم تبق أي دالة في الـ stack. والمخرجات كاملة في لوحة المخرجات.'),
    }
    case 'class-init': return {
      what: text(`Java prepares the class ${code(event.class.name)}. Its \`static\` fields start with a default value.`, `تجهّز Java الصنف ${code(event.class.name)}. وتبدأ حقوله من نوع \`static\` بقيمة افتراضية.`),
      why: text('A class is prepared once, when the program uses it for the first time. `static` fields belong to it and not to an object.', 'يُجهَّز الصنف مرة واحدة عندما يستخدمه البرنامج أول مرة. حقول `static` تخص الصنف وليس كائنًا معينًا.'),
    }
    case 'method-call': {
      const { compiled, runs, receiver } = event
      const own = receiver && isReference(receiver) ? valueText(receiver) : undefined
      return {
        what: own
          ? text(`The program calls ${code(compiled)} on ${code(own)}. The version that runs is ${code(runs)}.`, `يستدعي البرنامج ${code(compiled)} على الكائن ${code(own)}. والنسخة التي تعمل هي ${code(runs)}.`)
          : text(`The program calls ${code(runs)}.`, `يستدعي البرنامج ${code(runs)}.`),
        why: own
          ? text('The compiler chose the name and the parameter types from the declared types. While running, the class of the object decides which version runs: Java looks there first and then in its superclass.', 'اختار المترجم الاسم وأنواع المعاملات من الأنواع المعلنة. وأثناء التشغيل يحدد صنف الكائن النسخة التي تعمل: تبحث Java فيه أولًا ثم في الصنف الأب.')
          : text('A `static` method belongs to the class. The compiler has already decided which one is meant, and no object is involved.', 'الدالة من نوع `static` تخص الصنف. وقد حدد المترجم الدالة المقصودة قبل التشغيل، ولا يوجد كائن في هذا الاستدعاء.'),
      }
    }
    case 'constructor-enter': {
      const how = event.via === 'new' ? undefined : event.via
      return {
        what: how
          ? text(`The constructor calls ${code(event.runs)} for the same object ${code(event.id)}.`, `يستدعي هذا المُنشئ مُنشئًا آخر هو ${code(event.runs)} للكائن نفسه ${code(event.id)}.`)
          : text(`The constructor ${code(event.runs)} is called for the new object ${code(event.id)}.`, `يُستدعى المُنشئ ${code(event.runs)} للكائن الجديد ${code(event.id)}.`),
        why: event.implicit
          ? text('The source has no `super(...)` here, so the compiler added `super()`. The superclass always comes first.', 'لا توجد `super(...)` في هذا المكان، لذلك أضاف المترجم `super()`. الصنف الأب يأتي أولًا دائمًا.')
          : how === 'super' ? text('Each class sets up its own fields. The superclass comes first, so that the subclass can rely on it. `super(...)` creates no second object.', 'كل صنف يجهّز حقوله. ويأتي الصنف الأب أولًا ليعتمد عليه الصنف الابن. لا تنشئ `super(...)` كائنًا ثانيًا.')
            : how === 'this' ? text('`this(...)` hands the work to another constructor of the same class.', 'تنقل `this(...)` العمل إلى مُنشئ آخر في الصنف نفسه.')
              : text('A constructor does not create the object, `new` did that. It gives the object its first state and returns nothing.', 'المُنشئ لا ينشئ الكائن، فقد فعلت `new` ذلك. إنه يعطي الكائن حالته الأولى ولا يرجع شيئًا.'),
      }
    }
    case 'frame-push': return {
      what: event.frame.kind === 'initializer'
        ? text(`A frame for the static part of ${code(event.frame.class)} is put on the stack.`, `يوضع إطار للجزء الثابت (static) من ${code(event.frame.class)} في الـ stack.`)
        : text(`A new frame for ${code(event.frame.method)} is put on top of the stack.`, `يوضع إطار جديد للاستدعاء ${code(event.frame.method)} في أعلى الـ stack.`),
      why: event.frame.self
        ? text('Every call gets a frame of its own for its parameters and local variables. `this` leads to the object that the call belongs to.', 'لكل استدعاء إطار خاص به لمعاملاته ومتغيراته المحلية. ويقود `this` إلى الكائن الذي يخصه هذا الاستدعاء.')
        : before.frames.length
          ? text(`Every call gets a frame of its own for its parameters and local variables. ${code(before.frames.at(-1)!.method)} waits below until this call is over.`, `لكل استدعاء إطار خاص به لمعاملاته ومتغيراته المحلية. وينتظر ${code(before.frames.at(-1)!.method)} في الأسفل حتى ينتهي هذا الاستدعاء.`)
          : text('Every call gets a frame of its own for its parameters and local variables. The parameter `args` is empty here and is not drawn.', 'لكل استدعاء إطار خاص به لمعاملاته ومتغيراته المحلية. المعامل `args` فارغ هنا ولا نرسمه.'),
    }
    case 'bind': {
      const s = stored(event.value, event.from)
      return {
        what: event.from === event.name && caller
          ? text(`The parameter ${code(event.name)} gets ${s.en}. That one is a variable of ${code(caller.method)} and only has the same name.`, `يأخذ المعامل ${code(event.name)} ${s.ar}. وذاك متغير آخر في ${code(caller.method)} له الاسم نفسه فقط.`)
          : text(`The parameter ${code(event.name)} gets ${s.en}.`, `يأخذ المعامل ${code(event.name)} ${s.ar}.`),
        why: isReference(event.value) || event.value.kind === 'string'
          ? text('Java passes arguments by value. Here the value is a reference, so the reference is copied and the object is not.', 'تمرّر Java المعاملات بالقيمة. والقيمة هنا مرجع، لذلك يُنسخ المرجع ولا يُنسخ الكائن.')
          : text(`Java passes arguments by value. ${code(event.name)} is a new variable of this call.`, `تمرّر Java المعاملات بالقيمة. والمعامل ${code(event.name)} متغير جديد يخص هذا الاستدعاء.`),
      }
    }
    case 'declare': {
      const s = stored(event.value, event.from)
      return {
        what: text(`The new variable ${code(event.name)} gets ${s.en}.`, `يأخذ المتغير الجديد ${code(event.name)} ${s.ar}.`),
        why: isReference(event.value)
          ? text(`Its declared type is ${code(event.type)}. The variable holds only the reference. The object stays on the heap.`, `نوعه المعلن هو ${code(event.type)}. يحمل المتغير المرجع فقط، ويبقى الكائن في الـ heap.`)
          : text(`Its type is ${code(event.type)}. A local variable exists from its declaration to the end of its block.`, `نوعه ${code(event.type)}. يوجد المتغير المحلي من تعريفه حتى نهاية الكتلة التي كُتب فيها.`),
      }
    }
    case 'assign': {
      const s = stored(event.value, event.from)
      const old = before.frames.at(-1)?.variables.find((v) => v.name === event.name)
      return {
        what: text(`The variable ${code(event.name)} now holds ${s.en}. Before it was ${old ? named(old.value) : '`null`'}.`, `يحمل المتغير ${code(event.name)} الآن ${s.ar}. وكانت قيمته قبل ذلك ${old ? named(old.value) : '`null`'}.`),
        why: [event.value, old?.value].some((v) => v?.kind === 'reference')
          ? text('An assignment to a variable changes where it leads. It does not change any object.', `الإسناد إلى المتغير ${code(event.name)} يغيّر الكائن الذي يقود إليه. ولا يغيّر أي كائن.`)
          : text('Java first works out the right side and then replaces the old value on the left side.', `تحسب Java الجهة اليمنى أولًا، ثم تستبدل القيمة القديمة في ${code(event.name)}.`),
      }
    }
    case 'allocate': {
      const o = event.object
      if (o.implicit) return {
        what: text(`Java itself creates the exception ${code(o.id)}.`, `تنشئ Java بنفسها الاستثناء ${code(o.id)}.`),
        why: text('The line asked for something that is not possible. The program has no `new` for this object.', 'طلب السطر شيئًا غير ممكن. ولا توجد `new` في البرنامج لهذا الكائن.'),
      }
      const fields = o.fields?.length && !o.library
      return {
        what: text(`${code('new')} creates the object ${code(o.id)} on the heap.${fields ? ' Its fields start with a default value.' : ''}`, `تنشئ ${code('new')} الكائن ${code(o.id)} في الـ heap.${fields ? ' وتبدأ حقوله بقيمة افتراضية.' : ''}`),
        why: o.library
          ? text(`${code(o.type)} is a class of the Java library. Its constructor has already run. Its inner steps are not shown.`, `الصنف ${code(o.type)} من مكتبة Java. وقد عمل مُنشئه، ولا نعرض خطواته الداخلية.`)
          : text(`Only ${code('new')} creates an object of this class. The default is ${code('0')} for numbers, ${code('false')} for ${code('boolean')} and ${code('null')} for references.`, `لا تنشئ كائنًا من هذا الصنف إلا ${code('new')}. القيمة الافتراضية هي ${code('0')} للأعداد و${code('false')} لنوع ${code('boolean')} و${code('null')} للمراجع.`),
      }
    }
    case 'allocate-array': {
      const n = event.object.elements?.length ?? 0
      return {
        what: text(`Java creates the array ${code(event.object.id)} on the heap with \`length\` ${n}.`, `تنشئ Java المصفوفة ${code(event.object.id)} في الـ heap، وطولها \`length\` هو ${n}.`),
        why: text('An array is an object with a fixed length. Its elements start with `0`, `false` or `null`.', 'المصفوفة كائن طوله ثابت. وتبدأ عناصرها بالقيمة `0` أو `false` أو `null`.'),
      }
    }
    case 'field-init': {
      const place = event.class ? `${event.class}.${event.field}` : event.field
      return {
        what: text(`The field ${code(place)} gets its first value from its declaration: ${named(event.value)}.`, `يأخذ الحقل ${code(place)} قيمته الأولى من سطر تعريفه: ${named(event.value)}.`),
        why: event.class
          ? text('This happens once, while the class is prepared, and not again for every object. The field is `static`.', 'يحدث هذا مرة واحدة أثناء تجهيز الصنف، ولا يتكرر مع كل كائن. فالحقل من نوع `static`.')
          : text('Java writes the values beside the fields after `super(...)` and before the rest of the constructor.', 'تكتب Java القيم المكتوبة بجانب الحقول بعد `super(...)` وقبل بقية المُنشئ.'),
      }
    }
    case 'field-write': {
      const s = stored(event.value, event.from)
      return event.class
        ? {
            what: text(`The static field ${code(`${event.class}.${event.field}`)} now holds ${s.en}.`, `يحمل الحقل الثابت ${code(`${event.class}.${event.field}`)} الآن ${s.ar}.`),
            why: text('There is one such field for the whole class. Every object sees the change, because `static` means shared.', 'يوجد حقل واحد منه للصنف كله. ويظهر التغيير لكل الكائنات لأن `static` تعني أنه مشترك.'),
          }
        : {
            what: text(`The field ${code(event.field)} of ${code(event.id!)} now holds ${s.en}.`, `يحمل الحقل ${code(event.field)} في الكائن ${code(event.id!)} الآن ${s.ar}.`),
            why: text('The object changes, and no variable does. Everyone who has a reference to it sees the new value.', `تغيّر الكائن ${code(event.id!)} ولم يتغير أي متغير. ويرى القيمة الجديدة كل من يحمل مرجعًا إليه.`),
          }
    }
    case 'element-write': {
      const s = stored(event.value, event.from)
      return {
        what: text(`The element with index ${code(String(event.index))} of ${code(event.id)} gets ${s.en}.`, `يأخذ العنصر رقم ${code(String(event.index))} في ${code(event.id)} ${s.ar}.`),
        why: text('An array counts from `0`. Writing an element changes the array itself, for every variable that leads to it.', 'يبدأ العد في المصفوفة من `0`. وكتابة عنصر تغيّر المصفوفة نفسها عند كل متغير يقود إليها.'),
      }
    }
    case 'collection': return {
      what: text(`${code(event.call)} changes the list ${code(event.id)}.`, `الدالة ${code(event.call)} تغيّر القائمة ${code(event.id)}.`),
      why: text('The class of the library does this work inside. Its steps are not shown, only the result that Java 8 has in memory after the call.', 'يقوم صنف المكتبة بهذا العمل في داخله. لا نعرض خطواته، بل النتيجة الموجودة في ذاكرة Java 8 بعد الاستدعاء.'),
    }
    case 'branch': return {
      what: text(`The condition ${code(event.condition)} is ${code(String(event.result))}.`, `نتيجة الشرط ${code(event.condition)} هي ${code(String(event.result))}.`),
      why: event.result
        ? text('The block after `if` runs.', 'لذلك تعمل الكتلة التي بعد `if`.')
        : text('The block after `if` is skipped. If there is an `else`, it runs.', 'لذلك تُتخطى الكتلة التي بعد `if`. وإذا وُجدت `else` فإنها تعمل.'),
    }
    case 'loop': return event.each
      ? {
          what: event.result ? text(`There is another element. Round ${event.round} of the \`for\` starts.`, `يوجد عنصر آخر. تبدأ الدورة ${event.round} من \`for\`.`) : text('There is no other element, so the `for` ends.', 'لا يوجد عنصر آخر، لذلك تنتهي `for`.'),
          why: text('This kind of `for` takes one element after the other. It has no index.', 'يأخذ هذا النوع من `for` عنصرًا بعد عنصر. وليس فيه رقم للمكان.'),
        }
      : {
          what: text(`Check ${event.round} of the loop: ${code(event.condition)} is ${code(String(event.result))}.`, `الفحص رقم ${event.round} للحلقة: نتيجة ${code(event.condition)} هي ${code(String(event.result))}.`),
          why: event.result
            ? text('So the body of the loop runs now. After it, the condition is checked again.', 'لذلك يعمل جسم الحلقة الآن. ثم يُفحص الشرط من جديد.')
            : text(`The loop ends, and the program goes on below it.${event.gone?.length ? ` ${event.gone.map(code).join(', ')} existed only inside.` : ''}`, `تنتهي الحلقة ويكمل البرنامج بعدها.${event.gone?.length ? ` وكان ${event.gone.map(code).join(' و')} موجودًا داخلها فقط.` : ''}`),
        }
    case 'output': {
      const printed = code(event.text.replace(/\n$/, '') || ' ')
      const gone = (event.gone ?? []).map(code)
      const [one, list] = [gone.length === 1, gone.join(', ')]
      return {
        what: gone.length
          ? text(`The program prints ${printed}. The block ends right after that, so ${list} ${one ? 'leaves its' : 'leave their'} scope.`, `يطبع البرنامج ${printed}. وتنتهي الكتلة بعد ذلك مباشرة، ${one ? `فيخرج ${list} من نطاقه` : `فتخرج المتغيرات ${gone.join('، ')} من نطاقها`} (scope).`)
          : text(`The program prints ${printed}.`, `يطبع البرنامج ${printed}.`),
        why: gone.length
          ? text(`Two things happen here. First \`System.out\` prints the value between the parentheses. Then the block is over. ${list} ${one ? 'disappears because its' : 'disappear because their'} block is over, not because of the printing.`, `يحدث هنا أمران. أولًا تطبع \`System.out\` القيمة الموجودة بين القوسين. ثم تنتهي الكتلة. ${one ? `يختفي ${list} لأن كتلته انتهت` : `تختفي ${gone.join('، ')} لأن كتلتها انتهت`}، وليس بسبب الطباعة.`)
          : text('First Java works out the value between the parentheses. This can change memory, as in `println(i++)`. Then `System.out` prints the result, and that only adds text to the output.', 'تحسب Java القيمة الموجودة بين القوسين أولًا. وقد يغيّر هذا الحساب الذاكرة، كما في `println(i++)`. ثم تطبع `System.out` النتيجة، وهذا يضيف نصًا إلى المخرجات فقط.'),
      }
    }
    case 'method-return': return event.value
      ? {
          what: text(`${code(event.runs)} is finished and returns ${named(event.value)}.`, `انتهت ${code(event.runs)} وترجع ${named(event.value)}.`),
          why: isReference(event.value)
            ? text('The method gives back a copy of a reference. The object itself stays where it is.', 'ترجع الدالة نسخة من مرجع. أما الكائن نفسه فيبقى في مكانه في الـ heap.')
            : text('`return` ends the method at once. The value goes to the place where the method was called.', 'تنهي `return` الدالة فورًا. وتذهب القيمة إلى المكان الذي استُدعيت منه الدالة.'),
        }
      : {
          what: text(`${code(event.runs)} is finished. It returns no value.`, `انتهت ${code(event.runs)}. وهي لا ترجع أي قيمة.`),
          why: text('A `void` method ends at its last line or at a `return` without a value.', 'تنتهي الدالة من نوع `void` عند سطرها الأخير أو عند `return` بلا قيمة.'),
        }
    case 'constructor-exit': return {
      what: text(`The constructor ${code(event.runs)} is finished for ${code(event.id)}.`, `انتهى المُنشئ ${code(event.runs)} للكائن ${code(event.id)}.`),
      why: caller?.kind === 'constructor' && caller.self?.id === event.id
        ? text(`The part of this class is ready. Now ${code(caller.method)} goes on with the same object.`, `أصبح الجزء الخاص بهذا الصنف جاهزًا. والآن يكمل ${code(caller.method)} العمل على الكائن نفسه.`)
        : text('The object is ready. The result of `new` is a reference to it.', 'أصبح الكائن جاهزًا. ونتيجة `new` هي مرجع إليه.'),
    }
    case 'frame-pop': {
      const gone = before.frames.at(-1)
      const names = [...gone?.variables ?? []].map((v) => code(v.name))
      const value = gone?.returns
      const next = after.frames.at(-1)
      return {
        what: text(`The frame of ${code(gone?.method ?? '')} disappears${names.length ? `, and ${names.join(', ')} with it` : ''}.`, `يختفي إطار ${code(gone?.method ?? '')}${names.length ? `، ويختفي معه ${names.join(' و')}` : ''}.`),
        why: before.flying
          ? text('The exception ended this call. It is not a normal `return`, so no value goes back.', 'أنهى الاستثناء هذا الاستدعاء. وهذا ليس `return` عاديًا، لذلك لا ترجع أي قيمة.')
          : !next ? text('The first call is over. Objects on the heap were never part of this frame.', 'انتهى الاستدعاء الأول. ولم تكن كائنات الـ heap جزءًا من هذا الإطار أصلًا.')
            : value ? text(`Local variables live only as long as their call. ${code(next.method)} goes on with the result ${named(value)}.`, `تعيش المتغيرات المحلية بقدر ما يستمر استدعاؤها فقط. ويكمل ${code(next.method)} العمل بالنتيجة ${named(value)}.`)
              : text(`Local variables live only as long as their call. ${code(next.method)} goes on where it stopped.`, `تعيش المتغيرات المحلية بقدر ما يستمر استدعاؤها فقط. ويكمل ${code(next.method)} من المكان الذي توقف عنده.`),
      }
    }
    case 'throw': return {
      what: text(`The program throws ${code(event.id)}.`, `يرمي البرنامج ${code(event.id)}.`),
      why: text('The normal way stops here. Java looks for a `catch` that fits.', 'يتوقف الطريق العادي هنا. وتبحث Java عن `catch` مناسبة.'),
    }
    case 'propagate': return {
      what: text(`${code(event.runs)} does not catch ${code(event.id)}. The exception leaves the method.`, `لا تلتقط ${code(event.runs)} الاستثناء ${code(event.id)}. لذلك يخرج من الدالة.`),
      why: text('Without a fitting `catch` the call ends, and the search goes on in the method that made the call.', 'عندما لا توجد `catch` مناسبة ينتهي الاستدعاء، ويستمر البحث في الدالة التي قامت بالاستدعاء.'),
    }
    case 'finally': return {
      what: text('The `finally` block runs now.', 'يعمل الآن الجزء `finally`.'),
      why: text(`It runs with or without an exception. ${code(event.id)} waits until it is finished.`, `إنه يعمل سواء رُمي استثناء أم لا. وينتظر ${code(event.id)} حتى ينتهي.`),
    }
    case 'catch': return {
      what: text(`The block ${code(`catch (${event.type} ...)`)} catches ${code(event.id)}. The reference to it is not in a variable yet.`, `يلتقط الجزء ${code(`catch (${event.type} ...)`)} الاستثناء ${code(event.id)}. ولم يُحفظ المرجع إليه في متغير بعد.`),
      why: text('The class of the exception fits the type in the `catch`. The search is over.', 'صنف الاستثناء يناسب النوع المكتوب في `catch`. وقد انتهى البحث.'),
    }
  }
}

/** The text for one step. The facts come from the event, and the note of the example replaces the general reason. */
export function explain(event: ExecutionEvent, before: ExecutionState, after: ExecutionState, note?: Note): ExecutionExplanation {
  const general = explainKind(event, before, after)
  return { ...general, ...note?.why && { why: note.why }, ...note?.mistake && { mistake: note.mistake }, ...note?.deeper && { deeper: note.deeper } }
}
