import { useState } from 'react'
import { gradeParts } from '../../content/course.ts'
import { useT } from '../lib/i18n.tsx'
import { gradeSummary, readPoints, tidy } from '../lib/grades.ts'
import { saveSettings, useStore } from '../lib/store.ts'

interface FieldProps { label: string; max: number; value?: number; onValue: (value?: number) => void }

/** Keeps what you typed, and saves it only when it is a possible number. */
function Points({ label, max, value, onValue }: FieldProps) {
  const t = useT()
  const [text, setText] = useState(value === undefined ? '' : tidy(value))
  const number = readPoints(text)
  const bad = number !== undefined && !(number <= max)
  const change = (next: string) => {
    setText(next)
    const n = readPoints(next)
    onValue(n !== undefined && n <= max ? n : undefined)
  }
  return (
    <label className={bad ? 'points bad' : 'points'}>
      <span>{label}{bad && <small>{t('Enter a number from 0 to {max}', { max })}</small>}</span>
      <input inputMode="decimal" autoComplete="off" value={text} aria-invalid={bad} onChange={(e) => change(e.target.value)} />
      <span>{t('of {max}', { max })}</span>
    </label>
  )
}

export function Grades() {
  const t = useT()
  const { settings: { grades, goal } } = useStore()
  const { earned, settled, open, best, needed } = gradeSummary(grades, goal)
  const change = (id: string, value?: number) => {
    const { [id]: _, ...others } = grades
    saveSettings({ grades: value === undefined ? others : { ...others, [id]: value } })
  }
  const outlook = () => {
    if (settled === 0) return t('To reach {goal}, you need {n}% on average.', { goal: tidy(goal), n: tidy(goal) })
    if (needed === undefined) return t('Your final result is {n} of 100.', { n: tidy(earned) })
    if (needed === 0) return t('You already have the {goal} points of your goal.', { goal: tidy(goal) })
    if (needed > 100) return t("{goal} can't be reached any more. The highest possible result is {n}.", { goal: tidy(goal), n: tidy(best) })
    return t('To reach {goal}, you need {n}% on average in the other {open} points.', { goal: tidy(goal), n: Math.ceil(needed), open })
  }
  return (
    <section className="calculator">
      <h2>{t('Grade calculator')}</h2>
      <p>{settled === 0 ? t('Enter the points you already have. Leave the rest empty.') : t('You have {n} of {settled} points so far.', { n: tidy(earned), settled })}</p>
      <div className="grades">
        {gradeParts.map((p) => <Points key={p.id} label={t(p.title)} max={p.weight} value={grades[p.id]} onValue={(v) => change(p.id, v)} />)}
        <Points label={t('Your goal')} max={100} value={goal} onValue={(v) => v !== undefined && saveSettings({ goal: v })} />
      </div>
      <p role="status" className="needed">{outlook()}</p>
      <p className="fine">{t('The weights come from the syllabus. It gives the two quizzes 10 points and the two major exams 30 points together, so an equal split is an assumption.')}</p>
    </section>
  )
}
