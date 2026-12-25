import { useEffect, useRef, useState } from 'react'
import { assessments, type Assessment } from '../../content/course.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { endsAt, KINDS, pickItems, POINTS, summary } from '../lib/exam.ts'
import { daysUntil } from '../lib/progress.ts'
import { go } from '../lib/router.ts'
import { Grades } from '../ui/Grades.tsx'
import { saveExam, saveSettings, useStore, type ExamChoice } from '../lib/store.ts'

const available = (id: string) => !!topicContent(id)

const Stepper = ({ label, value, step = 1, min = 0, max, onChange }: { label: string; value: number; step?: number; min?: number; max: number; onChange: (value: number) => void }) => (
  <div className="stepper-row">
    <span>{label}</span>
    <button type="button" aria-label={`Less: ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>−</button>
    <output>{value}</output>
    <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>+</button>
  </div>
)

function Preset({ exam, open, linked }: { exam: Assessment; open: boolean; linked: boolean }) {
  const row = useRef<HTMLLIElement>(null)
  useEffect(() => { if (linked) row.current?.scrollIntoView({ block: 'center' }) }, [linked])
  const { settings, exams } = useStore()
  const [editing, setEditing] = useState(false)
  const custom = settings.presets[exam.id]
  const choice: ExamChoice = custom ?? { minutes: exam.minutes, covers: exam.covers, mix: exam.mix }
  const change = (patch: Partial<ExamChoice>) => saveSettings({ presets: { ...settings.presets, [exam.id]: { ...choice, ...patch } } })
  const reset = () => {
    const { [exam.id]: _, ...others } = settings.presets
    saveSettings({ presets: others })
  }
  const topics = choice.covers.filter(available)
  const count = KINDS.reduce((n, [key]) => n + choice.mix[key], 0)
  const points = KINDS.reduce((n, [key, kind]) => n + choice.mix[key] * POINTS[kind], 0)
  const start = () => {
    const seen = new Set(exams.flatMap((e) => e.items.map((i) => `${i.topic}/${i.item}`)))
    const now = Date.now()
    const id = `${exam.id}-${now}`
    saveExam({ id, preset: exam.id, startedAt: now, minutes: choice.minutes, items: pickItems(choice, topics.map((t) => topicContent(t)!), seen) })
    go(`exam/${id}`)
  }
  const days = daysUntil(exam.start, Date.now())
  return (
    <li ref={row} className={open ? 'open' : ''}>
      <h2>{exam.title}</h2>
      <p>{day(exam.start)}{days >= 0 && (days === 0 ? ', today' : `, in ${days} ${days === 1 ? 'day' : 'days'}`)}. {exam.weight}% of the grade.</p>
      <p><b>{choice.minutes} minutes, {points} points:</b> {KINDS.filter(([key]) => choice.mix[key]).map(([key, , label]) => `${choice.mix[key]} ${label.toLowerCase()}`).join(', ')}.</p>
      <p className="fine">Covers {topics.map((t) => topicInfo(t).title).join(', ') || 'nothing yet'}.{custom && ' You changed this format.'}</p>
      <div className="buttons">
        <button type="button" className={open ? 'primary' : 'secondary'} disabled={!count || !topics.length} onClick={start}>Start practice</button>
        <button type="button" className="secondary" onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Change format'}</button>
      </div>
      {editing && (
        <div className="format">
          <Stepper label="Minutes" value={choice.minutes} step={5} min={5} max={180} onChange={(minutes) => change({ minutes })} />
          {KINDS.map(([key, , label]) => <Stepper key={key} label={label} value={choice.mix[key]} max={key === 'questions' ? 30 : 8} onChange={(n) => change({ mix: { ...choice.mix, [key]: n } })} />)}
          <fieldset>
            <legend>Topics</legend>
            {exam.covers.concat(choice.covers.filter((t) => !exam.covers.includes(t))).filter(available).map((t) => (
              <label key={t} className="toggle"><input type="checkbox" checked={choice.covers.includes(t)} onChange={(e) => change({ covers: e.target.checked ? [...choice.covers, t] : choice.covers.filter((x) => x !== t) })} />{topicInfo(t).title}</label>
            ))}
          </fieldset>
          {custom && <button type="button" className="link" onClick={reset}>Use the default format</button>}
        </div>
      )}
    </li>
  )
}

const when = (t: number) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(t)
const day = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso))

/** `open` is the exam that a link points to. Without one, it is the next exam. */
export function ExamPage({ open }: { open?: string }) {
  const { exams } = useStore()
  const running = exams.find((e) => !e.finishedAt && endsAt(e) > Date.now())
  const over = (a: Assessment) => +(daysUntil(a.start, Date.now()) < 0)
  const ready = assessments.filter((a) => a.covers.every(available)).sort((a, b) => over(a) - over(b))
  const past = exams.filter((e) => e !== running).reverse()
  const title = (id: string) => assessments.find((a) => a.id === id)?.title ?? 'Exam'
  const main = open || ready[0]?.id
  return (
    <>
      <header>
        <h1>Practice exams</h1>
        <p>Timed, with no hints and no answers until you finish. You can take each one as often as you like.</p>
      </header>
      {running && (
        <ul className="now"><li><p>{title(running.preset)}<small>Still running</small></p><a className="primary" href={`#/exam/${running.id}`}>Continue</a></li></ul>
      )}
      <ol className="presets">{ready.map((a) => <Preset key={a.id} exam={a} open={a.id === main} linked={a.id === open} />)}</ol>
      <p className="fine">The syllabus gives the dates, the weights and the 90 minutes of the two major exams. The rest is an assumption, so ask your instructor about the topics and question types, then change the format here.</p>
      {past.length > 0 && (
        <section>
          <h2>Your results</h2>
          <ul className="rows">
            {past.map((e) => {
              const s = summary(e)
              return <li key={e.id}><a href={`#/exam/${e.id}`}><span>{title(e.preset)}<small>{when(e.startedAt)}</small></span><b>{s.points ? `${Math.round((s.score / s.points) * 100)}%` : 'Not graded'}</b></a></li>
            })}
          </ul>
        </section>
      )}
      <Grades />
    </>
  )
}
