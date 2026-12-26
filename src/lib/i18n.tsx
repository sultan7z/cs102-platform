import { createContext, useContext, useMemo } from 'react'
import { phrases } from '../../content/arabic.ts'
import { ar } from './ar.ts'

export type Lang = 'en' | 'ar'

/** Singular and plural in English. In Arabic: one, two, few (3-10), many (11-99), other. */
const UNITS = {
  day: [['day', 'days'], ['يوم واحد', 'يومان', 'أيام', 'يومًا', 'يوم']],
  minute: [['minute', 'minutes'], ['دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة', 'دقيقة']],
  mistake: [['mistake', 'mistakes'], ['خطأ واحد', 'خطآن', 'أخطاء', 'خطأً', 'خطأ']],
  question: [['question', 'questions'], ['سؤال واحد', 'سؤالان', 'أسئلة', 'سؤالًا', 'سؤال']],
  exercise: [['exercise', 'exercises'], ['تمرين واحد', 'تمرينان', 'تمارين', 'تمرينًا', 'تمرين']],
  point: [['point', 'points'], ['نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة', 'نقطة']],
  answer: [['answer', 'answers'], ['إجابة واحدة', 'إجابتان', 'إجابات', 'إجابة', 'إجابة']],
  error: [['compiler error', 'compiler errors'], ['خطأ compile واحد', 'خطآ compile', 'أخطاء compile', 'خطأ compile', 'خطأ compile']],
  time: [['time', 'times'], ['مرة واحدة', 'مرتين', 'مرات', 'مرة', 'مرة']],
  part: [['short part', 'short parts'], ['جزء قصير واحد', 'جزآن قصيران', 'أجزاء قصيرة', 'جزءًا قصيرًا', 'جزء قصير']],
} as const
export type Unit = keyof typeof UNITS

const PLURAL = new Intl.PluralRules('ar')
const FORMS = { zero: 2, one: 0, two: 1, few: 2, many: 3, other: 4 } as const

type Vars = Record<string, string | number>

export interface T {
  (key: string, vars?: Vars): string
  lang: Lang
  dir: 'ltr' | 'rtl'
  /** "3 days", with the right Arabic form. */
  count: (n: number, unit: Unit) => string
  date: (time: string | number, options: Intl.DateTimeFormatOptions) => string
  list: (items: string[]) => string
  comma: string
}

/** Text is written in English in the code. The Arabic text is looked up with the English text as its key. */
export function translator(lang: Lang): T {
  const arabic = lang === 'ar'
  const comma = arabic ? '، ' : ', '
  const isolate = (v: string | number) => (arabic && typeof v === 'string' ? `\u2068${v}\u2069` : String(v))
  const locale = arabic ? 'ar-u-nu-latn-ca-gregory' : 'en-GB'
  const t = (key: string, vars: Vars = {}) => {
    const text = arabic ? ar[key] ?? phrases[key] ?? key : key
    return text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? isolate(vars[name]) : whole))
  }
  return Object.assign(t, {
    lang,
    dir: arabic ? 'rtl' as const : 'ltr' as const,
    count: (n: number, unit: Unit) => {
      const [en, own] = UNITS[unit]
      if (!arabic) return `${n} ${n === 1 ? en[0] : en[1]}`
      const form = PLURAL.select(n)
      return form === 'one' || form === 'two' ? own[FORMS[form]] : `${n} ${own[FORMS[form]]}`
    },
    date: (time: string | number, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Riyadh', ...options }).format(new Date(time)),
    // The list itself reads from right to left, also when all of its items are English or numbers.
    list: (items: string[]) => (arabic ? `\u2067${items.map(isolate).join(comma)}\u2069` : items.join(comma)),
    comma,
  })
}

const Language = createContext<Lang>('en')
export const LanguageProvider = Language.Provider

export function useT() {
  const lang = useContext(Language)
  return useMemo(() => translator(lang), [lang])
}
