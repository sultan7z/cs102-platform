import { useState, type FormEvent } from 'react'
import { outline, type Assessment } from '../../content/course.ts'
import { topicContent, topicInfo } from '../lib/content.ts'
import { endsAt, KINDS, pickItems, POINTS, summary } from '../lib/exam.ts'
import { useT } from '../lib/i18n.tsx'
import { allAssessments, titleOfExam, useLearning } from '../lib/learn.ts'
import { useWide } from '../lib/media.ts'
import { daysUntil, nextAssessment } from '../lib/progress.ts'
import { go } from '../lib/router.ts'
import { saveExam, saveSettings, useStore, type ExamChoice } from '../lib/store.ts'
import { Icon } from '../ui/Icon.tsx'
import { Line, Program } from '../ui/Program.tsx'
import { ReadinessPanel } from '../ui/Readiness.tsx'
import { Stepper } from '../ui/Stepper.tsx'

const available = (id: string) => !!topicContent(id)

/** Adds an assessment that the syllabus does not list, such as a lab test. */
function OwnAssessment() {
  const t = useT()
  const { settings } = useStore()
  const [title, setTitle] = useState('')
  const [day, setDay] = useState('')
  const [covers, setCovers] = useState<string[]>([])
  const ready = title.trim() && Number.isFinite(Date.parse(day)) && covers.length > 0
  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!ready) return
    const id = `custom-${Date.now().toString(36)}`
    saveSettings({ custom: [...settings.custom ?? [], { id, title: title.trim(), start: `${day}T08:00:00+03:00`, minutes: 20, covers: outline.map((o) => o.id).filter((x) => covers.includes(x)), mix: { questions: 8, traces: 2, bugs: 1, problems: 1 } }] })
    setTitle('')
    setDay('')
    setCovers([])
  }
  return (
    <details className="own">
      <summary>{t('Add your own assessment')}</summary>
      <form onSubmit={add}>
        <label>{t('Name')}<input type="text" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" /></label>
        <label>{t('Day')}<input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <fieldset>
          <legend>{t('Topics')}</legend>
          {outline.filter((o) => available(o.id)).map((o) => <label key={o.id} className="toggle"><input type="checkbox" checked={covers.includes(o.id)} onChange={(e) => setCovers(e.target.checked ? [...covers, o.id] : covers.filter((x) => x !== o.id))} /><bdi lang="en">{o.title}</bdi></label>)}
        </fieldset>
        <button type="submit" className="secondary" disabled={!ready}>{t('Add it')}</button>
        <p className="fine">{t('It stays on this device. You can change its length and questions afterwards.')}</p>
      </form>
    </details>
  )
}

function Preset({ exam }: { exam: Assessment & { own?: true } }) {
  const t = useT()
  const learned = useLearning()
  const { settings, exams } = useStore()
  const [editing, setEditing] = useState(false)
  const custom = settings.presets[exam.id]
  const choice: ExamChoice = custom ?? { minutes: exam.minutes, covers: exam.covers, mix: exam.mix }
  const change = (patch: Partial<ExamChoice>) => saveSettings({ presets: { ...settings.presets, [exam.id]: { ...choice, ...patch } } })
  const reset = () => {
    const { [exam.id]: _, ...others } = settings.presets
    saveSettings({ presets: others })
  }
  const remove = () => {
    const { [exam.id]: _, ...others } = settings.presets
    saveSettings({ presets: others, custom: settings.custom?.filter((c) => c.id !== exam.id) })
  }
  const topics = choice.covers.filter(available)
  const count = KINDS.reduce((n, [key]) => n + choice.mix[key], 0)
  const points = KINDS.reduce((n, [key, kind]) => n + choice.mix[key] * POINTS[kind], 0)
  const start = () => {
    const seen = new Set(exams.flatMap((e) => e.items.map((i) => `${i.topic}/${i.item}`)))
    const now = Date.now()
    const id = `${exam.id}-${now}`
    saveExam({ id, preset: exam.id, startedAt: now, minutes: choice.minutes, items: pickItems(choice, topics.map((x) => topicContent(x)!), seen) })
    go(`exam/${id}`)
  }
  return (
    <div className="preset details">
      <ReadinessPanel exam={exam} choice={choice} learned={learned} />
      <h3>{t('Practise this exam')}</h3>
      <p className="preset-size">{t('{time}, {questions}, {points}', { time: t.count(choice.minutes, 'minute'), questions: t.count(count, 'question'), points: t.count(points, 'point') })}</p>
      <ul className="plain">{KINDS.filter(([key]) => choice.mix[key]).map(([key, kind, label]) => <li key={key} className="split"><span>{t(label)}</span><span>{choice.mix[key]} × {t.count(POINTS[kind], 'point')}</span></li>)}</ul>
      <p>{topics.length ? <>{t('Covers')} <bdi lang="en">{topics.map((x) => topicInfo(x).title).join(', ')}</bdi>.</> : t('Choose at least one topic.')}</p>
      <p className="notice">{exam.own ? t('You added this assessment.') : custom ? t('You changed this format.') : exam.timed ? t('The {n} minutes come from the syllabus. The rest of this format is an assumption.', { n: exam.minutes }) : t('This format is an assumption. The syllabus gives only the date and weight.')} {t('Ask your instructor about the length, topics and question types, then change them here.')}</p>
      {editing && (
        <div className="format">
          <Stepper label={t('Minutes')} value={choice.minutes} step={5} min={5} max={180} onChange={(minutes) => change({ minutes })} />
          {KINDS.map(([key, , label]) => <Stepper key={key} label={t(label)} value={choice.mix[key]} max={key === 'questions' ? 30 : 8} onChange={(n) => change({ mix: { ...choice.mix, [key]: n } })} />)}
          <fieldset>
            <legend>{t('Topics')}</legend>
            {outline.map((o) => o.id).filter((x) => available(x) && (exam.own || exam.covers.includes(x) || choice.covers.includes(x))).map((x) => (
              <label key={x} className="toggle"><input type="checkbox" checked={choice.covers.includes(x)} onChange={(e) => change({ covers: e.target.checked ? [...choice.covers, x] : choice.covers.filter((y) => y !== x) })} /><bdi lang="en">{topicInfo(x).title}</bdi></label>
            ))}
          </fieldset>
          {custom && <button type="button" className="link" onClick={reset}>{t('Use the default format')}</button>}
        </div>
      )}
      <div className="details-actions">
        <button type="button" className="primary" disabled={!count || !topics.length} onClick={start}>{t('Start {exam}', { exam: t(exam.title) })}</button>
        <button type="button" className="secondary" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? t('Done') : t('Change the format')}</button>
        {exam.own && <button type="button" className="secondary" onClick={remove}>{t('Remove this assessment')}</button>}
      </div>
    </div>
  )
}

