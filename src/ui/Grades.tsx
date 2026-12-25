import { useState } from 'react'
import { gradeParts } from '../../content/course.ts'
import { gradeSummary, readPoints, tidy } from '../lib/grades.ts'
import { saveSettings, useStore } from '../lib/store.ts'

interface FieldProps { label: string; max: number; value?: number; onValue: (value?: number) => void }

/** Keeps what you typed, and saves it only when it is a possible number. */
function Points({ label, max, value, onValue }: FieldProps) {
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
      <span>{label}{bad && <small>Enter a number from 0 to {max}</small>}</span>
      <input inputMode="decimal" autoComplete="off" value={text} aria-invalid={bad} onChange={(e) => change(e.target.value)} />
      <span>of {max}</span>
    </label>
  )
}

export function Grades() {
  const { settings: { grades, goal } } = useStore()
  const { earned, settled, open, best, needed } = gradeSummary(grades, goal)
  const change = (id: string, value?: number) => {
    const { [id]: _, ...others } = grades
    saveSettings({ grades: value === undefined ? others : { ...others, [id]: value } })
  }
  const outlook = () => {
    if (settled === 0) return `To reach ${tidy(goal)}, you need ${tidy(goal)}% on average.`
    if (needed === undefined) return `Your final result is ${tidy(earned)} of 100.`
    if (needed === 0) return `You already have the ${tidy(goal)} points of your goal.`
    if (needed > 100) return `${tidy(goal)} can't be reached any more. The highest possible result is ${tidy(best)}.`
    return `To reach ${tidy(goal)}, you need ${Math.ceil(needed)}% on average in the other ${open} points.`
  }
  return (
    <section className="card grade-card">
      <h2>Grade calculator</h2>
      <p>{settled === 0 ? 'Enter the points you already have. Leave the rest empty.' : <>You have <b>{tidy(earned)}</b> of {settled} points so far.</>}</p>
      <div className="grades">
        {gradeParts.map((p) => <Points key={p.id} label={p.title} max={p.weight} value={grades[p.id]} onValue={(v) => change(p.id, v)} />)}
        <Points label="Your goal" max={100} value={goal} onValue={(v) => v !== undefined && saveSettings({ goal: v })} />
      </div>
      <p role="status" className="needed">{outlook()}</p>
      <p className="fine">The weights come from the syllabus. It gives the two quizzes 10 points and the two major exams 30 points together, so an equal split is an assumption.</p>
    </section>
  )
}
