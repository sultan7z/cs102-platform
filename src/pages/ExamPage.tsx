import { useState } from 'react'
import { assessments, type Assessment } from '../../content/course.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { endsAt, KINDS, pickItems, POINTS, summary } from '../lib/exam.ts'
import { daysUntil } from '../lib/progress.ts'
import { go } from '../lib/router.ts'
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

function Preset({ exam }: { exam: Assessment }) {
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
  return (
    <div className="preset">
      <ul className="figures">
        <li><b>{choice.minutes}</b> minutes</li><li><b>{count}</b> questions</li><li><b>{points}</b> points</li>
      </ul>
      <ul className="mix">{KINDS.filter(([key]) => choice.mix[key]).map(([key, kind, label]) => <li key={key} className={kind} style={{ flexGrow: choice.mix[key] * POINTS[kind] }}><b>{choice.mix[key]}</b><span>{label}<small>{choice.mix[key] * POINTS[kind]} {choice.mix[key] * POINTS[kind] === 1 ? 'point' : 'points'}</small></span></li>)}</ul>
      <p>Covers {topics.map((t) => topicInfo(t).title).join(', ') || 'nothing yet'}.</p>
      <p className="fine">{custom ? 'You changed this format.' : exam.timed ? `The ${exam.minutes} minutes come from the syllabus. The rest of this format is an assumption.` : 'This format is an assumption. The syllabus gives only the date and weight.'} Ask your instructor about the {exam.timed ? '' : 'length, '}topics and question types, then change them here.</p>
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
      <div className="buttons">
        <button type="button" className="primary" disabled={!count || !topics.length} onClick={start}>Start {exam.title}</button>
        <button type="button" className="secondary" onClick={() => setEditing(!editing)}>{editing ? 'Done' : 'Change the format'}</button>
      </div>
    </div>
  )
}

const when = (t: number) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(t)

const day = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso))

export function ExamPage() {
  const { exams } = useStore()
  const running = exams.find((e) => !e.finishedAt && endsAt(e) > Date.now())
  const over = (a: Assessment) => +(daysUntil(a.start, Date.now()) < 0)
  const ready = assessments.filter((a) => a.covers.every(available)).sort((a, b) => over(a) - over(b))
  const [chosen, choose] = useState(ready[0]?.id)
  const past = exams.filter((e) => e !== running).reverse()
  const title = (id: string) => assessments.find((a) => a.id === id)?.title ?? 'Exam'
  return (
    <>
      <header><h1>Exam mode</h1><p>Timed, with no hints, no word suggestions and no answers until you finish.</p></header>
      {running && (
        <section className="notice">
          <p>{title(running.preset)} is still running.</p>
          <a className="primary" href={`#/exam/${running.id}`}>Continue</a>
        </section>
      )}
      <ol className="presets">
        {ready.map((a) => (
          <li key={a.id} className={a.id === chosen ? 'open' : ''}>
            <button type="button" aria-expanded={a.id === chosen} onClick={() => choose(a.id)}><b>{a.title}</b><span>{day(a.start)}</span><i>{a.weight}%</i></button>
            {a.id === chosen && <Preset exam={a} />}
          </li>
        ))}
      </ol>
      {past.length > 0 && (
        <section>
          <h2>Results</h2>
          <ul className="rows">
            {past.map((e) => {
              const s = summary(e)
              return <li key={e.id}><a href={`#/exam/${e.id}`}><span>{title(e.preset)}<small>{when(e.startedAt)}</small></span><b>{s.points ? `${Math.round((s.score / s.points) * 100)}%` : 'Not graded'}</b></a></li>
            })}
          </ul>
        </section>
      )}
    </>
  )
}