export function ExamPage() {
  const t = useT()
  const wide = useWide()
  const { exams, settings } = useStore()
  const now = Date.now()
  const running = exams.find((e) => !e.finishedAt && endsAt(e) > now)
  const ready = allAssessments(settings.custom).filter((a) => a.covers.every(available))
  const next = nextAssessment(ready, now)
  const [open, setOpen] = useState<string | undefined>(next?.id ?? ready[0]?.id)
  const shown = ready.find((a) => a.id === open) ?? (wide ? ready[0] : undefined)
  const past = exams.filter((e) => e !== running).reverse()
  const title = (id: string) => t(titleOfExam(id, settings.custom))
  return (
    <>
      <header><h1>{t('Practice exams')}</h1><p>{t('Timed, in English, with no hints, no word suggestions and no answers until you finish.')}</p></header>
      {running && (
        <section className="call">
          <h2>{t('{exam} is still running', { exam: title(running.preset) })}</h2>
          <a className="primary" href={`#/exam/${running.id}`}>{t('Continue')}</a>
        </section>
      )}
      <div className="split-view">
        <Program label={t('Assessments')}>
          {ready.map((a) => {
            const days = daysUntil(a.start, now)
            const selected = shown?.id === a.id
            return (
              <Line key={a.id} stop current={a === next} past={days < 0} selected={selected}>
                <button type="button" className="row-link" aria-expanded={wide ? undefined : selected} aria-pressed={wide ? selected : undefined} onClick={() => setOpen(selected && !wide ? undefined : a.id)}>
                  <b>{t(a.title)}</b>
                  <span>{t.date(a.start, { weekday: 'short', day: 'numeric', month: 'short' })}{days >= 0 && <small>{days === 0 ? t('Today') : t('In {days}', { days: t.count(days, 'day') })}</small>}</span>
                  <small>{a.weight > 0 && `${a.weight}%`}</small>
                  <Icon name={wide ? 'next' : 'down'} />
                </button>
                {selected && !wide && <Preset exam={a} />}
              </Line>
            )
          })}
        </Program>
        {wide && shown && <aside className="panel-side"><h2>{t(shown.title)}</h2><Preset key={shown.id} exam={shown} /></aside>}
      </div>
      <OwnAssessment />
      <section>
        <h2>{t('Results')}</h2>
        {past.length > 0 ? (
          <ul className="rows">
            {past.map((e) => {
              const s = summary(e)
              return <li key={e.id}><a href={`#/exam/${e.id}`}><span>{title(e.preset)}<small>{t.date(e.startedAt, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></span><b>{s.points ? `${Math.round((s.score / s.points) * 100)}%` : t('Not graded')}</b></a></li>
            })}
          </ul>
        ) : <p className="empty">{t('No results yet. After an exam you see every question again, with the reason for the right answer.')}</p>}
      </section>
    </>
  )
}
